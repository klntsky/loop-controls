import { $control as $, _Break, _Continue, type Control } from "./core.js";

export function forEach<T>(
  iter: Iterable<T>,
  fn: (item: T, control: Control, index: number) => void
): { broken: false } | { broken: true } {
  let i = 0;
  for (const item of iter) {
    try {
      fn(item, $, i++);
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return { broken: true };
      throw e;
    }
  }
  return { broken: false };
}

export function reduce<T, A>(
  iter: Iterable<T>,
  seed: A,
  fn: (acc: A, item: T, control: Control, index: number) => A
): A {
  let acc = seed, i = 0;
  for (const item of iter) {
    try {
      acc = fn(acc, item, $, i++);
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return ((e as _Break).value !== undefined ? (e as _Break).value : acc) as A;
      throw e;
    }
  }
  return acc;
}

export function find<T>(
  iter: Iterable<T>,
  fn: (item: T, control: Control, index: number) => boolean
): T | undefined;
export function find<T, S extends T>(
  iter: Iterable<T>,
  fn: (item: T, control: Control, index: number) => item is S
): S | undefined;
export function find<T>(
  iter: Iterable<T>,
  fn: (item: T, control: Control, index: number) => boolean
): T | undefined {
  let i = 0;
  for (const item of iter) {
    try {
      if (fn(item, $, i++)) return item;
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return (e as _Break).value as T | undefined;
      throw e;
    }
  }
  return undefined;
}
