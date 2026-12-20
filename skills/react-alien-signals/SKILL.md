---
name: react-alien-signals
description: Build or debug React components using react-alien-signals and alien-signals 3. Use for writable and computed signals, selectors, batching, effect scopes, React lifecycle phases and hydration.
---

# React Alien Signals

Check the installed version. The local-signal hooks, comparator, server
snapshot arguments and core entry below require react-alien-signals 0.5+.
Alien signals are callable getters and writers. Solid signal tuples use a
different API.

## Choose ownership and subscriptions

- For per-mount state use `useLocalSignal(initial)`. Its initial value is used
  once. For shared state create a signal once in the app or request owner.
  Avoid creating a fresh source on each render.
- Use `useSignal(writable)` for [value, setter], `useSignalValue(read)` for
  read-only rendering or `useSetSignal(writable)` for a write-only component.
  Reading `signal()` directly in JSX does not subscribe React.
- A raw write is `count(count() + 1)`. The React hook setter accepts
  `setCount(n => n + 1)`. Wrap a function-valued update as `() => nextFunction`
  when using the hook setter.
- For a React-owned prop, `useSignalFromValue(prop)` publishes after commit.
  Render from the prop itself. Never mirror both directions with effects.
- Select immutable snapshots via `useSignalSelector(source, select, equal?)`.
  Keep selectors stable for cache reuse. Prefer replacing mutable objects.
  `trigger` wakes Alien dependents but React may skip identical references.

```tsx
import { useComputed, useLocalSignal, useSetSignal } from "react-alien-signals";

function Counter({ factor }: { factor: number }) {
  const count = useLocalSignal(0);
  const increment = useSetSignal(count);
  const scaled = useComputed(() => count() * factor, [count, factor]);
  return <button onClick={() => increment(n => n + 1)}>{scaled}</button>;
}
```

## Derive and clean up

- Use `createComputed` for a shared derivation and `useComputed(getter, deps)`
  for render-local derivations. Include captured React values and source
  identities in deps. Read signal values inside the getter.
- For tracked work use `useSignalEffect(fn, deps)` and return cleanup. Use
  `useSignalScope(callback, deps)` to own several effects. An inline callback
  without explicit deps restarts these hooks on each render.
- Choose `useSignalPassiveEffect`, `useSignalLayoutEffect` or
  `useSignalInsertionEffect` only for specific React commit timing.
  Pass a fixed-length list of signal accessors, then the callback and React deps.
  Reserve insertion effects for style injection. Avoid scheduling state updates there.
- Wrap related synchronous writes in `batch` when Alien effects must skip
  intermediate values. React render batching alone does not guarantee this.
  An async callback leaves the batch when it returns its promise.

## Boundaries and checks

Server-only modules import primitives from `react-alien-signals/core`.
Create a separate store per request. Transfer serializable data. For
`useSignal`, `useSignalValue` or `useDeferredSignalValue`, provide a stable
second-argument getter for the original server value when live data can change
before hydration. External writes stay synchronous inside a transition.
Use `useDeferredSignalValue` for expensive presentation work.

Test the relevant observable result, such as a selector skipping an unrelated
write, a replaced source no longer updating the view, Strict Mode cleanup,
or hydration reusing the original DOM node.
