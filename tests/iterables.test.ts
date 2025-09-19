import { range, repeat, count } from '../src/iterables.js';

describe('loop-controls-iterables', () => {
  describe('range', () => {
    it('should create range from 0 to n-1 with single argument', () => {
      const result = Array.from(range(5));
      expect(result).toEqual([0, 1, 2, 3, 4]);
    });

    it('should create empty range for 0', () => {
      const result = Array.from(range(0));
      expect(result).toEqual([]);
    });

    it('should create range with start and end', () => {
      const result = Array.from(range(3, 7));
      expect(result).toEqual([3, 4, 5, 6]);
    });

    it('should create range with custom step', () => {
      const result = Array.from(range(0, 10, 2));
      expect(result).toEqual([0, 2, 4, 6, 8]);
    });

    it('should create reverse range with negative step', () => {
      const result = Array.from(range(10, 0, -2));
      expect(result).toEqual([10, 8, 6, 4, 2]);
    });

    it('should create range with larger step', () => {
      const result = Array.from(range(1, 20, 5));
      expect(result).toEqual([1, 6, 11, 16]);
    });

    it('should handle range that does not align with step', () => {
      const result = Array.from(range(0, 10, 3));
      expect(result).toEqual([0, 3, 6, 9]);
    });

    it('should create empty range when step is wrong direction', () => {
      const result1 = Array.from(range(5, 10, -1));
      const result2 = Array.from(range(10, 5, 1));
      expect(result1).toEqual([]);
      expect(result2).toEqual([]);
    });

    it('should handle zero step by returning empty range', () => {
      const result = Array.from(range(0, 10, 0));
      expect(result).toEqual([]);
    });

    it('should work with negative numbers', () => {
      const result = Array.from(range(-3, 3));
      expect(result).toEqual([-3, -2, -1, 0, 1, 2]);
    });

    it('should work with decimal steps', () => {
      const result = Array.from(range(0, 2, 0.5));
      expect(result).toEqual([0, 0.5, 1, 1.5]);
    });

    it('should be lazy and work with for-of loops', () => {
      const visited: number[] = [];
      for (const i of range(3)) {
        visited.push(i);
        if (i === 1) break; // Early break
      }
      expect(visited).toEqual([0, 1]);
    });
  });

  describe('repeat', () => {
    it('should repeat a value n times', () => {
      const result = Array.from(repeat('hello', 3));
      expect(result).toEqual(['hello', 'hello', 'hello']);
    });

    it('should repeat a number', () => {
      const result = Array.from(repeat(42, 4));
      expect(result).toEqual([42, 42, 42, 42]);
    });

    it('should return empty array for 0 count', () => {
      const result = Array.from(repeat('test', 0));
      expect(result).toEqual([]);
    });

    it('should work with objects', () => {
      const obj = { id: 1, name: 'test' };
      const result = Array.from(repeat(obj, 2));
      expect(result).toEqual([obj, obj]);
      // Verify it's the same reference
      expect(result[0]).toBe(result[1]);
    });

    it('should be infinite when no count provided', () => {
      const iterator = repeat('infinite')[Symbol.iterator]();
      expect(iterator.next().value).toBe('infinite');
      expect(iterator.next().value).toBe('infinite');
      expect(iterator.next().value).toBe('infinite');
      // Test it doesn't end
      for (let i = 0; i < 1000; i++) {
        expect(iterator.next().done).toBe(false);
      }
    });

    it('should be lazy and work with early breaks', () => {
      const visited: string[] = [];
      for (const item of repeat('test', 10)) {
        visited.push(item);
        if (visited.length === 3) break;
      }
      expect(visited).toEqual(['test', 'test', 'test']);
    });

    it('should work with null and undefined', () => {
      const nullResult = Array.from(repeat(null, 2));
      const undefinedResult = Array.from(repeat(undefined, 2));
      expect(nullResult).toEqual([null, null]);
      expect(undefinedResult).toEqual([undefined, undefined]);
    });
  });

  describe('count', () => {
    it('should count from 0 by default', () => {
      const iterator = count()[Symbol.iterator]();
      expect(iterator.next().value).toBe(0);
      expect(iterator.next().value).toBe(1);
      expect(iterator.next().value).toBe(2);
      expect(iterator.next().value).toBe(3);
    });

    it('should count from custom start', () => {
      const iterator = count(10)[Symbol.iterator]();
      expect(iterator.next().value).toBe(10);
      expect(iterator.next().value).toBe(11);
      expect(iterator.next().value).toBe(12);
    });

    it('should count with custom step', () => {
      const iterator = count(0, 5)[Symbol.iterator]();
      expect(iterator.next().value).toBe(0);
      expect(iterator.next().value).toBe(5);
      expect(iterator.next().value).toBe(10);
      expect(iterator.next().value).toBe(15);
    });

    it('should count backwards with negative step', () => {
      const iterator = count(10, -2)[Symbol.iterator]();
      expect(iterator.next().value).toBe(10);
      expect(iterator.next().value).toBe(8);
      expect(iterator.next().value).toBe(6);
      expect(iterator.next().value).toBe(4);
    });

    it('should work with decimals', () => {
      const iterator = count(0.5, 0.1)[Symbol.iterator]();
      expect(iterator.next().value).toBeCloseTo(0.5);
      expect(iterator.next().value).toBeCloseTo(0.6);
      expect(iterator.next().value).toBeCloseTo(0.7);
    });

    it('should be infinite', () => {
      const iterator = count()[Symbol.iterator]();
      // Test it keeps going for a while
      for (let i = 0; i < 10000; i++) {
        const next = iterator.next();
        expect(next.done).toBe(false);
        expect(next.value).toBe(i);
      }
    });

    it('should work with for-of and early break', () => {
      const visited: number[] = [];
      for (const i of count(5, 2)) {
        visited.push(i);
        if (visited.length === 4) break;
      }
      expect(visited).toEqual([5, 7, 9, 11]);
    });

    it('should handle zero step (though not recommended)', () => {
      const iterator = count(5, 0)[Symbol.iterator]();
      expect(iterator.next().value).toBe(5);
      expect(iterator.next().value).toBe(5);
      expect(iterator.next().value).toBe(5);
    });

    it('should work with negative start values', () => {
      const iterator = count(-5, 3)[Symbol.iterator]();
      expect(iterator.next().value).toBe(-5);
      expect(iterator.next().value).toBe(-2);
      expect(iterator.next().value).toBe(1);
      expect(iterator.next().value).toBe(4);
    });
  });

  describe('integration tests', () => {
    it('should work together for complex patterns', () => {
      // Get every other number from range using count
      const evens: number[] = [];
      for (const i of count(0, 2)) {
        if (i >= 10) break;
        evens.push(i);
      }
      expect(evens).toEqual([0, 2, 4, 6, 8]);

      // Repeat a range pattern
      const pattern = Array.from(range(3));
      const repeated = Array.from(repeat(pattern, 2));
      expect(repeated).toEqual([[0, 1, 2], [0, 1, 2]]);
    });

    it('should handle edge cases gracefully', () => {
      // Empty ranges
      expect(Array.from(range(0))).toEqual([]);
      expect(Array.from(range(5, 5))).toEqual([]);
      
      // Zero repetitions
      expect(Array.from(repeat('test', 0))).toEqual([]);
      
      // Large numbers should work (within JS number limits)
      const largeRange = Array.from(range(1000000, 1000003));
      expect(largeRange).toEqual([1000000, 1000001, 1000002]);
    });
  });
}); 