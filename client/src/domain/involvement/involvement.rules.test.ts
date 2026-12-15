import type { Person } from '@domain/person/person.type';
import { describe, expect, it } from 'vitest';

import { buildPersonOptions, NEW_RECORD_SUMMARY, summarizeInvolvements } from './involvement.rules';
import type { Involvement } from './involvement.type';

const person = (id: number, name: string, cpf: string): Person.Model => ({
    id,
    name,
    cpf,
    email: `${name.toLowerCase()}@exemplo.com`,
    birth_date: '1990-01-01',
    created_at: '2026-01-01',
    updated_at: null,
    deleted_at: null,
});

const involvement = (personId: number, type: Involvement.Type): Involvement.Model => ({
    id: personId * 10,
    type,
    record_id: 1,
    person_id: personId,
    created_at: '2026-01-01',
    updated_at: null,
    deleted_at: null,
    person: null,
});

describe('summarizeInvolvements', () => {
    it('uses the anonymity computed by the API and counts the involvements', () => {
        const summary = summarizeInvolvements({
            involvements: [involvement(1, 'witness'), involvement(2, 'whistleblower')],
            is_anonymous: false,
        });

        expect(summary).toEqual({ status: 'loaded', isAnonymous: false, count: 2 });
    });

    it('treats a new record as anonymous with no involvements', () => {
        expect(NEW_RECORD_SUMMARY).toEqual({ status: 'loaded', isAnonymous: true, count: 0 });
    });
});

describe('buildPersonOptions', () => {
    const people = [person(1, 'Ana', '12345678901'), person(2, 'Bruno', '98765432100')];

    it('disables people already linked to the record (a person appears only once per record)', () => {
        const options = buildPersonOptions(people, [involvement(1, 'victim')]);

        expect(options.map(o => [o.value, o.disabled])).toEqual([[1, true], [2, false]]);
        expect(options[0].label).toBe('Ana (123.456.789-01) — já vinculado');
        expect(options[1].label).toBe('Bruno (987.654.321-00)');
    });

    it('keeps the person in the option for searching', () => {
        expect(buildPersonOptions(people, [])[1].person).toBe(people[1]);
    });
});
