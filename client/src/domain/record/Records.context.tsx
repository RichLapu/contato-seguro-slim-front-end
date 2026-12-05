import {
    createContext,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { App } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { UnknownContextError } from '@domain/@shared/unknown-context-error';
import { listInvolvements } from '@domain/involvement/api/list-involvements.service';
import type { Involvement } from '@domain/involvement/involvement.type';

import { listRecords } from './api/list-records.service';
import type { Record as RecordDomain } from './record.type';

type SummaryMap = Record<number, Involvement.RecordSummary>;

type Value = {
    records: RecordDomain.Model[];
    record: RecordDomain.Model | null;
    recordId: RecordDomain.Model['id'] | null;
    setRecordId: Dispatch<SetStateAction<Value['recordId']>>;
    isLoading: boolean;
    isCreateModalVisible: boolean;
    setIsCreateModalVisible: Dispatch<SetStateAction<Value['isCreateModalVisible']>>;
    isEditModalVisible: boolean;
    setIsEditModalVisible: Dispatch<SetStateAction<Value['isEditModalVisible']>>;
    isInvolvementsDrawerVisible: boolean;
    setIsInvolvementsDrawerVisible: Dispatch<SetStateAction<Value['isInvolvementsDrawerVisible']>>;
    involvementSummaryByRecordId: SummaryMap;
    fetchRecords: () => Promise<void>;
    refreshRecordSummary: (id: RecordDomain.Model['id']) => Promise<void>;
};

type Props = { children: (value: Value) => ReactNode };

// eslint-disable-next-line react-refresh/only-export-components
export const RecordsContext = createContext<Value | null>(null);

/** @see https://www.youtube.com/watch?v=I7dwJxGuGYQ */
export function RecordsContextProvider({ children }: Props) {
    const [isLoading, setIsLoading] = useState<Value['isLoading']>(true);
    const [records, setRecords] = useState<Value['records']>([]);
    const [recordId, setRecordId] = useState<RecordDomain.Model['id'] | null>(null);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [isInvolvementsDrawerVisible, setIsInvolvementsDrawerVisible] = useState(false);
    const [involvementSummaryByRecordId, setInvolvementSummaryByRecordId] = useState<SummaryMap>({});

    const app = App.useApp();

    const refreshRecordSummary = useCallback(async (id: RecordDomain.Model['id']) => {
        setInvolvementSummaryByRecordId(prev => ({
            ...prev,
            [id]: {
                isAnonymous: prev[id]?.isAnonymous ?? true,
                count: prev[id]?.count ?? 0,
                isLoading: true,
            },
        }));

        const response = await listInvolvements(id);

        if (hasServiceError(response)) {
            setInvolvementSummaryByRecordId(prev => ({
                ...prev,
                [id]: {
                    isAnonymous: prev[id]?.isAnonymous ?? true,
                    count: prev[id]?.count ?? 0,
                    isLoading: false,
                },
            }));

            return;
        }

        setInvolvementSummaryByRecordId(prev => ({
            ...prev,
            [id]: {
                isAnonymous: response.data.is_anonymous,
                count: response.data.involvements.length,
                isLoading: false,
            },
        }));
    }, []);

    const fetchAllSummaries = useCallback(async (items: RecordDomain.Model[]) => {
        if (items.length === 0) {
            setInvolvementSummaryByRecordId({});

            return;
        }

        setInvolvementSummaryByRecordId(prev => {
            const next: SummaryMap = {};

            for (const item of items) {
                next[item.id] = {
                    isAnonymous: prev[item.id]?.isAnonymous ?? true,
                    count: prev[item.id]?.count ?? 0,
                    isLoading: true,
                };
            }

            return next;
        });

        const results = await Promise.allSettled(
            items.map(async item => ({
                id: item.id,
                response: await listInvolvements(item.id),
            }))
        );

        setInvolvementSummaryByRecordId(prev => {
            const next: SummaryMap = { ...prev };

            for (const result of results) {
                if (result.status !== 'fulfilled')
                    continue;

                const { id, response } = result.value;

                if (hasServiceError(response)) {
                    next[id] = {
                        isAnonymous: prev[id]?.isAnonymous ?? true,
                        count: prev[id]?.count ?? 0,
                        isLoading: false,
                    };
                } else {
                    next[id] = {
                        isAnonymous: response.data.is_anonymous,
                        count: response.data.involvements.length,
                        isLoading: false,
                    };
                }
            }

            return next;
        });
    }, []);

    const fetchRecords = useCallback(async () => {
        setIsLoading(true);

        const response = await listRecords();

        setIsLoading(false);

        if (hasServiceError(response))
            return handleServiceError(app, response);

        setRecords(response.data.records);
        fetchAllSummaries(response.data.records);
    }, [app, fetchAllSummaries]);

    useEffect(() => {
        fetchRecords();
    }, [fetchRecords]);

    const record = useMemo(() => {
        if (!recordId) return null;

        return records.find(r => r.id === recordId) ?? null;
    }, [records, recordId]);

    const value: Value = {
        isLoading,
        records,
        record,
        recordId,
        setRecordId,
        isCreateModalVisible,
        setIsCreateModalVisible,
        isEditModalVisible,
        setIsEditModalVisible,
        isInvolvementsDrawerVisible,
        setIsInvolvementsDrawerVisible,
        involvementSummaryByRecordId,
        fetchRecords,
        refreshRecordSummary,
    };

    return (
        <RecordsContext.Provider value={value}>
            {children(value)}
        </RecordsContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRecordsContext() {
    const context = useContext(RecordsContext);

    if (!context)
        throw new UnknownContextError();

    return context;
}
