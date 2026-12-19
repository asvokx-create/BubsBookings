/* eslint-disable @typescript-eslint/no-explicit-any -- An isolated transpiled JSX harness models heterogeneous React nodes and hook state. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { PROVIDER_PROFILE_LIMITS } from "../lib/provider-profile-options.ts";

const source = readFileSync("components/provider-profile-editor.tsx", "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: {
  target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS,
} }).outputText;

async function mount(extras: string[] = ["Airtable"]) {
  let cursor = 0, initialized = false;
  const states: any[] = [], requests: any[] = [];
  const profile = {
    publicSlug: "synthetic-provider", visible: true, businessName: "Synthetic provider",
    about: "", yearsExperience: null, experienceSummary: "", specialties: extras,
    languages: [], highlights: [], profileImageUrl: "", portfolio: [], services: [],
    options: { languages: [], highlights: [] },
  };
  let patch = async () => ({ ok: true, json: async () => ({ ok: true }) });
  const fetch = async (_url: string, options?: RequestInit) => {
    if (options?.method === "PATCH") {
      requests.push(JSON.parse(String(options.body)));
      return patch();
    }
    return { ok: true, json: async () => profile };
  };
  const hooks = {
    useState(initial: any) {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (value: any) => {
        states[index] = typeof value === "function" ? value(states[index]) : value;
      }];
    },
    useMemo(fn: () => unknown) { return fn(); },
    useEffect(fn: () => unknown) { if (!initialized) { initialized = true; fn(); } },
  };
  const jsx = (type: unknown, props: any) => ({ type, props });
  const exports = {} as { default: () => any };
  const require = (name: string) => {
    if (name === "react") return hooks;
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    if (name.endsWith("provider-profile-options")) return { PROVIDER_PROFILE_LIMITS };
    return { default: () => null };
  };
  new Function("exports", "require", "fetch", compiled)(exports, require, fetch);
  function nodes(node: any): any[] {
    if (!node || typeof node !== "object") return [];
    if (Array.isArray(node)) return node.flatMap(nodes);
    return [node, ...nodes(node.props?.children)];
  }
  function render() { cursor = 0; return nodes(exports.default()); }
  function input() { return render().find(node => node.type === "input" && node.props.placeholder?.includes("paint correction"))!.props; }
  function change(value: string) { input().onChange({ target: { value } }); }
  function save() { return render().find(node => node.type === "form")!.props.onSubmit({ preventDefault() {} }); }
  function role(name: string) { return render().find(node => node.props?.role === name)?.props.children; }
  function saving() { return render().find(node => node.type === "button" && ["Save profile", "Saving…"].includes(node.props.children))?.props.disabled; }
  render();
  await new Promise(setImmediate);
  return { input, change, save, role, saving, requests, setPatch(fn: typeof patch) { patch = fn; } };
}

test("Specialties preserves comma, space, and sequential keystrokes until successful save", async () => {
  const h = await mount();
  h.change("Airtable,");
  assert.equal(h.input().value, "Airtable,");
  for (const char of " Automations") {
    const next = h.input().value + char;
    h.change(next);
    assert.equal(h.input().value, next);
  }
  assert.equal(h.requests.length, 0);
  await h.save();
  assert.deepEqual(h.requests[0].specialties, ["Airtable", "Automations"]);
  assert.equal(h.role("status"), "Public profile saved.");
});

test("Specialties trims, removes empties and deduplicates a pasted list on save only", async () => {
  const h = await mount();
  const draft = "  Airtable , , Zapier, Airtable, ";
  h.change(draft);
  assert.equal(h.input().value, draft);
  await h.save();
  assert.deepEqual(h.requests[0].specialties, ["Airtable", "Zapier"]);
  assert.equal(h.input().value, "Airtable, Zapier");
  h.change("");
  await h.save();
  assert.deepEqual(h.requests[1].specialties, []);
});

test("Specialties rejects over-limit edits without truncating the draft or sending a PATCH", async () => {
  const h = await mount();
  for (const invalid of ["a,b,c,d,e,f,g,h,i", "X".repeat(51)]) {
    h.change(invalid);
    await h.save();
    assert.equal(h.requests.length, 0);
    assert.equal(h.input().value, invalid);
    assert.match(h.role("alert"), /8 specialties, each up to 50 characters/);
  }
  const valid = ["X".repeat(50), "b", "c", "d", "e", "f", "g", "h"];
  h.change(valid.join(", "));
  await h.save();
  assert.deepEqual(h.requests[0].specialties, valid);
});

test("Specialties keeps edits after rejected or interrupted save and re-enables saving", async () => {
  const h = await mount();
  h.change("A, B");
  h.setPatch(async () => ({ ok: false, json: async () => ({ ok: false, error: "Save rejected" }) }));
  await h.save();
  assert.equal(h.input().value, "A, B");
  assert.equal(h.role("alert"), "Save rejected");
  assert.equal(h.saving(), false);
  h.setPatch(async () => { throw new Error("network unavailable"); });
  await h.save();
  assert.equal(h.input().value, "A, B");
  assert.match(h.role("alert"), /Please try again/);
  assert.equal(h.saving(), false);
  h.setPatch(async () => ({ ok: true, json: async () => ({ ok: true }) }));
  await h.save();
  assert.deepEqual(h.requests.at(-1).specialties, ["A", "B"]);
});

test("Specialties preserves newer typing while an older save is in flight", async () => {
  const h = await mount();
  let resolve!: (response: { ok: boolean; json: () => Promise<{ ok: boolean }> }) => void;
  const pending = new Promise<{ ok: boolean; json: () => Promise<{ ok: boolean }> }>(r => { resolve = r; });
  h.change("A, B");
  h.setPatch(() => pending);
  const saved = h.save();
  h.change("A, B, C");
  resolve({ ok: true, json: async () => ({ ok: true }) });
  await saved;
  assert.equal(h.input().value, "A, B, C");
  h.setPatch(async () => ({ ok: true, json: async () => ({ ok: true }) }));
  await h.save();
  assert.deepEqual(h.requests.at(-1).specialties, ["A", "B", "C"]);
});

test("Specialties untouched stored values containing commas are not parsed on other edits", async () => {
  const h = await mount(["Existing, combined", "Another"]);
  await h.save();
  assert.deepEqual(h.requests[0].specialties, ["Existing, combined", "Another"]);
});
