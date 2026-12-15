import type { SummaryMap } from '@domain/involvement/involvement-summary.store';
import { describe, expect, it } from 'vitest';

import { filterRecords, INITIAL_RECORD_FILTERS } from './record.filters';
import type { Record as RecordDomain } from './record.type';

const record = (id: number, status: RecordDomain.Status, title: string, company = 'XPTO'): RecordDomain.Model => ({
    id,
    title,
    description: `descrição ${title}`,
    status,
    company_id: 1,
    company: { name: company } as RecordDomain.Model['company'] & object,
    created_at: '2026-01-01',
    updated_at: null,
    deleted_at: null,
});

const records = [
    record(1, 'resolved', 'Assédio moral', 'Acme'),
    record(2, 'archived', 'Fraude em compras'),
    record(3, 'resolved', 'Desvio de verba'),
];

const summaries: SummaryMap = new Map([
    [1, { status: 'loaded', isAnonymous: true, count: 0 }],
    [2, { status: 'loaded', isAnonymous: false, count: 2 }],
    [3, { status: 'error' }],
]);

const ids = (filters: Partial<typeof INITIAL_RECORD_FILTERS>) =>
    filterRecords(records, { ...INITIAL_RECORD_FILTERS, ...filters }, summaries).map(r => r.id);

describe('filterRecords', () => {
    it('returns everything without filters', () => {
        expect(ids({})).toEqual([1, 2, 3]);
    });

    it('searches title, description and company, ignoring case and spaces', () => {
        expect(ids({ search: '  FRAUDE ' })).toEqual([2]);
        expect(ids({ search: 'descrição desvio' })).toEqual([3]);
        expect(ids({ search: 'acme' })).toEqual([1]);
    });

    it('filters by status', () => {
        expect(ids({ status: 'resolved' })).toEqual([1, 3]);
    });

    it('filters by anonymity, leaving out records whose summary is unknown', () => {
        expect(ids({ anonymity: 'anonymous' })).toEqual([1]);
        expect(ids({ anonymity: 'identified' })).toEqual([2]);
    });

    it('combines filters', () => {
        expect(ids({ status: 'resolved', anonymity: 'anonymous', search: 'assédio' })).toEqual([1]);
        expect(ids({ status: 'archived', anonymity: 'anonymous' })).toEqual([]);
    });
});
