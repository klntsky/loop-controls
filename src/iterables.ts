/**
 * Creates a lazy iterable over a numeric range
 * @param start - Start value (or end if only one argument)
 * @param end - End value (exclusive)
 * @param step - Step size (default: 1)
 */
export function range(start: number): Iterable<number>;
export function range(start: number, end: number): Iterable<number>;
export function range(start: number, end: number, step: number): Iterable<number>;
export function range(start: number, end?: number, step: number = 1): Iterable<number> {
  // Handle single argument case: range(10) means range(0, 10)
  if (end === undefined) {
    end = start;
    start = 0;
  }
  
  return {
    *[Symbol.iterator]() {
      if (step > 0) {
        for (let i = start; i < end!; i += step) {
          yield i;
        }
      } else if (step < 0) {
        for (let i = start; i > end!; i += step) {
          yield i;
        }
      }
      // If step === 0, yield nothing (infinite loop prevention)
    }
  };
}

/**
 * Creates a lazy iterable that repeats a value
 * @param value - Value to repeat
 * @param count - Number of times to repeat (infinite if not provided)
 */
export function repeat<T>(value: T, count?: number): Iterable<T> {
  return {
    *[Symbol.iterator]() {
      if (count === undefined) {
        while (true) {
          yield value;
        }
      } else {
        for (let i = 0; i < count; i++) {
          yield value;
        }
      }
    }
  };
}

/**
 * Creates a lazy iterable that counts up from a starting value
 * @param start - Starting value (default: 0)
 * @param step - Step size (default: 1)
 */
export function count(start: number = 0, step: number = 1): Iterable<number> {
  return {
    *[Symbol.iterator]() {
      let current = start;
      while (true) {
        yield current;
        current += step;
      }
    }
  };
} 