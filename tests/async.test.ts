import { forEachAsync, reduceAsync, findAsync } from '../src/async.js';
import { $control } from '../src/core.js';

// Helper to create async iterables
function* createAsyncIterable<T>(items: T[]): Generator<T> {
  for (const item of items) {
    yield item;
  }
}

async function* createAsyncGenerator<T>(items: T[]): AsyncGenerator<T> {
  for (const item of items) {
    await new Promise(resolve => setTimeout(resolve, 1));
    yield item;
  }
}

describe('loop-controls-async', () => {
  describe('forEachAsync', () => {
    it('should iterate over all items when no control flow is used', async () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = await forEachAsync(items, async (item, $, index) => {
        visited.push(item);
        expect(typeof index).toBe('number');
        // expect($).toBe($control);
        expect(typeof $.break).toBe('function');
        expect(typeof $.continue).toBe('function');
      });
      
      expect(visited).toEqual([1, 2, 3, 4, 5]);
      expect(result).toEqual({ broken: false });
    });

    it('should work with async iterables', async () => {
      const items = createAsyncGenerator([1, 2, 3]);
      const visited: number[] = [];
      
      const result = await forEachAsync(items, async (item) => {
        visited.push(item);
      });
      
      expect(visited).toEqual([1, 2, 3]);
      expect(result).toEqual({ broken: false });
    });

    it('should skip items when continue is called', async () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = await forEachAsync(items, async (item, $) => {
        if (item % 2 === 0) $.continue();
        visited.push(item);
      });
      
      expect(visited).toEqual([1, 3, 5]);
      expect(result).toEqual({ broken: false });
    });

    it('should break early when break is called', async () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = await forEachAsync(items, async (item, $) => {
        if (item === 3) $.break();
        visited.push(item);
      });
      
      expect(visited).toEqual([1, 2]);
      expect(result).toEqual({ broken: true });
    });

    it('should handle async operations in callbacks', async () => {
      const items = [10, 20, 30];
      const visited: number[] = [];
      
      await forEachAsync(items, async (item) => {
        await new Promise(resolve => setTimeout(resolve, 5));
        visited.push(item * 2);
      });
      
      expect(visited).toEqual([20, 40, 60]);
    });

    it('should propagate async errors', async () => {
      const items = [1, 2, 3];
      const error = new Error('async test error');
      
      await expect(
        forEachAsync(items, async () => {
          throw error;
        })
      ).rejects.toThrow(error);
    });

    it('nested: inner break should not break outer loop', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const outerResult = await forEachAsync(outerItems, async (outerItem) => {
        const innerResult = await forEachAsync(innerItems, async (innerItem, inner$) => {
          if (innerItem === 'b') inner$.break();
          visited.push([outerItem, innerItem]);
        });
        expect(innerResult).toEqual({ broken: true });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited).toEqual([
        [1, 'a'],
        [2, 'a'],
        [3, 'a'],
      ]);
    });

    it('nested: calling outer break from inner should break outer loop', async () => {
      const outerItems = [1, 2, 3, 4];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const outerResult = await forEachAsync(outerItems, async (outerItem, outer$) => {
        await forEachAsync(innerItems, async (innerItem) => {
          visited.push([outerItem, innerItem]);
          if (outerItem === 2 && innerItem === 'b') {
            outer$.break();
          }
        });
      });

      expect(outerResult).toEqual({ broken: true });
      expect(visited).toEqual([
        [1, 'a'], [1, 'b'], [1, 'c'],
        [2, 'a'], [2, 'b'],
      ]);
    });

    it('nested: inner continue should not affect outer loop', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const outerResult = await forEachAsync(outerItems, async (outerItem) => {
        const innerResult = await forEachAsync(innerItems, async (innerItem, inner$) => {
          if (innerItem === 'b') inner$.continue();
          visited.push([outerItem, innerItem]);
        });
        expect(innerResult).toEqual({ broken: false });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited).toEqual([
        [1, 'a'], [1, 'c'],
        [2, 'a'], [2, 'c'],
        [3, 'a'], [3, 'c'],
      ]);
    });

    it('nested: calling outer continue from inner should continue outer iteration', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const outerResult = await forEachAsync(outerItems, async (outerItem, outer$) => {
        await forEachAsync(innerItems, async (innerItem) => {
          visited.push([outerItem, innerItem]);
          if (innerItem === 'b') outer$.continue();
        });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited).toEqual([
        [1, 'a'], [1, 'b'],
        [2, 'a'], [2, 'b'],
        [3, 'a'], [3, 'b'],
      ]);
    });

    it('nested: inner continue then outer break from inner should break outer', async () => {
      const outerItems = [1, 2, 3, 4];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const outerResult = await forEachAsync(outerItems, async (outerItem, outer$) => {
        await forEachAsync(innerItems, async (innerItem, inner$) => {
          if (outerItem === 2 && innerItem === 'b') { 
            visited.push([outerItem, innerItem]); 
            outer$.break(); 
          }
          if (innerItem === 'b') inner$.continue();
          visited.push([outerItem, innerItem]);
        });
      });

      expect(outerResult).toEqual({ broken: true });
      expect(visited).toEqual([
        [1, 'a'], [1, 'c'],
        [2, 'a'], [2, 'b'],
      ]);
    });
  });

  describe('reduceAsync', () => {
    it('should accumulate values normally', async () => {
      const items = [1, 2, 3, 4];
      
      const result = await reduceAsync(items, 0, async (acc, item) => acc + item);
      
      expect(result).toBe(10);
    });

    it('should work with async iterables', async () => {
      const items = createAsyncGenerator([5, 10, 15]);
      
      const result = await reduceAsync(items, 0, async (acc, item) => acc + item);
      
      expect(result).toBe(30);
    });

    it('should skip items when continue is called', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await reduceAsync(items, 0, async (acc, item, $) => {
        if (item % 2 === 0) $.continue();
        return acc + item;
      });
      
      expect(result).toBe(9); // 1 + 3 + 5
    });

    it('should break early with current accumulator', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await reduceAsync(items, 0, async (acc, item, $) => {
        if (item === 3) $.break();
        return acc + item;
      });
      
      expect(result).toBe(3); // 1 + 2
    });

    it('should break early with custom value', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await reduceAsync(items, 0, async (acc, item, $) => {
        if (item === 3) $.break(100);
        return acc + item;
      });
      
      expect(result).toBe(100);
    });

    it('should handle async operations in reducer', async () => {
      const items = [1, 2, 3];
      
      const result = await reduceAsync(items, [], async (acc: number[], item) => {
        await new Promise(resolve => setTimeout(resolve, 1));
        return [...acc, item * 2];
      });
      
      expect(result).toEqual([2, 4, 6]);
    });

    it('should pass correct indices', async () => {
      const items = [10, 20, 30];
      const params: Array<{acc: number, item: number, index: number}> = [];
      
      await reduceAsync(items, 5, async (acc, item, $, index) => {
        params.push({ acc, item, index });
        return acc + item;
      });
      
      expect(params).toEqual([
        { acc: 5, item: 10, index: 0 },
        { acc: 15, item: 20, index: 1 },
        { acc: 35, item: 30, index: 2 },
      ]);
    });

    it('should propagate errors in reducer', async () => {
      const items = [1, 2, 3];
      const error = new Error('reduceAsync error');
      await expect(
        reduceAsync(items, 0, async () => { throw error; })
      ).rejects.toThrow(error);
    });
  });

  describe('findAsync', () => {
    it('should find the first matching item', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await findAsync(items, async item => item > 3);
      
      expect(result).toBe(4);
    });

    it('should return undefined when no match found', async () => {
      const items = [1, 2, 3];
      
      const result = await findAsync(items, async item => item > 5);
      
      expect(result).toBeUndefined();
    });

    it('should work with async iterables', async () => {
      const items = createAsyncGenerator([10, 20, 30, 40]);
      
      const result = await findAsync(items, async item => item > 25);
      
      expect(result).toBe(30);
    });

    it('should skip items when continue is called', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await findAsync(items, async (item, $) => {
        if (item < 4) $.continue();
        return item === 4;
      });
      
      expect(result).toBe(4);
    });

    it('should break and return custom value', async () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = await findAsync(items, async (item, $) => {
        if (item === 2) $.break('early');
        return false;
      });
      
      expect(result).toBe('early');
    });

    it('should handle async operations in predicate', async () => {
      const items = ['a', 'b', 'c', 'd'];
      
      const result = await findAsync(items, async (item) => {
        await new Promise(resolve => setTimeout(resolve, 1));
        return item === 'c';
      });
      
      expect(result).toBe('c');
    });

    it('should pass correct indices', async () => {
      const items = ['x', 'y', 'z'];
      const indices: number[] = [];
      
      await findAsync(items, async (item, $, index) => {
        indices.push(index);
        return false;
      });
      
      expect(indices).toEqual([0, 1, 2]);
    });

    it('should work with complex async operations', async () => {
      const items = [
        { id: 1, value: 'first' },
        { id: 2, value: 'second' },
        { id: 3, value: 'third' },
      ];
      
      const result = await findAsync(items, async (item) => {
        // Simulate async operation like API call
        await new Promise(resolve => setTimeout(resolve, 1));
        return item.value.includes('second');
      });
      
      expect(result).toEqual({ id: 2, value: 'second' });
    });

    it('should propagate errors in predicate', async () => {
      const items = [1, 2, 3];
      const error = new Error('findAsync error');
      await expect(
        findAsync(items, async () => { throw error; })
      ).rejects.toThrow(error);
    });
  });
}); 