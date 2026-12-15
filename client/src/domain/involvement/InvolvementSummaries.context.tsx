import {
    createContext,
    type ReactNode,
    useContext,
    useEffect,
    useState,
    useSyncExternalStore,
} from 'react';

import { UnknownContextError } from '@domain/@shared/unknown-context-error';
import type { Record as RecordDomain } from '@domain/record/record.type';

import {
    createInvolvementSummaryStore,
    type InvolvementSummaryStore,
    type SummaryMap,
} from './involvement-summary.store';

type Props = { children: ReactNode };

// eslint-disable-next-line react-refresh/only-export-components
export const InvolvementSummariesContext = createContext<InvolvementSummaryStore | null>(null);

/** Disponibiliza para todas as telas o mesmo store de resumos de envolvidos. */
export function InvolvementSummariesProvider({ children }: Props) {
    const [store] = useState(createInvolvementSummaryStore);

    return (
        <InvolvementSummariesContext.Provider value={store}>
            {children}
        </InvolvementSummariesContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInvolvementSummaryStore(): InvolvementSummaryStore {
    const store = useContext(InvolvementSummariesContext);

    if (!store)
        throw new UnknownContextError();

    return store;
}

/** Resumos de envolvidos dos relatos informados, carregando os que ainda não são conhecidos. */
// eslint-disable-next-line react-refresh/only-export-components
export function useInvolvementSummaries(recordIds: readonly RecordDomain.Model['id'][]): SummaryMap {
    const store = useInvolvementSummaryStore();
    const summaries = useSyncExternalStore(store.subscribe, store.getSnapshot);

    // chave estável: o efeito só roda quando o conjunto de relatos muda, não a cada nova referência de array
    const key = recordIds.join(',');

    useEffect(() => {
        if (key)
            store.ensure(key.split(',').map(Number));
    }, [store, key]);

    return summaries;
}
