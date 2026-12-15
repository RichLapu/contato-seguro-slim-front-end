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

import { listRecords } from './api/list-records.service';
import type { Record as RecordDomain } from './record.type';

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
    fetchRecords: () => Promise<void>;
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

    const app = App.useApp();

    const fetchRecords = useCallback(async () => {
        setIsLoading(true);

        const response = await listRecords();

        setIsLoading(false);

        if (hasServiceError(response))
            return handleServiceError(app, response);

        setRecords(response.data.records);
    }, [app]);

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
        fetchRecords,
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
