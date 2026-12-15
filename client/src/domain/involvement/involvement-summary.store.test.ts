import type { Service } from '@domain/@shared/service.type';
import { describe, expect, it, vi } from 'vitest';

import type { listInvolvements } from './api/list-involvements.service';
import type { Involvement } from './involvement.type';
import { createInvolvementSummaryStore, SUMMARY_FRESH_FOR_MS, SUMMARY_MAX_PARALLEL } from './involvement-summary.store';

type Fetcher = typeof listInvolvements;

const listData = (count: number, isAnonymous: boolean): Involvement.ListData => ({
    involvements: Array.from({ length: count }, (_, i) => ({ id: i + 1 }) as Involvement.Model),
    is_anonymous: isAnonymous,
});

const ok = (data: Involvement.ListData): Service.DefaultResponse<Involvement.ListData> => ({ statusCode: 200, data });

const serverError: Service.ServerException = {
    statusCode: 500,
    error: { type: 'SERVER_ERROR', description: 'boom' },
};

function setup(fetcher: Fetcher) {
    let time = 1_000;
    const store = createInvolvementSummaryStore(fetcher, () => time);

    return { store, advance: (ms: number) => (time += ms) };
}

describe('involvement summary store', () => {
    it('loads one summary per record', async () => {
        const fetcher = vi.fn<Fetcher>(async id => ok(listData(id, id === 1)));
        const { store } = setup(fetcher);

        await store.ensure([1, 2]);

        expect(store.getSnapshot().get(1)).toEqual({ status: 'loaded', isAnonymous: true, count: 1 });
        expect(store.getSnapshot().get(2)).toEqual({ status: 'loaded', isAnonymous: false, count: 2 });
        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it('reuses fresh summaries across screens instead of querying again', async () => {
        const fetcher = vi.fn<Fetcher>(async () => ok(listData(0, true)));
        const { store, advance } = setup(fetcher);

        await store.ensure([1, 2]);
        advance(SUMMARY_FRESH_FOR_MS - 1);
        await store.ensure([1, 2, 3]);

        expect(fetcher.mock.calls.map(call => call[0])).toEqual([1, 2, 3]);
    });

    it('reloads summaries older than the freshness window', async () => {
        const fetcher = vi.fn<Fetcher>(async () => ok(listData(0, true)));
        const { store, advance } = setup(fetcher);

        await store.ensure([1]);
        advance(SUMMARY_FRESH_FOR_MS + 1);
        await store.ensure([1]);

        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it('does not repeat a query that is already running', async () => {
        const fetcher = vi.fn<Fetcher>(async () => ok(listData(0, true)));
        const { store } = setup(fetcher);

        await Promise.all([store.ensure([1]), store.ensure([1]), store.ensure([1, 1])]);

        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('limits the number of simultaneous queries', async () => {
        let running = 0;
        let peak = 0;
        const fetcher = vi.fn<Fetcher>(async () => {
            running++;
            peak = Math.max(peak, running);
            await new Promise(resolve => setTimeout(resolve, 1));
            running--;

            return ok(listData(0, true));
        });
        const { store } = setup(fetcher);

        await store.ensure(Array.from({ length: 12 }, (_, i) => i + 1));

        expect(fetcher).toHaveBeenCalledTimes(12);
        expect(peak).toBe(SUMMARY_MAX_PARALLEL);
    });

    it('marks failures as error (never as anonymous) and retries them later', async () => {
        const fetcher = vi.fn<Fetcher>()
            .mockResolvedValueOnce(serverError)
            .mockResolvedValueOnce(ok(listData(1, false)));
        const { store } = setup(fetcher);

        await store.ensure([1]);
        expect(store.getSnapshot().get(1)).toEqual({ status: 'error' });

        await store.ensure([1]);
        expect(store.getSnapshot().get(1)).toEqual({ status: 'loaded', isAnonymous: false, count: 1 });
    });

    it('treats a rejected request as error', async () => {
        const { store } = setup(vi.fn<Fetcher>().mockRejectedValue(new Error('offline')));

        await store.ensure([1]);

        expect(store.getSnapshot().get(1)).toEqual({ status: 'error' });
    });

    it('shows loading only for records without a known value', async () => {
        let resolve: (value: Awaited<ReturnType<Fetcher>>) => void = () => {};
        const fetcher = vi.fn<Fetcher>(() => new Promise(r => (resolve = r)));
        const { store } = setup(fetcher);

        const pending = store.ensure([1]);

        expect(store.getSnapshot().get(1)).toEqual({ status: 'loading' });

        resolve(ok(listData(0, true)));
        await pending;

        expect(store.getSnapshot().get(1)?.status).toBe('loaded');
    });

    it('keeps the value written by the app over an older query that finishes later', async () => {
        let resolve: (value: Awaited<ReturnType<Fetcher>>) => void = () => {};
        const fetcher = vi.fn<Fetcher>(() => new Promise(r => (resolve = r)));
        const { store } = setup(fetcher);

        const pending = store.ensure([1]);
        store.set(1, listData(3, false));
        resolve(ok(listData(0, true)));
        await pending;

        expect(store.getSnapshot().get(1)).toEqual({ status: 'loaded', isAnonymous: false, count: 3 });
    });

    it('knows a new record is anonymous without querying', async () => {
        const fetcher = vi.fn<Fetcher>();
        const { store } = setup(fetcher);

        store.setNewRecord(7);
        await store.ensure([7]);

        expect(store.getSnapshot().get(7)).toEqual({ status: 'loaded', isAnonymous: true, count: 0 });
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('notifies subscribers and returns a new snapshot only on changes', () => {
        const { store } = setup(vi.fn<Fetcher>());
        const listener = vi.fn();
        const unsubscribe = store.subscribe(listener);
        const before = store.getSnapshot();

        expect(store.getSnapshot()).toBe(before);

        store.setNewRecord(1);
        store.remove(1);

        expect(listener).toHaveBeenCalledTimes(2);
        expect(store.getSnapshot()).not.toBe(before);
        expect(store.getSnapshot().has(1)).toBe(false);

        unsubscribe();
        store.setNewRecord(2);
        expect(listener).toHaveBeenCalledTimes(2);
    });
});
