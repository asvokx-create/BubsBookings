import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { getMigrations } from "better-auth/db/migration";
import { Kysely, PostgresDialect, type PostgresPool } from "kysely";
import { loadHourlyBackend } from "./helpers/hourly-test-backend.ts";

test("customer profile reads the migrated quote relationship and stays provider scoped", async () => {
  const db = new PGlite({extensions:{pgcrypto}});
  const database = {query: db.query.bind(db)};
  const pool = {async connect() { return {async query(sql: string, params: unknown[] = []) {
    const result = await db.query(sql, params);
    return {rows: result.rows, rowCount: result.affectedRows ?? 0, command: sql.trim().split(/\s+/)[0].toUpperCase()};
  }, release() {}}; }, async end() {}};
  const authDb = new Kysely({dialect: new PostgresDialect({pool:pool as unknown as PostgresPool})});
  try {
    await (await getMigrations({database:{db:authDb,type:"postgres"}})).runMigrations();
    const migrations = new URL("../database/migrations/", import.meta.url);
    for (const name of (await readdir(migrations)).filter(n=>n.endsWith(".sql")).sort()) {
      await db.exec(await readFile(new URL(name,migrations),"utf8"));
    }
    await db.exec(`
      INSERT INTO "user"(id,name,email,"emailVerified","createdAt","updatedAt") VALUES
        ('owner-a','Provider A','a@example.test',true,now(),now()),
        ('owner-b','Provider B','b@example.test',true,now(),now()),
        ('buyer-a','Past Customer','customer@example.test',true,now(),now()),
        ('buyer-b','Other Customer','other@example.test',true,now(),now());
      INSERT INTO provider_profiles(id,user_id,business_name,city,state,public_profile_slug) VALUES
        ('00000000-0000-4000-8000-000000000001','owner-a','Provider A','Issaquah','WA','provider-a'),
        ('00000000-0000-4000-8000-000000000002','owner-b','Provider B','Bellevue','WA','provider-b');
      INSERT INTO provider_companies(id,provider_id,name,slug,city,state) VALUES
        ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000001','Provider A','company-a','Issaquah','WA'),
        ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000002','Provider B','company-b','Bellevue','WA');
      INSERT INTO provider_locations(id,company_id,name,city,state) VALUES
        ('00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000000031','Location A','Issaquah','WA'),
        ('00000000-0000-4000-8000-000000000042','00000000-0000-4000-8000-000000000032','Location B','Bellevue','WA');
      INSERT INTO services(id,provider_id,slug,category,title,description,price_cents,duration_minutes,business_name,company_id,location_id) VALUES
        ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','detail-a','Car Detailing','Full Detail','Synthetic detail listing',10500,60,'Provider A','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000041'),
        ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','detail-b','Car Detailing','Other Provider Detail','Synthetic detail listing',9900,60,'Provider B','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000042');
      INSERT INTO bookings(customer_id,provider_id,service_id,starts_at,ends_at,status,service_address,price_cents,provider_deleted_at,base_price_cents,billable_duration_minutes) VALUES
        ('buyer-a','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011',now()-interval '4 days',now()-interval '4 days'+interval '1 hr','completed','Fixture address',10500,null,10500,60),
        ('buyer-a','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011',now()-interval '5 days',now()-interval '5 days'+interval '1 hr','cancelled','Fixture address',5000,now(),5000,60),
        ('buyer-b','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000012',now()-interval '3 days',now()-interval '3 days'+interval '1 hr','completed','Fixture address',9900,null,9900,60);
      INSERT INTO job_requests(id,customer_id,category,title,description,service_address_line1,city,state,postal_code,latitude,longitude,preferred_starts_at) VALUES
        ('00000000-0000-4000-8000-000000000021','buyer-a','Car Detailing','Detail request','Synthetic customer request','Fixture address','Issaquah','WA','98027',47,-122,now());
      INSERT INTO quotes(customer_id,provider_id,service_id,job_request_id,title,total_cents) VALUES
        ('buyer-a','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000021','Detail quote',10500),
        ('buyer-a','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000021','Other provider quote',9900);
      INSERT INTO provider_client_notes(provider_id,customer_id,body) VALUES
        ('00000000-0000-4000-8000-000000000001','buyer-a','Private note for this provider'),
        ('00000000-0000-4000-8000-000000000002','buyer-a','Other provider private note');
    `);
    let providerId: string | null = "00000000-0000-4000-8000-000000000001";
    const marketing = loadHourlyBackend<typeof import("../lib/provider-marketing")>(database, {
      "./provider-access": {getProviderAccess: async () => providerId && {providerId, isOwner:true}},
      "./database": {database},
    }, "@/lib/provider-marketing");
    const route = loadHourlyBackend<typeof import("../app/api/providers/clients/route")>(database, {
      "@/lib/provider-marketing": marketing,
      "@/lib/request-security": {},
      "next/server": {NextResponse:Response},
    }, "@/app/api/providers/clients/route");
    const request = (query: string) => new Request(`https://crm.example.test/api/providers/clients?${query}`);
    const list = await route.GET(request("page=1"));
    assert.equal(list.status,200);
    assert.deepEqual((await list.json()).clients.map((c:{customer_id:string})=>c.customer_id),["buyer-a"]);
    const profile = await route.GET(request("customerId=buyer-a"));
    assert.equal(profile.status,200);
    assert.equal(profile.headers.get("cache-control"),"private, no-store");
    const result = await profile.json();
    assert.equal(result.client.display_name,"Past Customer");
    assert.equal(result.client.email,"customer@example.test");
    assert.equal(result.client.booking_count,1);
    assert.equal(Number(result.client.total_spent_cents),10500);
    assert.deepEqual(result.bookings.map((b:{service:string})=>b.service),["Full Detail"]);
    assert.deepEqual(result.quotes.map((q:{title:string})=>q.title),["Detail request"]);
    assert.deepEqual(result.notes.map((n:{body:string})=>n.body),["Private note for this provider"]);
    for (const key of ["reviews","events","tags","allTags"]) assert.ok(Array.isArray(result[key]));
    assert.equal((await route.GET(request("customerId=buyer-b"))).status,404);
    providerId = "00000000-0000-4000-8000-000000000002";
    assert.equal((await route.GET(request("customerId=buyer-a"))).status,404);
    providerId = null;
    assert.equal((await route.GET(request("customerId=buyer-a"))).status,403);
  } finally {
    await authDb.destroy();
    await db.close();
  }
});
