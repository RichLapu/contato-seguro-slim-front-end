import { describe, expect, it } from 'vitest';

import { validateCpfInput, validateNameInput } from './person.validation';

describe('validateCpfInput', () => {
    it.each([undefined, '', '12345678901', '123.456.789-01', '123 456 789 01'])('accepts %s', value => {
        expect(validateCpfInput(value)).toBeNull();
    });

    it('rejects letters', () => {
        expect(validateCpfInput('1234567890a')).toBe('O CPF deve conter apenas números.');
    });

    it.each(['1234567890', '123456789012'])('rejects %s (not 11 digits)', value => {
        expect(validateCpfInput(value)).toBe('O CPF deve ter exatamente 11 dígitos numéricos.');
    });
});

describe('validateNameInput', () => {
    it.each([undefined, '', 'Ana'])('accepts %s', value => {
        expect(validateNameInput(value)).toBeNull();
    });

    it('rejects a name with only spaces', () => {
        expect(validateNameInput('   ')).toBe('O nome não pode ficar em branco.');
    });
});
