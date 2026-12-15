import { describe, expect, it } from 'vitest';

import { mapWithConcurrency } from './concurrency';

const tick = () => new Promise(resolve => setTimeout(resolve, 1));

describe('mapWithConcurrency', () => {
    it('keeps the input order in the results', async () => {
        const results = await mapWithConcurrency([30, 10, 20], 2, async value => {
            await new Promise(resolve => setTimeout(resolve, value));

            return value * 2;
        });

        expect(results).toEqual([60, 20, 40]);
    });

    it('never runs more than `limit` tasks at the same time', async () => {
        let running = 0;
        let peak = 0;

        await mapWithConcurrency(Array.from({ length: 10 }, (_, i) => i), 3, async () => {
            running++;
            peak = Math.max(peak, running);
            await tick();
            running--;
        });

        expect(peak).toBe(3);
    });

    it('resolves immediately for an empty list', async () => {
        expect(await mapWithConcurrency([], 4, async () => 1)).toEqual([]);
    });
});
