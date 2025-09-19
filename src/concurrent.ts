import { _Break as BaseBreak, _Continue as BaseContinue, type Control } from "./core.js";

export type ConcurrentControl = Control & { signal: AbortSignal };

export async function forEachConcurrent<T>(
  items: T[],
  fn: (item: T, control: ConcurrentControl, index: number) => Promise<void>,
  { concurrency }: { concurrency?: number } = {}
): Promise<{ broken: false } | { broken: true }> {
  if (concurrency !== undefined && concurrency < 1) concurrency = 1;

  class LoopBreak<T = unknown> extends BaseBreak<T> {}
  class LoopContinue extends BaseContinue {}

  const c = new AbortController();
  const { signal } = c;
  let broken = false;
  let index = 0;

  const ctrl: ConcurrentControl = {
    signal,
    continue: (): never => { throw new LoopContinue(); },
    break: (value?: unknown): never => { c.abort(); throw new LoopBreak(value); },
  };

  const isControlError = (e: unknown): boolean => {
    return e instanceof LoopBreak || e instanceof LoopContinue || e instanceof BaseBreak || e instanceof BaseContinue;
  };

  const worker = async () => {
    while (!signal.aborted) {
      const i = index++;
      if (i >= items.length) return;
      const item = items[i];
      try {
        await fn(item, ctrl, i);
      } catch (e) {
        if (e instanceof LoopContinue || e instanceof BaseContinue) continue;
        if (e instanceof LoopBreak || e instanceof BaseBreak) { broken = true; return; }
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
    if (!isControlError(e)) throw e;
    broken = true;
  }

  return { broken };
}
