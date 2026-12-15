import { useCallback, useEffect, useMemo, useState } from 'react';

import { App } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { listPeople } from '@domain/person/api/list-people.service';
import type { Person } from '@domain/person/person.type';
import type { Record as RecordDomain } from '@domain/record/record.type';

import { createInvolvement } from './api/create-involvement.service';
import { deleteInvolvement } from './api/delete-involvement.service';
import { listInvolvements } from './api/list-involvements.service';
import { makeInvolvementErrorMessage, makeLinkInvolvementErrorMessage } from './involvement.error';
import { buildPersonOptions } from './involvement.rules';
import type { Involvement } from './involvement.type';
import { useInvolvementSummaryStore } from './InvolvementSummaries.context';

/**
 * Envolvidos de um relato: carrega a lista e as pessoas, vincula e desvincula.
 * Cada lista consultada também atualiza o resumo compartilhado (listagem de relatos e dashboard),
 * sem consultas extras.
 */
export function useRecordInvolvements(recordId: RecordDomain.Model['id']) {
    const [involvements, setInvolvements] = useState<Involvement.Model[]>([]);
    /** `null` enquanto não se sabe (antes da primeira consulta ou se ela falhar). */
    const [isAnonymous, setIsAnonymous] = useState<boolean | null>(null);
    const [people, setPeople] = useState<Person.Model[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState<Involvement.Model['id'] | null>(null);

    const app = App.useApp();
    const summaries = useInvolvementSummaryStore();

    const applyList = useCallback((data: Involvement.ListData) => {
        setInvolvements(data.involvements);
        setIsAnonymous(data.is_anonymous);
        summaries.set(recordId, data);
    }, [recordId, summaries]);

    useEffect(() => {
        let active = true;

        async function load() {
            setIsLoading(true);

            const [involvementsRes, peopleRes] = await Promise.all([
                listInvolvements(recordId),
                listPeople(),
            ]);

            if (!active)
                return;

            setIsLoading(false);

            if (hasServiceError(involvementsRes))
                handleServiceError(app, involvementsRes, makeInvolvementErrorMessage);
            else
                applyList(involvementsRes.data);

            if (hasServiceError(peopleRes))
                handleServiceError(app, peopleRes);
            else
                setPeople(peopleRes.data.people);
        }

        load();

        return () => {
            active = false;
        };
    }, [app, recordId, applyList]);

    /**
     * Após vincular ou desvincular, só os envolvidos são consultados de novo (as pessoas não mudam):
     * a resposta da criação não traz a pessoa populada nem o anonimato recalculado pelo back-end.
     */
    const reloadInvolvements = async () => {
        const response = await listInvolvements(recordId);

        if (hasServiceError(response))
            return handleServiceError(app, response, makeInvolvementErrorMessage);

        applyList(response.data);
    };

    /** @returns `true` se a pessoa foi vinculada */
    const link = async (payload: Involvement.CreatePayload): Promise<boolean> => {
        setIsSubmitting(true);

        const response = await createInvolvement(recordId, payload);

        if (hasServiceError(response)) {
            setIsSubmitting(false);
            handleServiceError(app, response, makeLinkInvolvementErrorMessage);

            return false;
        }

        await reloadInvolvements();
        setIsSubmitting(false);
        app.message.success('Pessoa vinculada ao relato com sucesso!');

        return true;
    };

    const unlink = async (involvementId: Involvement.Model['id']) => {
        setDeletingId(involvementId);

        const response = await deleteInvolvement(recordId, involvementId);

        if (hasServiceError(response)) {
            setDeletingId(null);

            return handleServiceError(app, response, makeInvolvementErrorMessage);
        }

        await reloadInvolvements();
        setDeletingId(null);
        app.message.success('Vínculo removido com sucesso!');
    };

    const personOptions = useMemo(() => buildPersonOptions(people, involvements), [people, involvements]);

    return {
        involvements,
        isAnonymous,
        people,
        personOptions,
        isLoading,
        isSubmitting,
        deletingId,
        link,
        unlink,
    };
}
