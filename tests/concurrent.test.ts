import { forEachConcurrent } from '../src/concurrent.js';
import { $control } from '../src/core.js';

describe('loop-controls-concurrent', () => {
  describe('forEachConcurrent', () => {
    it('should process all items concurrently when no control flow is used', async () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      const startTimes: number[] = [];
      
      const result = await forEachConcurrent(items, async (item, $, index) => {
        startTimes.push(Date.now());
        await new Promise(resolve => setTimeout(resolve, 10));
        visited.push(item);
        expect(typeof index).toBe('number');
        expect($).toHaveProperty('break');
        expect($).toHaveProperty('continue');
      });
      
      expect(visited.sort()).toEqual([1, 2, 3, 4, 5]);
      expect(result).toEqual({ broken: false });
      
      // Check that items started processing roughly at the same time (concurrency)
      const timeDiffs = startTimes.map(time => time - startTimes[0]);
      const maxDiff = Math.max(...timeDiffs);
      expect(maxDiff).toBeLessThan(50); // All should start within 50ms
    });

    it('should respect concurrency limit', async () => {
      const items = [1, 2, 3, 4, 5, 6, 7, 8];
      const activeCount = { value: 0 };
      const maxActiveCount = { value: 0 };
      
      const result = await forEachConcurrent(items, async (item) => {
        activeCount.value++;
        maxActiveCount.value = Math.max(maxActiveCount.value, activeCount.value);
        await new Promise(resolve => setTimeout(resolve, 20));
        activeCount.value--;
      }, { concurrency: 3 });
      
      expect(result).toEqual({ broken: false });
      expect(maxActiveCount.value).toBeLessThanOrEqual(3);
    });

    it('should handle continue control flow', async () => {
      const items = [1, 2, 3, 4, 5, 6];
      const visited: number[] = [];
      
      const result = await forEachConcurrent(items, async (item, $) => {
        if (item % 2 === 0) $.continue();
        await new Promise(resolve => setTimeout(resolve, 5));
        visited.push(item);
      });
      
      expect(visited.sort()).toEqual([1, 3, 5]);
      expect(result).toEqual({ broken: false });
    });

    it('should handle break control flow and abort remaining work', async () => {
      const items = [1, 2, 3, 4, 5, 6, 7, 8];
      const visited: number[] = [];
      const processedCount = { value: 0 };
      
      const result = await forEachConcurrent(items, async (item, $) => {
        processedCount.value++;
        if (item === 3) {
          visited.push(item);
          $.break();
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 20));
        visited.push(item);
      }, { concurrency: 2 });
      
      expect(result).toEqual({ broken: true });
      expect(visited).toContain(3);
      // Due to concurrency, some other items might have been processed too
      expect(processedCount.value).toBeLessThan(items.length);
    });

    it('should handle errors by aborting and propagating', async () => {
      const items = [1, 2, 3, 4, 5];
      const error = new Error('test error');
      
      await expect(
        forEachConcurrent(items, async (item) => {
          if (item === 3) {
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, 10));
        })
      ).rejects.toThrow(error);
    });

    it('should work with different concurrency levels', async () => {
      const items = Array.from({ length: 10 }, (_, i) => i);
      
      // Test concurrency 1 (sequential)
      const startTime1 = Date.now();
      await forEachConcurrent(items, async () => {
        await new Promise(resolve => setTimeout(resolve, 5));
      }, { concurrency: 1 });
      const time1 = Date.now() - startTime1;
      
      // Test concurrency 5
      const startTime5 = Date.now();
      await forEachConcurrent(items, async () => {
        await new Promise(resolve => setTimeout(resolve, 5));
      }, { concurrency: 5 });
      const time5 = Date.now() - startTime5;
      
      // Concurrent version should be significantly faster
      expect(time5).toBeLessThan(time1 * 0.8);
    });


    it('should pass correct indices', async () => {
      const items = ['a', 'b', 'c'];
      const indexMap = new Map<string, number>();
      
      await forEachConcurrent(items, async (item, $, index) => {
        indexMap.set(item, index);
      });
      
      expect(indexMap.get('a')).toBe(0);
      expect(indexMap.get('b')).toBe(1);
      expect(indexMap.get('c')).toBe(2);
    });

    it('should not limit concurrency by default', async () => {
      const items = Array.from({ length: 20 }, (_, i) => i);
      let maxActive = 0;
      let currentActive = 0;
      
      await forEachConcurrent(items, async () => {
        currentActive++;
        maxActive = Math.max(maxActive, currentActive);
        await new Promise(resolve => setTimeout(resolve, 10));
        currentActive--;
      });
      
      expect(maxActive).toBe(items.length);
      expect(maxActive).toBeGreaterThan(1); // Should be concurrent
    });

    it('should pass AbortSignal on control via $.signal', async () => {
      const items = [1];
      await forEachConcurrent(items, async (_item, $) => {
        expect($.signal).toBeInstanceOf(AbortSignal);
        expect(typeof $.signal.aborted).toBe('boolean');
        expect(typeof $.signal.addEventListener).toBe('function');
      });
    });
    
    it('nested: inner break should not affect outer async loop', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const { forEachAsync } = await import('../src/async.js');
      const outerResult = await forEachAsync(outerItems, async (outerItem) => {
        const innerResult = await forEachConcurrent(innerItems, async (innerItem, inner$) => {
          if (innerItem === 'b') inner$.break();
          await new Promise(resolve => setTimeout(resolve, 1));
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

    it('nested: inner continue should not affect outer async loop', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const { forEachAsync } = await import('../src/async.js');
      const outerResult = await forEachAsync(outerItems, async (outerItem) => {
        const innerResult = await forEachConcurrent(innerItems, async (innerItem, inner$) => {
          if (innerItem === 'b') inner$.continue();
          await new Promise(resolve => setTimeout(resolve, 1));
          visited.push([outerItem, innerItem]);
        });
        expect(innerResult).toEqual({ broken: false });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited.sort()).toEqual([
        [1, 'a'], [1, 'c'],
        [2, 'a'], [2, 'c'],
        [3, 'a'], [3, 'c'],
      ].sort());
    });

    it('nested: calling outer continue from inner should continue outer iteration', async () => {
      const outerItems = [1, 2, 3];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const { forEachAsync } = await import('../src/async.js');
      const outerResult = await forEachAsync(outerItems, async (outerItem, outer$) => {
        await forEachConcurrent(innerItems, async (innerItem) => {
          visited.push([outerItem, innerItem]);
          if (innerItem === 'b') outer$.continue();
        });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited).toEqual([
        [1, 'a'], [1, 'b'], [1, 'c'],
        [2, 'a'], [2, 'b'], [2, 'c'],
        [3, 'a'], [3, 'b'], [3, 'c'],
      ]);
    });

    it('nested: inner continue then outer break from inner should not break outer (concurrent)', async () => {
      const outerItems = [1, 2, 3, 4];
      const innerItems = ['a', 'b', 'c'];
      const visited: Array<[number, string]> = [];

      const { forEachAsync } = await import('../src/async.js');
      const outerResult = await forEachAsync(outerItems, async (outerItem, outer$) => {
        await forEachConcurrent(innerItems, async (innerItem, inner$) => {
          if (outerItem === 2 && innerItem === 'b') { 
            visited.push([outerItem, innerItem]);
            outer$.break(); 
          }
          if (innerItem === 'b') inner$.continue();
          visited.push([outerItem, innerItem]);
        });
      });

      expect(outerResult).toEqual({ broken: false });
      expect(visited).toEqual([
        [1, 'a'], [1, 'c'],
        [2, 'a'], [2, 'b'], [2, 'c'],
        [3, 'a'], [3, 'c'],
        [4, 'a'], [4, 'c'],
      ]);
    });
  });
}); 