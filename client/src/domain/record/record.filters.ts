import type { SummaryMap } from '@domain/involvement/involvement-summary.store';

import type { Record as RecordDomain } from './record.type';

export type AnonymityFilter = 'all' | 'anonymous' | 'identified';

export type RecordFilters = {
    search: string;
    status: 'all' | RecordDomain.Status;
    anonymity: AnonymityFilter;
};

export const INITIAL_RECORD_FILTERS: RecordFilters = { search: '', status: 'all', anonymity: 'all' };

export const ANONYMITY_FILTER_OPTIONS: { label: string; value: AnonymityFilter }[] = [
    { label: 'Todos os relatos', value: 'all' },
    { label: 'Somente anônimos', value: 'anonymous' },
    { label: 'Somente identificados', value: 'identified' },
];

function matchesSearch(record: RecordDomain.Model, term: string): boolean {
    return !term
        || record.title.toLowerCase().includes(term)
        || record.description.toLowerCase().includes(term)
        || (record.company?.name.toLowerCase().includes(term) ?? false);
}

/**
 * Relatos que atendem a todos os filtros. No filtro de anonimato, relatos cujo resumo
 * ainda não foi carregado (ou falhou) não entram: não se sabe se são anônimos.
 */
export function filterRecords(
    records: RecordDomain.Model[],
    filters: RecordFilters,
    summaries: SummaryMap
): RecordDomain.Model[] {
    const term = filters.search.trim().toLowerCase();

    return records.filter(record => {
        if (!matchesSearch(record, term))
            return false;

        if (filters.status !== 'all' && record.status !== filters.status)
            return false;

        if (filters.anonymity === 'all')
            return true;

        const summary = summaries.get(record.id);

        return summary?.status === 'loaded'
            && summary.isAnonymous === (filters.anonymity === 'anonymous');
    });
}
