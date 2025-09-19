import { $control as $, _Break, _Continue, type Control } from "./core.js";

export async function forEachAsync<T>(
  iter: AsyncIterable<T> | Iterable<T>,
  fn: (item: T, control: Control, index: number) => Promise<void>
): Promise<{ broken: false } | { broken: true }> {
  let i = 0;
  for await (const item of iter) {
    try {
      await fn(item, $, i++);
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return { broken: true };
      throw e;
    }
  }
  return { broken: false };
}

export async function reduceAsync<T, A>(
  iter: AsyncIterable<T> | Iterable<T>,
  seed: A,
  fn: (acc: A, item: T, control: Control, index: number) => Promise<A>
): Promise<A> {
  let acc = seed, i = 0;
  for await (const item of iter) {
    try {
      acc = await fn(acc, item, $, i++);
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return ((e as _Break).value !== undefined ? (e as _Break).value : acc) as A;
      throw e;
    }
  }
  return acc;
}

export async function findAsync<T>(
  iter: AsyncIterable<T> | Iterable<T>,
  fn: (item: T, control: Control, index: number) => Promise<boolean>
): Promise<T | undefined> {
  let i = 0;
  for await (const item of iter) {
    try {
      if (await fn(item, $, i++)) return item;
    } catch (e) {
      if (e instanceof _Continue) continue;
      if (e instanceof _Break) return (e as _Break).value as T | undefined;
      throw e;
    }
  }
  return undefined;
}
