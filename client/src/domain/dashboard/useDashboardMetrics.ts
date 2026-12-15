import { useEffect, useMemo, useState } from 'react';

import { App } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import { listCompanies } from '@domain/company/api/list-companies.service';
import { useInvolvementSummaries } from '@domain/involvement/InvolvementSummaries.context';
import { listPeople } from '@domain/person/api/list-people.service';
import { listRecords } from '@domain/record/api/list-records.service';
import { computeRecordMetrics, type RecordMetrics } from '@domain/record/record.metrics';
import type { Record as RecordDomain } from '@domain/record/record.type';

type Totals = {
    isLoading: boolean;
    hasFailure: boolean;
    companiesCount: number;
    peopleCount: number;
    records: RecordDomain.Model[];
};

const INITIAL_TOTALS: Totals = {
    isLoading: true,
    hasFailure: false,
    companiesCount: 0,
    peopleCount: 0,
    records: [],
};

export type DashboardMetrics = Omit<Totals, 'records' | 'hasFailure'> & { records: RecordMetrics };

/**
 * Indicadores do dashboard. Empresas, pessoas e relatos são consultados em paralelo;
 * o anonimato vem do store compartilhado de resumos (reaproveitado pela tela de Relatos).
 */
export function useDashboardMetrics(): DashboardMetrics {
    const [totals, setTotals] = useState<Totals>(INITIAL_TOTALS);

    const { notification } = App.useApp();

    useEffect(() => {
        let active = true;

        async function load() {
            const [companiesRes, peopleRes, recordsRes] = await Promise.all([
                listCompanies(),
                listPeople(),
                listRecords(),
            ]);

            if (!active)
                return;

            setTotals({
                isLoading: false,
                hasFailure: hasServiceError(companiesRes) || hasServiceError(peopleRes) || hasServiceError(recordsRes),
                companiesCount: hasServiceError(companiesRes) ? 0 : companiesRes.data.companies.length,
                peopleCount: hasServiceError(peopleRes) ? 0 : peopleRes.data.people.length,
                records: hasServiceError(recordsRes) ? [] : recordsRes.data.records,
            });
        }

        load();

        return () => {
            active = false;
        };
    }, []);

    const recordIds = useMemo(() => totals.records.map(record => record.id), [totals.records]);
    const summaries = useInvolvementSummaries(recordIds);
    const records = useMemo(() => computeRecordMetrics(totals.records, summaries), [totals.records, summaries]);

    const isLoading = totals.isLoading || records.pending > 0;
    const hasFailure = totals.hasFailure || records.failed > 0;

    useEffect(() => {
        if (isLoading || !hasFailure)
            return;

        notification.warning({
            key: 'dashboard-metrics',
            message: 'Indicadores incompletos',
            description: 'Não foi possível carregar todos os dados do painel. Alguns números podem estar desatualizados.',
        });
    }, [isLoading, hasFailure, notification]);

    return {
        isLoading,
        companiesCount: totals.companiesCount,
        peopleCount: totals.peopleCount,
        records,
    };
}
