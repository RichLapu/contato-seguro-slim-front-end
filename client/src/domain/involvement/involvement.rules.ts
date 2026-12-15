import { formatCpf } from '@domain/@shared/formatters';
import type { Person } from '@domain/person/person.type';

import type { Involvement } from './involvement.type';

/**
 * Resumo do relato a partir da lista de envolvidos.
 * O anonimato vem do back-end, que aplica a regra do PRD: sem envolvido Relatante, o relato é anônimo.
 */
export function summarizeInvolvements(data: Involvement.ListData): Involvement.Summary {
    return {
        status: 'loaded',
        isAnonymous: data.is_anonymous,
        count: data.involvements.length,
    };
}

/** Relato recém-criado ainda não tem envolvidos, logo não tem Relatante: é anônimo (regra do PRD). */
export const NEW_RECORD_SUMMARY: Involvement.Summary = {
    status: 'loaded',
    isAnonymous: true,
    count: 0,
};

export type PersonOption = {
    value: Person.Model['id'];
    label: string;
    disabled: boolean;
    person: Person.Model;
};

/**
 * Opções de pessoa para o vínculo. Uma pessoa só pode aparecer uma vez por relato (regra do PRD),
 * então as já vinculadas ficam desabilitadas em vez de gerar um erro 409 da API.
 */
export function buildPersonOptions(people: Person.Model[], involvements: Involvement.Model[]): PersonOption[] {
    const linkedIds = new Set(involvements.map(item => item.person_id));

    return people.map(person => {
        const disabled = linkedIds.has(person.id);
        const label = `${person.name} (${formatCpf(person.cpf)})`;

        return {
            value: person.id,
            label: disabled ? `${label} — já vinculado` : label,
            disabled,
            person,
        };
    });
}
