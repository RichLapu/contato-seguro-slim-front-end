import { normalizeDigits } from '@domain/@shared/formatters';

import type { Person } from './person.type';

/**
 * A pessoa corresponde à busca pelo nome, e-mail ou CPF (com ou sem máscara).
 * Usada na listagem de Pessoas e na seleção de pessoa ao vincular a um relato.
 */
export function matchesPersonSearch(person: Pick<Person.Model, 'name' | 'email' | 'cpf'>, search: string): boolean {
    const term = search.trim().toLowerCase();

    if (!term)
        return true;

    const digits = normalizeDigits(term);

    return person.name.toLowerCase().includes(term)
        || person.email.toLowerCase().includes(term)
        || (digits.length > 0 && normalizeDigits(person.cpf).includes(digits));
}
