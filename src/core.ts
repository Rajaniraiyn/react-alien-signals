import {
  computed as alienComputed,
  endBatch,
  effect as alienEffect,
  effectScope as alienEffectScope,
  signal as alienSignal,
  startBatch,
  trigger as alienTrigger,
} from "alien-signals";

/**
 * Reads a reactive value.
 *
 * @template T - The type of the signal value.
 */
export type ReadableSignal<T> = () => T;

export type WritableSignal<T> = {
  (): T;
  (value: T): void;
};

export type SignalSetter<T> = (value: T | ((previous: T) => T)) => void;

export type SignalEffectCallback = () => void | (() => void);
export type SignalEffectDependencies = readonly ReadableSignal<unknown>[];

/**
 * Creates a writable Alien Signal.
 *
 * @template T - The type of the signal value.
 * @param initialValue - The initial value of the signal.
 * @returns A writable signal.
 *
 * @example
 * ```tsx
 * const count = createSignal(0);
 * count(10); // updates count to 10
 * count(); // returns 10
 * ```
 */
export const createSignal: <T>(initialValue: T) => WritableSignal<T> = alienSignal;

/**
 * Creates a computed Alien Signal based on a getter function.
 * Computed signals are read-only and update automatically when their dependencies change.
 *
 * @template T - The type of the computed value.
 * @param fn - A getter function returning the computed value.
 * @returns A computed signal.
 *
 * @example
 * ```tsx
 * const count = createSignal(1);
 * const double = createComputed(() => count() * 2);
 * ```
 */
export const createComputed: <T>(fn: (previousValue?: T) => T) => ReadableSignal<T> = alienComputed;

/**
 * Creates a reactive effect that automatically re-runs when its tracked signals update.
 *
 * @template T - The return type of the effect function (typically void).
 * @param fn - A function that will run whenever its tracked signals change.
 * @returns A stop function to cancel the effect.
 *
 * @example
 * ```tsx
 * const count = createSignal(1);
 * const stopEffect = createEffect(() => {
 *   console.log('Count is', count());
 * });
 *
 * // To stop the effect:
 * stopEffect();
 * ```
 */
export const createEffect: (fn: SignalEffectCallback) => () => void = alienEffect;

/**
 * Creates an effect scope that groups multiple reactive effects for lifecycle management.
 *
 * @template T - The return type of the callback.
 * @param callback - A function where effects can be created. All effects created within will be scoped.
 * @returns A stop function to cancel all effects within the scope.
 *
 * @example
 * ```tsx
 * const stopScope = createSignalScope(() => {
 *   createEffect(() => {
 *     console.log('Scoped effect');
 *   });
 * });
 *
 * // Later, stop all scoped effects:
 * stopScope();
 * ```
 */
export const createSignalScope: (callback: () => void) => () => void = alienEffectScope;

/** Runs signal writes as one propagation batch. Nested batches are supported. */
export function batch<T>(callback: () => T): T {
  startBatch();
  try {
    return callback();
  } finally {
    endBatch();
  }
}

/** Notifies dependents after mutating one or more signal values in place. */
export const trigger: (signalOrCollector: ReadableSignal<unknown>) => void = alienTrigger;

