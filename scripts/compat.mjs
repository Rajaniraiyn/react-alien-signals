// Run against the installed tarball in an isolated React project.
import assert from "node:assert/strict";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { createElement, version } from "react";
import { renderToString } from "react-dom/server";
import { createSignal } from "react-alien-signals/core";
import { useSignal } from "react-alien-signals";

const live = createSignal(1);
let update;
function Counter() {
  const [value, set] = useSignal(live, () => 0);
  update = set;
  return createElement("span", null, value);
}

const html = renderToString(createElement(Counter));
assert.equal(html, "<span>0</span>");
GlobalRegistrator.register();
const { hydrateRoot } = await import("react-dom/client");
const { flushSync } = await import("react-dom");
const container = document.createElement("div");
container.innerHTML = html;
const original = container.firstChild;
const errors = [];
const root = hydrateRoot(container, createElement(Counter), {
  onRecoverableError: error => errors.push(error),
});
try {
  for (let i = 0; i < 100 && container.textContent !== "1"; i++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.deepEqual(errors, []);
  assert.equal(container.firstChild, original);
  assert.equal(container.textContent, "1");
  flushSync(() => update(value => value + 1));
  assert.equal(live(), 2);
  assert.equal(container.textContent, "2");
  flushSync(() => live(3));
  assert.equal(container.textContent, "3");
  console.log(`React ${version} passed SSR, hydration and bidirectional updates`);
} finally {
  root.unmount();
  // React 19 can queue scheduler work during unmount.
  await new Promise(resolve => setImmediate(resolve));
  await GlobalRegistrator.unregister();
}
