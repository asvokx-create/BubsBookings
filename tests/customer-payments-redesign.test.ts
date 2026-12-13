import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

type View = { type: unknown; props: Record<string, unknown> };
type Reply = { ok: boolean; data: unknown };
const jsx = (type: unknown, props: Record<string, unknown>): View => ({type, props});
const compiled = ts.transpileModule(readFileSync("components/customer-payments.tsx", "utf8"), { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
}}).outputText;
const flatten = (value: unknown): View[] => {
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (value && typeof value === "object" && "props" in value) {
    const view = value as View;
    return [view, ...flatten(view.props.children)];
  }
  return [];
};
const copy = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(copy).join("");
  if (value && typeof value === "object" && "props" in value) return copy((value as View).props.children);
  return "";
};
const card = {id:"pm_fixture", brand:"visa", last4:"2156", expMonth:4, expYear:2037};
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

async function fixture(initial: Reply, setup = "") {
  const states: unknown[] = [];
  const effects: Array<() => unknown> = [];
  const requests: Array<{url: string; options?: RequestInit}> = [];
  const destinations: string[] = [];
  const prompts: string[] = [];
  const replies: Reply[] = [];
  let confirm = true;
  let cursor = 0;
  let mounted = false;
  const hooks = {
    useState(initial: unknown) {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (value: unknown) => {
        states[index] = typeof value === "function" ? value(states[index]) : value;
      }];
    },
    useEffect(effect: () => unknown) {
      if (!mounted) effects.push(effect);
    },
  };
  const load = {exports:{} as { default: () => View }};
  const deps: Record<string, unknown> = {
    react: hooks,
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "fragment" },
    "./customer-payments.module.css": new Proxy({}, {get: (_, name) => name === "__esModule" ? false : String(name)}),
  };
  new Function("require", "module", "exports", "window", "fetch", compiled)(
    (name: string) => deps[name] ?? (() => null), load, load.exports, {
      location: {search: setup, assign: (url: string) => destinations.push(url)},
      confirm: (prompt: string) => { prompts.push(prompt); return confirm; },
    },
    async (url: string, options?: RequestInit) => {
      requests.push({url, options});
      const reply = requests.length === 1 ? initial : replies.shift();
      assert.ok(reply, "unexpected Stripe request in test fixture");
      return {ok: reply.ok, json: async () => reply.data};
    },
  );
  const render = () => { cursor = 0; return load.exports.default(); };
  const loading = render();
  mounted = true;
  effects.forEach((effect) => effect());
  await tick();
  const findButton = (label: string) => flatten(render()).find((node) =>
    node.type === "button" && (node.props["aria-label"] === label || copy(node.props.children) === label));
  const click = (label: string) => {
    const button = findButton(label);
    assert.ok(button, `missing button: ${label}`);
    assert.equal(button.props.disabled, false);
    (button.props.onClick as () => void)();
  };
  return { loading, render, findButton, click, requests, destinations, prompts, replies, setConfirm: (value: boolean) => { confirm=value; }};
}

test("saved cards show authentic mode, brand, expiry and accessible actions", async () => {
  const f = await fixture({ok:true,data:{configured:true,mode:"live",paymentMethods:[card]}});
  assert.match(copy(f.loading), /Loading saved cards/);
  assert.doesNotMatch(copy(f.loading), /Live payments|Test mode/);
  const visible = copy(f.render());
  assert.match(visible,/Payment methods/);
  assert.match(visible,/Live payments/);
  assert.match(visible,/Visa ending in 2156/);
  assert.match(visible,/Expires 04\/2037/);
  assert.ok(f.findButton("Remove Visa ending in 2156"));
  assert.equal(f.requests[0].url, "/api/stripe/payment-methods");
  assert.equal(f.requests[0].options?.cache, "no-store");
});

test("configuration, empty list, test mode and return notices stay accurate", async () => {
  const off = await fixture({ok:true,data:{configured:false,mode:"live",paymentMethods:[]}});
  assert.equal(off.findButton("Add card")?.props.disabled,true);
  assert.match(copy(off.render()),/administrator finishes Stripe configuration/);
  assert.doesNotMatch(copy(off.render()),/Live payments|Test mode/);
  const empty = await fixture({ok:true,data:{configured:true,mode:"test",paymentMethods:[]}},"?setup=cancelled");
  assert.match(copy(empty.render()),/Test mode/);
  assert.match(copy(empty.render()),/No saved cards yet/);
  assert.match(copy(empty.render()),/Payment setup was cancelled/);
  const error = await fixture({ok:false,data:{error:"Log in to manage payment methods."}});
  assert.match(copy(error.render()),/Log in to manage payment methods/);
  assert.doesNotMatch(copy(error.render()),/Live payments|Test mode/);
});

test("add and confirmed remove keep the existing request and result behavior", async () => {
  const config = {ok:true,data:{configured:true,mode:"test",paymentMethods:[card]}};
  const add = await fixture(config);
  add.replies.push({ok:true,data:{url:"https://example.test/mock-checkout"}});
  add.click("Add card");
  assert.equal(add.findButton("Opening Stripe…")?.props.disabled,true);
  await tick();
  assert.deepEqual(add.destinations,["https://example.test/mock-checkout"]);
  assert.equal(add.requests[1].options?.method,"POST");
  const remove = await fixture(config);
  remove.setConfirm(false);
  remove.click("Remove Visa ending in 2156");
  assert.equal(remove.requests.length,1);
  assert.match(remove.prompts[0],/visa ending in 2156/);
  remove.setConfirm(true);
  remove.replies.push({ok:false,data:{error:"Could not remove fixture."}});
  remove.click("Remove Visa ending in 2156");
  await tick();
  assert.match(copy(remove.render()),/Could not remove fixture/);
  assert.match(copy(remove.render()),/Visa ending in 2156/);
  remove.replies.push({ok:true,data:{removed:true}});
  remove.click("Remove Visa ending in 2156");
  await tick();
  assert.equal(remove.requests[2].options?.method,"DELETE");
  assert.deepEqual(JSON.parse(String(remove.requests[2].options?.body)),{paymentMethodId:"pm_fixture"});
  assert.match(copy(remove.render()),/Payment method removed/);
  assert.doesNotMatch(copy(remove.render()),/Visa ending in 2156/);
});
