import type { SummaryMap } from '@domain/involvement/involvement-summary.store';

import { RECORD_STATUSES } from './record.status';
import type { Record as RecordDomain } from './record.type';

export type RecordMetrics = {
    total: number;
    byStatus: Record<RecordDomain.Status, number>;
    anonymous: number;
    identified: number;
    /** Relatos cujo resumo de envolvidos ainda está carregando. */
    pending: number;
    /** Relatos cujo resumo de envolvidos não pôde ser consultado. */
    failed: number;
};

/** Indicadores dos relatos: total, distribuição por status e anônimos × identificados. */
export function computeRecordMetrics(records: RecordDomain.Model[], summaries: SummaryMap): RecordMetrics {
    const metrics: RecordMetrics = {
        total: records.length,
        byStatus: Object.fromEntries(RECORD_STATUSES.map(status => [status, 0])) as RecordMetrics['byStatus'],
        anonymous: 0,
        identified: 0,
        pending: 0,
        failed: 0,
    };

    for (const record of records) {
        metrics.byStatus[record.status] += 1;

        const summary = summaries.get(record.id);

        if (!summary || summary.status === 'loading')
            metrics.pending += 1;
        else if (summary.status === 'error')
            metrics.failed += 1;
        else if (summary.isAnonymous)
            metrics.anonymous += 1;
        else
            metrics.identified += 1;
    }

    return metrics;
}
