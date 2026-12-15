import type { Record as RecordDomain } from './record.type';

type StatusMeta = {
    label: string;
    /** Cor do `Tag` (preset do Ant Design). */
    tagColor: string;
    /** Cor equivalente em gráficos. */
    chartColor: string;
};

/** Fonte única dos rótulos e cores de status, usada no formulário, na listagem e no dashboard. */
export const RECORD_STATUS_META: Record<RecordDomain.Status, StatusMeta> = {
    awaiting_investigation: { label: 'Aguardando investigação', tagColor: 'default', chartColor: '#8c8c8c' },
    investigation_in_progress: { label: 'Investigação em andamento', tagColor: 'processing', chartColor: '#1677ff' },
    resolved: { label: 'Resolvido', tagColor: 'success', chartColor: '#52c41a' },
    archived: { label: 'Arquivado', tagColor: 'warning', chartColor: '#faad14' },
};

export const RECORD_STATUSES = Object.keys(RECORD_STATUS_META) as RecordDomain.Status[];

export const RECORD_STATUS_OPTIONS: { label: string; value: RecordDomain.Status }[] = RECORD_STATUSES.map(
    status => ({ label: RECORD_STATUS_META[status].label, value: status })
);
