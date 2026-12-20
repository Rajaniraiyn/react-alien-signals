/**
 * React Alien Signals
 *
 * React Alien Signals is a TypeScript library that integrates Alien Signals with React,
 * providing concurrency-safe reactive state management using hooks. It offers writable signals,
 * computed signals, and reactive effects that seamlessly update React components without tearing.
 *
 * ## Features
 * - Create and update writable signals with [createSignal].
 * - Compute derived state with [createComputed].
 * - Run reactive side-effects with [createEffect].
 * - Manage effect lifecycles using [createSignalScope].
 * - React hooks for reading, selecting, deferring, and updating signal values.
 * - Signal effects aligned with React's insertion, layout, and passive phases.
 * - Effect scopes that start after commit and clean up on unmount.
 * - React automatically batches component renders from signal writes in the same event or task.
 * - Additional hooks like [useComputed] for easier use of computed signals.
 *
 * > **Note:** This library is built on top of [Alien Signals](https://github.com/stackblitz/alien-signals)
 * > and uses React's `useSyncExternalStore` for concurrency-safe re-renders.
 *
 * @module react-alien-signals
 */

"use client";

export * from "./core.js";
import {
  createComputed,
  createEffect,
  createSignal,
  createSignalScope,
  type ReadableSignal,
  type WritableSignal,
  type SignalSetter,
  type SignalEffectCallback,
  type SignalEffectDependencies,
} from "./core.js";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DependencyList,
} from "react";

type Listener = () => void;
type Subscribe = (notify: Listener) => Listener;

const subscriptions = /* @__PURE__ */ new WeakMap<ReadableSignal<unknown>, Subscribe>();

// Share one Alien effect per live source. Only React's commit phase attaches it.
function getSubscribe(signal: ReadableSignal<unknown>): Subscribe {
  const cached = subscriptions.get(signal);
  if (cached) return cached;

  let listeners: Set<Listener> | undefined;
  let stop: Listener | undefined;
  const subscribe: Subscribe = (notify) => {
    const active = listeners ??= new Set();
    if (!stop) {
      // The initial effect runs synchronously while the listener set is empty.
      stop = createEffect(() => {
        signal();
        active.forEach(callListener);
      });
    }
    active.add(notify);
    return () => {
      if (active.delete(notify) && !active.size) {
        stop!();
        stop = undefined;
        listeners = undefined;
      }
    };
  };
  subscriptions.set(signal, subscribe);
  return subscribe;
}

function callListener(listener: Listener): void {
  listener();
}

/** Creates a writable signal per mounted component. The initial value is used once. */
export function useLocalSignal<T>(initialValue: T): WritableSignal<T> {
  return useState(() => createSignal(initialValue))[0];
}

/** Publishes committed React values to Alien effects after React's passive phase begins. */
export function useSignalFromValue<T>(value: T): ReadableSignal<T> {
  const signal = useLocalSignal(value);
  useEffect(() => { signal(value); }, [signal, value]);
  return signal;
}

/**
 * React hook that subscribes to a writable signal—returning its current value plus a setter function.
 * Internally uses React's `useSyncExternalStore` for concurrency-safe re-renders.
 *
 * @template T - The type of the signal value.
 * @param signal - The writable signal.
 * @returns A tuple of [currentValue, setValue].
 *
 * @example
 * ```tsx
 * const count = createSignal(0);
 * function Counter() {
 *   const [value, setValue] = useSignal(count);
 *   return <button onClick={() => setValue(value + 1)}>{value}</button>;
 * }
 * ```
 */
export function useSignal<T>(
  signal: WritableSignal<T>,
  getServerSnapshot?: () => T,
): [T, SignalSetter<T>] {
  const value = useSignalValue(signal, getServerSnapshot);
  const setValue = useSetSignal(signal);

  return [value, setValue];
}

/**
 * React hook that subscribes to a readable Alien Signal (either writable or computed) and returns its current value.
 *
 * @template T - The type of the signal value.
 * @param signal - The readable signal.
 * @returns The current value of the signal.
 *
 * @example
 * ```tsx
 * const count = createSignal(0);
 * const double = createComputed(() => count() * 2);
 * function Display() {
 *   const countValue = useSignalValue(count);
 *   const doubleValue = useSignalValue(double);
 *   return <div>Count: {countValue}, Double: {doubleValue}</div>;
 * }
 * ```
 */
export function useSignalValue<T>(
  signal: WritableSignal<T>,
  getServerSnapshot?: () => T,
): T;
export function useSignalValue<T>(
  signal: ReadableSignal<T>,
  getServerSnapshot?: () => T,
): T;
export function useSignalValue<T>(
  signal: ReadableSignal<T>,
  getServerSnapshot?: () => T,
): T {
  return useSyncExternalStore(getSubscribe(signal), signal, getServerSnapshot ?? signal);
}

/** Returns a React-deferred snapshot while keeping the source subscription tear-free. */
export function useDeferredSignalValue<T>(
  signal: WritableSignal<T>,
  getServerSnapshot?: () => T,
): T;
export function useDeferredSignalValue<T>(
  signal: ReadableSignal<T>,
  getServerSnapshot?: () => T,
): T;
export function useDeferredSignalValue<T>(
  signal: ReadableSignal<T>,
  getServerSnapshot?: () => T,
): T {
  return useDeferredValue(useSignalValue(signal, getServerSnapshot));
}

/** Subscribes to a memoized slice and skips renders while the selected value is `Object.is` equal. */
export function useSignalSelector<T, Selected>(
  signal: WritableSignal<T>,
  selector: (value: T) => Selected,
  isEqual?: (previous: Selected, next: Selected) => boolean,
): Selected;
export function useSignalSelector<T, Selected>(
  signal: ReadableSignal<T>,
  selector: (value: T) => Selected,
  isEqual?: (previous: Selected, next: Selected) => boolean,
): Selected;
export function useSignalSelector<T, Selected>(
  signal: ReadableSignal<T>,
  selector: (value: T) => Selected,
  isEqual?: (previous: Selected, next: Selected) => boolean,
): Selected {
  const selected = useMemo(
    () => {
      let initialized = false;
      return createComputed<Selected>((previous) => {
        const next = selector(signal());
        if (initialized && isEqual?.(previous!, next)) return previous!;
        initialized = true;
        return next;
      });
    },
    [signal, selector, isEqual],
  );
  return useSignalValue(selected);
}

/**
 * React hook that returns only a setter function for a writable signal.
 * This is similar to Jotai's `useSetAtom` and can be helpful when you only need to update state.
 *
 * @template T - The type of the signal value.
 * @param signal - The writable signal.
 * @returns A setter function to update the signal.
 *
 * @example
 * ```tsx
 * const count = createSignal(0);
 * function IncrementButton() {
 *   const setCount = useSetSignal(count);
 *   return <button onClick={() => setCount((c) => c + 1)}>+1</button>;
 * }
 * ```
 */
export function useSetSignal<T>(
  signal: WritableSignal<T>,
): SignalSetter<T> {
  return useCallback(
    (val) => {
      if (typeof val === "function") {
        signal((val as (oldVal: T) => T)(signal()));
      } else {
        signal(val);
      }
    },
    [signal],
  );
}

/**
 * React hook for running a side effect that depends on Alien Signals.
 */
export function useSignalEffect(
  fn: SignalEffectCallback,
  deps: DependencyList = [fn],
): void {
  useEffect(() => createEffect(fn), deps);
}

function useSignalRevision(
  signals: SignalEffectDependencies,
): readonly [ReadableSignal<number>, number] {
  const revision = useMemo(
    () =>
      createComputed<number>((previous = -1) => {
        for (const signal of signals) signal();
        return previous + 1;
      }),
    signals,
  );
  // A replacement source can start at the same revision as the previous one.
  return [revision, useSignalValue(revision)];
}

/** Runs signal-dependent work in React's passive-effect phase. Keep the signal count fixed. */
export function useSignalPassiveEffect(
  signals: SignalEffectDependencies,
  fn: SignalEffectCallback,
  deps: DependencyList = [],
): void {
  const revision = useSignalRevision(signals);
  useEffect(fn, [...revision, ...deps]);
}

/** Runs signal-dependent work in React's layout-effect phase. Keep the signal count fixed. */
export function useSignalLayoutEffect(
  signals: SignalEffectDependencies,
  fn: SignalEffectCallback,
  deps: DependencyList = [],
): void {
  const revision = useSignalRevision(signals);
  useLayoutEffect(fn, [...revision, ...deps]);
}

/** Runs signal-dependent work in React’s insertion phase. Keep the signal count fixed. */
export function useSignalInsertionEffect(
  signals: SignalEffectDependencies,
  fn: SignalEffectCallback,
  deps: DependencyList = [],
): void {
  const revision = useSignalRevision(signals);
  useInsertionEffect(fn, [...revision, ...deps]);
}

/**
 * React hook for managing an Alien Signals effect scope.
 * Effects created within this scope are automatically cleaned up when the component unmounts.
 *
 * @template T - The return type of the callback within the scope.
 * @param callback - A function that creates signal effects.
 * @returns A stop function to cancel the scoped effects.
 *
 * @example
 * ```tsx
 * function ScopedEffects() {
 *   const stopScope = useSignalScope(() => {
 *     createEffect(() => {
 *       console.log('Scoped effect:', someSignal());
 *     });
 *   });
 *
 *   // Optionally, you can stop the scope manually if needed:
 *   // useEffect(() => () => stopScope(), [stopScope]);
 *
 *   return null;
 * }
 * ```
 */
export function useSignalScope(
  callback: () => void,
  deps: DependencyList = [callback],
): () => void {
  const activeScope = useRef<(() => void) | undefined>(undefined);
  const stopScope = useCallback(() => activeScope.current?.(), []);

  useEffect(() => {
    const dispose = createSignalScope(callback);
    const stopOnce = () => {
      if (activeScope.current === stopOnce) {
        activeScope.current = undefined;
        dispose();
      }
    };

    activeScope.current = stopOnce;
    return stopOnce;
  }, deps);

  return stopScope;
}

export function useComputed<T>(
  getter: () => T,
  /**
   * Dependency array for values read inside `getter`.
   * Behaves like the dependency array of `useMemo` / `useEffect`.
   */
  deps: DependencyList,
): T {
  const computed = useMemo(() => createComputed(getter), deps);
  return useSignalValue(computed);
}
