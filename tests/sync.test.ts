import { forEach, reduce, find } from '../src/sync.js';
import { $control } from '../src/core.js';

describe('loop-controls-sync', () => {
  describe('forEach', () => {
    it('should iterate over all items when no control flow is used', () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = forEach(items, (item, $, index) => {
        visited.push(item);
        expect(typeof index).toBe('number');
        expect($).toBe($control);
      });
      
      expect(visited).toEqual([1, 2, 3, 4, 5]);
      expect(result).toEqual({ broken: false });
    });

    it('should skip items when continue is called', () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = forEach(items, (item, $) => {
        if (item % 2 === 0) $.continue();
        visited.push(item);
      });
      
      expect(visited).toEqual([1, 3, 5]);
      expect(result).toEqual({ broken: false });
    });

    it('should break early when break is called', () => {
      const items = [1, 2, 3, 4, 5];
      const visited: number[] = [];
      
      const result = forEach(items, (item, $) => {
        if (item === 3) $.break();
        visited.push(item);
      });
      
      expect(visited).toEqual([1, 2]);
      expect(result).toEqual({ broken: true });
    });

    it('should pass correct indices', () => {
      const items = ['a', 'b', 'c'];
      const indices: number[] = [];
      
      forEach(items, (item, $, index) => {
        indices.push(index);
      });
      
      expect(indices).toEqual([0, 1, 2]);
    });

    it('should propagate other errors', () => {
      const items = [1, 2, 3];
      const error = new Error('test error');
      
      expect(() => {
        forEach(items, () => {
          throw error;
        });
      }).toThrow(error);
    });
  });

  describe('reduce', () => {
    it('should accumulate values normally', () => {
      const items = [1, 2, 3, 4];
      
      const result = reduce(items, 0, (acc, item) => acc + item);
      
      expect(result).toBe(10);
    });

    it('should skip items when continue is called', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = reduce(items, 0, (acc, item, $) => {
        if (item % 2 === 0) $.continue();
        return acc + item;
      });
      
      expect(result).toBe(9); // 1 + 3 + 5
    });

    it('should break early with current accumulator', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = reduce(items, 0, (acc, item, $) => {
        if (item === 3) $.break();
        return acc + item;
      });
      
      expect(result).toBe(3); // 1 + 2
    });

    it('should break early with custom value', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = reduce(items, 0, (acc, item, $) => {
        if (item === 3) $.break(100);
        return acc + item;
      });
      
      expect(result).toBe(100);
    });

    it('should pass correct indices and accumulator', () => {
      const items = [10, 20, 30];
      const params: Array<{acc: number, item: number, index: number}> = [];
      
      reduce(items, 5, (acc, item, $, index) => {
        params.push({ acc, item, index });
        return acc + item;
      });
      
      expect(params).toEqual([
        { acc: 5, item: 10, index: 0 },
        { acc: 15, item: 20, index: 1 },
        { acc: 35, item: 30, index: 2 },
      ]);
    });

    it('should work with different accumulator types', () => {
      const items = ['a', 'b', 'c'];
      
      const result = reduce(items, [] as string[], (acc, item) => {
        acc.push(item.toUpperCase());
        return acc;
      });
      
      expect(result).toEqual(['A', 'B', 'C']);
    });

    it('should propagate errors in reducer', () => {
      const items = [1, 2, 3];
      const error = new Error('reduce error');
      expect(() => reduce(items, 0, () => { throw error; })).toThrow(error);
    });
  });

  describe('find', () => {
    it('should find the first matching item', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = find(items, item => item > 3);
      
      expect(result).toBe(4);
    });

    it('should return undefined when no match found', () => {
      const items = [1, 2, 3];
      
      const result = find(items, item => item > 5);
      
      expect(result).toBeUndefined();
    });

    it('should skip items when continue is called', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = find(items, (item, $) => {
        if (item < 4) $.continue();
        return item === 4;
      });
      
      expect(result).toBe(4);
    });

    it('should break and return custom value', () => {
      const items = [1, 2, 3, 4, 5];
      
      const result = find(items, (item, $) => {
        if (item === 2) $.break('early');
        return false;
      });
      
      expect(result).toBe('early');
    });

    it('should pass correct indices', () => {
      const items = ['a', 'b', 'c'];
      const indices: number[] = [];
      
      find(items, (item, $, index) => {
        indices.push(index);
        return false;
      });
      
      expect(indices).toEqual([0, 1, 2]);
    });

    it('should work with complex objects', () => {
      const items = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
        { id: 3, name: 'Charlie' },
      ];
      
      const result = find(items, item => item.name === 'Bob');
      
      expect(result).toEqual({ id: 2, name: 'Bob' });
    });

    it('should propagate errors in predicate', () => {
      const items = [1, 2, 3];
      const error = new Error('find predicate error');
      expect(() => find(items, () => { throw error; })).toThrow(error);
    });
  });
}); 