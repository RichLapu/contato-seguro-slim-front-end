import type { SummaryMap } from '@domain/involvement/involvement-summary.store';
import { describe, expect, it } from 'vitest';

import { computeRecordMetrics } from './record.metrics';
import { RECORD_STATUS_OPTIONS } from './record.status';
import type { Record as RecordDomain } from './record.type';

const record = (id: number, status: RecordDomain.Status) => ({ id, status }) as RecordDomain.Model;

describe('computeRecordMetrics', () => {
    it('counts by status and by anonymity, separating pending and failed summaries', () => {
        const summaries: SummaryMap = new Map([
            [1, { status: 'loaded', isAnonymous: true, count: 0 }],
            [2, { status: 'loaded', isAnonymous: false, count: 1 }],
            [3, { status: 'loaded', isAnonymous: true, count: 2 }],
            [4, { status: 'error' }],
            [5, { status: 'loading' }],
        ]);

        const metrics = computeRecordMetrics(
            [record(1, 'resolved'), record(2, 'resolved'), record(3, 'archived'), record(4, 'awaiting_investigation'),
                record(5, 'investigation_in_progress'), record(6, 'resolved')],
            summaries
        );

        expect(metrics).toEqual({
            total: 6,
            byStatus: { awaiting_investigation: 1, investigation_in_progress: 1, resolved: 3, archived: 1 },
            anonymous: 2,
            identified: 1,
            pending: 2,
            failed: 1,
        });
    });

    it('returns zeros for no records', () => {
        const metrics = computeRecordMetrics([], new Map());

        expect(metrics.total).toBe(0);
        expect(Object.values(metrics.byStatus)).toEqual([0, 0, 0, 0]);
    });
});

describe('RECORD_STATUS_OPTIONS', () => {
    it('lists the four API statuses in order with Portuguese labels', () => {
        expect(RECORD_STATUS_OPTIONS).toEqual([
            { label: 'Aguardando investigação', value: 'awaiting_investigation' },
            { label: 'Investigação em andamento', value: 'investigation_in_progress' },
            { label: 'Resolvido', value: 'resolved' },
            { label: 'Arquivado', value: 'archived' },
        ]);
    });
});
