import type { Person } from '@domain/person/person.type';

export namespace Involvement {
    export type Type = 'whistleblower' | 'witness' | 'victim' | 'denounced';

    export type Model = {
        id: number;
        type: Type;
        record_id: number;
        person_id: number;
        created_at: string;
        updated_at: string | null;
        deleted_at: string | null;
        /** `null` when the person was (soft) deleted after being linked. */
        person: Person.Model | null;
    };

    export type ListData = {
        involvements: Model[];
        is_anonymous: boolean;
    };

    export type CreatePayload = {
        person_id: number;
        type: Type;
    };

    export type RecordSummary = {
        isAnonymous: boolean;
        count: number;
        isLoading: boolean;
    };
}

export const INVOLVEMENT_TYPE_META: Record<
    Involvement.Type,
    { label: string; color: string }
> = {
    whistleblower: { label: 'Relatante', color: 'blue' },
    witness: { label: 'Testemunha', color: 'purple' },
    victim: { label: 'Vítima', color: 'gold' },
    denounced: { label: 'Denunciado', color: 'red' },
};

export const INVOLVEMENT_TYPE_OPTIONS: {
    label: string;
    value: Involvement.Type;
}[] = (Object.entries(INVOLVEMENT_TYPE_META) as [Involvement.Type, { label: string; color: string }][]).map(
    ([value, meta]) => ({ label: meta.label, value })
);
