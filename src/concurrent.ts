import { $control as $, _Break, _Continue, type Control } from "./core.js";

export type ConcurrentControl = Control & { signal: AbortSignal };

export async function forEachConcurrent<T>(
  items: T[],
  fn: (item: T, control: ConcurrentControl, index: number) => Promise<void>,
  { concurrency }: { concurrency?: number } = {}
): Promise<{ broken: false } | { broken: true }> {
  if (concurrency !== undefined && concurrency < 1) concurrency = 1;

  const c = new AbortController();
  const { signal } = c;
  let broken = false;
  let index = 0;

  const ctrl: ConcurrentControl = {
    signal,
    continue: (): never => { throw new _Continue(); },
    break: (value?: unknown): never => { c.abort(); throw new _Break(value); },
  };

  const worker = async () => {
    while (!signal.aborted) {
      const i = index++;
      if (i >= items.length) return;
      const item = items[i];
      try {
        await fn(item, ctrl, i);
      } catch (e) {
        if (e instanceof _Continue) continue;
        if (e instanceof _Break) { broken = true; return; }
        c.abort();
        throw e;
      }
    }
  };

  const workerCount = concurrency ?? items.length;
  const workers = Array.from({ length: workerCount }, () => worker());
  try {
    await Promise.all(workers);
  } catch (e) {
    if (!(e instanceof _Break) && !(e instanceof _Continue)) throw e;
    broken = true;
  }

  return { broken };
}
