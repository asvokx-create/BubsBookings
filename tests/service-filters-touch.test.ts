import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

// Exercise the component's actual event listeners without requiring a browser in CI.
const compiled = ts.transpileModule(readFileSync("components/service-filters-menu.tsx", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function menu() {
  class Target {}
  const inside = new Target(), outside = new Target(), option = new Target();
  const details = {
    open: true,
    contains: (node: Target) => node === inside,
    querySelectorAll: () => [{ getAttribute: () => "price" }],
  };
  const listeners = new Map<string, (event: object) => void>();
  const document = {
    getElementById: (id: string) => id === "price" ? { contains: (node: Target) => node === option } : null,
    addEventListener: (name: string, listener: (event: object) => void) => listeners.set(name, listener),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  let cleanup = () => {};
  const deps: Record<string, unknown> = {
    react: {
      useRef: () => ({ current: details }),
      useEffect: (effect: () => () => void) => { cleanup = effect(); },
    },
    "@/components/ui-icon": { default: () => null },
    "react/jsx-runtime": { jsx: () => null, jsxs: () => null },
  };
  const outputs = {} as { default: (props: object) => void };
  new Function("exports", "require", "document", "Node", compiled)(outputs, (name: string) => deps[name], document, Target);
  outputs.default({ initiallyOpen: true });
  function send(type: string, target = outside, overrides: object = {}) {
    listeners.get(type)?.({ type, target, pointerType: "touch", isPrimary: true, pointerId: 1, clientX: 20, clientY: 50, ...overrides });
  }
  return { details, send, inside, outside, option, cleanup, listeners };
}

test("touch scrolling beside More filters does not dismiss the panel, but a completed tap does", () => {
  const { send, details, outside, cleanup, listeners } = menu();
  send("pointerdown");
  assert.equal(details.open, true);
  send("pointercancel");
  send("pointerup");
  assert.equal(details.open, true);
  send("pointerdown");
  send("pointermove", outside, { clientY: 10 });
  send("pointerup");
  assert.equal(details.open, true);
  send("pointerdown");
  send("pointerup", outside, { clientX: 60 });
  assert.equal(details.open, true);
  send("pointerdown");
  send("pointerdown", outside, { pointerId: 2, isPrimary: false });
  send("pointerup");
  assert.equal(details.open, true);
  send("pointerdown");
  send("pointerup", outside, { clientY: 52 });
  assert.equal(details.open, false);
  cleanup();
  assert.equal(listeners.size, 0);
});

test("inside and portal touches stay open; outside mouse presses still dismiss immediately", () => {
  const { send, details, inside, outside, option } = menu();
  for (const target of [inside, option]) {
    send("pointerdown", target);
    send("pointerup", target);
    assert.equal(details.open, true);
  }
  send("pointerdown", outside, { pointerType: "mouse" });
  assert.equal(details.open, false);
});
