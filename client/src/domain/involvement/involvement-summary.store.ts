import { mapWithConcurrency } from '@domain/@shared/concurrency';
import { hasServiceError } from '@domain/@shared/service.helper';
import type { Record as RecordDomain } from '@domain/record/record.type';

import { listInvolvements } from './api/list-involvements.service';
import { NEW_RECORD_SUMMARY, summarizeInvolvements } from './involvement.rules';
import type { Involvement } from './involvement.type';

type RecordId = RecordDomain.Model['id'];

export type SummaryMap = ReadonlyMap<RecordId, Involvement.Summary>;

/**
 * Por quanto tempo um resumo carregado é reaproveitado sem nova consulta
 * (ex.: ao ir do Dashboard para Relatos, ou ao recarregar a lista após editar um relato).
 */
export const SUMMARY_FRESH_FOR_MS = 30_000;

/** Máximo de consultas simultâneas, para não sobrecarregar a API ao carregar muitos relatos. */
export const SUMMARY_MAX_PARALLEL = 4;

const LOADING: Involvement.Summary = { status: 'loading' };
const ERROR: Involvement.Summary = { status: 'error' };

export type InvolvementSummaryStore = ReturnType<typeof createInvolvementSummaryStore>;

/**
 * Resumos de envolvidos por relato, compartilhados entre as telas.
 *
 * A API não informa o anonimato na listagem de relatos (e o back-end não pode ser alterado),
 * então cada resumo exige `GET /records/{id}/involvements`. O store reduz essas consultas ao mínimo:
 * - reaproveita resumos recentes entre telas;
 * - não repete consultas em andamento;
 * - limita as consultas simultâneas;
 * - é atualizado diretamente após vincular/desvincular, criar ou remover relatos, sem nova consulta.
 */
export function createInvolvementSummaryStore(
    fetcher: typeof listInvolvements = listInvolvements,
    now: () => number = Date.now
) {
    let summaries: SummaryMap = new Map();
    const loadedAt = new Map<RecordId, number>();
    const versions = new Map<RecordId, number>();
    const inFlight = new Map<RecordId, Promise<void>>();
    const listeners = new Set<() => void>();

    const write = (changes: [RecordId, Involvement.Summary | null][]) => {
        const next = new Map(summaries);

        for (const [id, summary] of changes) {
            if (summary === null) {
                next.delete(id);
                loadedAt.delete(id);
                continue;
            }

            next.set(id, summary);

            if (summary.status === 'loaded')
                loadedAt.set(id, now());
        }

        summaries = next;
        listeners.forEach(listener => listener());
    };

    /** Escrita vinda da própria aplicação: invalida consultas em andamento, que trariam um estado anterior. */
    const overwrite = (id: RecordId, summary: Involvement.Summary | null) => {
        versions.set(id, (versions.get(id) ?? 0) + 1);
        write([[id, summary]]);
    };

    const needsLoad = (id: RecordId) => {
        const summary = summaries.get(id);

        if (summary?.status !== 'loaded')
            return true;

        return now() - (loadedAt.get(id) ?? 0) > SUMMARY_FRESH_FOR_MS;
    };

    const load = (id: RecordId): Promise<void> => {
        const running = inFlight.get(id);

        if (running)
            return running;

        const version = versions.get(id) ?? 0;

        const promise = fetcher(id)
            .then(response => (hasServiceError(response) ? ERROR : summarizeInvolvements(response.data)))
            .catch(() => ERROR)
            .then(summary => {
                if ((versions.get(id) ?? 0) === version)
                    write([[id, summary]]);
            })
            .finally(() => inFlight.delete(id));

        inFlight.set(id, promise);

        return promise;
    };

    return {
        subscribe(listener: () => void) {
            listeners.add(listener);

            return () => {
                listeners.delete(listener);
            };
        },

        getSnapshot(): SummaryMap {
            return summaries;
        },

        /**
         * Garante os resumos dos relatos informados: consulta só os ausentes, com erro ou antigos.
         * Um resumo antigo continua visível enquanto é atualizado.
         */
        async ensure(ids: readonly RecordId[]): Promise<void> {
            const pending = [...new Set(ids)].filter(needsLoad);
            const withoutValue = pending.filter(id => summaries.get(id)?.status !== 'loaded');

            if (withoutValue.length > 0)
                write(withoutValue.map(id => [id, LOADING]));

            await mapWithConcurrency(pending, SUMMARY_MAX_PARALLEL, load);
        },

        /** Atualiza o resumo com uma lista de envolvidos já consultada (ex.: após vincular ou desvincular). */
        set(id: RecordId, data: Involvement.ListData) {
            overwrite(id, summarizeInvolvements(data));
        },

        /** Relato recém-criado: o resumo é conhecido sem consultar a API. */
        setNewRecord(id: RecordId) {
            overwrite(id, NEW_RECORD_SUMMARY);
        },

        remove(id: RecordId) {
            overwrite(id, null);
        },
    };
}
