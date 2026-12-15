import { describe, expect, it } from 'vitest';

import { matchesPersonSearch } from './person.search';

const ana = { name: 'Ana Silva', email: 'ana@exemplo.com', cpf: '12345678901' };

describe('matchesPersonSearch', () => {
    it.each([
        ['', true],
        ['   ', true],
        ['ana', true],
        ['SILVA', true],
        ['exemplo.com', true],
        ['123456', true],
        ['123.456.789-01', true],
        ['bruno', false],
        ['999', false],
    ])('"%s" → %s', (search, expected) => {
        expect(matchesPersonSearch(ana, search)).toBe(expected);
    });
});
