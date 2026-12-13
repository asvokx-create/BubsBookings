import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

type Tree = {type: unknown; props: Record<string, unknown>};
const jsx = (type: unknown, props: Record<string, unknown>): Tree => ({type, props});
const match = (value: unknown, where: (node: Tree) => boolean): Tree | undefined => {
  if (Array.isArray(value)) {
    for (const next of value) { const found = match(next, where); if (found) return found; }
  } else if (value && typeof value === "object" && "props" in value) {
    const node = value as Tree;
    return where(node) ? node : match(node.props.children, where);
  }
};
const click = (node: Tree | undefined) => {
  assert.ok(node);
  (node.props.onClick as () => void)();
};
const source = readFileSync("components/provider-customer-tools.tsx", "utf8");
const compiled = ts.transpileModule(source, {compilerOptions: {
  module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022, jsx:ts.JsxEmit.ReactJSX,
}}).outputText;
const client = (customer_id: string, display_name: string) => ({
  customer_id,display_name,email:`${customer_id}@example.test`,booking_count:1,
  total_spent_cents:10500,last_service:"Detail",marketing_status:"unsubscribed",
});
const a = client("buyer-a","Past Customer A");
const b = client("buyer-b","Past Customer B");
const profile = (c: typeof a) => ({client:c,bookings:[],quotes:[],notes:[],reviews:[],events:[],tags:[],allTags:[]});
const flush = () => new Promise<void>(r=>setImmediate(r));

async function fixture() {
  const states: unknown[] = [];
  const effects: Array<() => unknown> = [];
  let cursor = 0;
  const requests: Array<{url:string; signal: AbortSignal; resolve:(r:Response)=>void; reject:(e:Error)=>void}> = [];
  const hooks = {
    useState(initial: unknown) {
      const slot=cursor++;
      if (!(slot in states)) states[slot]=initial;
      return [states[slot], (v:unknown)=>{states[slot]=typeof v==="function" ? v(states[slot]) : v;}];
    },
    useRef(initial:unknown) {
      const slot=cursor++;
      if (!(slot in states)) states[slot]={current:initial};
      return states[slot];
    },
    useEffect(fn:()=>unknown) {effects.push(fn);},
    useMemo(fn:()=>unknown) {return fn();},
  };
  const fetch = (url:string,opts:RequestInit) => {
    if (!url.includes("customerId")) return Promise.resolve(Response.json({clients:[a,b],total:2}));
    return new Promise<Response>((resolve,reject)=>requests.push({url,signal:opts.signal!,resolve,reject}));
  };
  const deps: Record<string,unknown> = {
    react:hooks,"react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"fragment"},
    "react-dom":{createPortal:(node:Tree)=>node},
    "@/components/use-modal-accessibility":{useModalAccessibility:()=>({current:null})},
  };
  const loaded = {exports:{} as {default:()=>Tree}};
  new Function("require","module","exports","fetch","document",compiled)(
    (name:string)=>deps[name]??(()=>null),loaded,loaded.exports,fetch,{body:{}},
  );
  const render = () => {cursor=0;return loaded.exports.default();};
  render();
  for (const effect of effects.splice(0)) effect();
  await flush();
  const button = (text:string) => match(render(),n=>n.type==="button"&&n.props.children===text);
  return {requests,render,button,
    openDesktop:()=>click(button("View profile")),
    openPhone:()=>click(button("View client")),
    close:()=>click(match(render(),n=>n.props["aria-label"]==="Close client profile")),
    dialog:()=>match(render(),n=>n.props.role==="dialog"),
  };
}

test("desktop and phone open the matching past customer in a persistent panel",async()=>{
  for (const open of ["openDesktop","openPhone"] as const) {
    const f=await fixture();
    f[open]();
    const loading=f.dialog();
    assert.ok(loading);
    assert.ok(match(loading,n=>n.props.role==="status"));
    assert.match(f.requests[0].url,/customerId=buyer-a$/);
    f.requests[0].resolve(Response.json(profile(a)));
    await flush();
    assert.ok(match(f.dialog(),n=>n.type==="h2"&&n.props.children==="Past Customer A"));
    assert.ok(match(f.dialog(),n=>n.props.children==="buyer-a@example.test"));
    assert.deepEqual(f.dialog()?.props.style, { backdropFilter: "none", WebkitBackdropFilter: "none" });
    assert.ok(match(f.dialog(),n=>n.type==="div"&&n.props.className==="contents"&&Boolean(n.props.ref)),
      "the tag portal retains its own host inside the dialog");
    const header = match(f.dialog(), n => n.type === "div" && Array.isArray(n.props.children) &&
      n.props.children.some(child => (child as Tree)?.props?.["aria-label"] === "Close client profile"));
    assert.ok(header, "profile header contains the close button");
    assert.match(String(header.props.className), /(?:^| )p-4(?: |$)/);
    assert.ok(match(header, n => typeof n.props.className === "string" &&
      n.props.className.split(" ").includes("min-w-0") && Boolean(match(n, child => child.type === "h2"))));
    f.close();
    assert.equal(f.dialog(),undefined);
  }
});

test("a failed or mismatched response stays open for retry without showing someone else",async()=>{
  const f=await fixture();
  f.openDesktop();
  f.requests[0].reject(new Error("offline"));
  await flush();
  assert.ok(match(f.dialog(),n=>n.props.role==="alert"));
  click(f.button("Try again"));
  f.requests[1].resolve(Response.json(profile(b)));
  await flush();
  assert.ok(match(f.dialog(),n=>n.props.role==="alert"));
  assert.equal(match(f.dialog(),n=>n.props.children==="Past Customer B"),undefined);
  click(f.button("Try again"));
  f.requests[2].resolve(Response.json(profile(a)));
  await flush();
  assert.ok(match(f.dialog(),n=>n.type==="h2"&&n.props.children==="Past Customer A"));
});

test("closing during loading aborts and a late response cannot reopen the panel",async()=>{
  const f=await fixture();
  f.openDesktop();
  f.close();
  assert.equal(f.requests[0].signal.aborted,true);
  f.requests[0].resolve(Response.json(profile(a)));
  await flush();
  assert.equal(f.dialog(),undefined);
});
