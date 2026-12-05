import { describe, expect, it } from 'vitest';

import { formatCpf, formatDate, normalizeDigits } from './formatters';

describe('normalizeDigits', () => {
    it('strips punctuation and spaces leaving only digits', () => {
        expect(normalizeDigits('123.456.789-01')).toBe('12345678901');
        expect(normalizeDigits(' 111 222 333 44 ')).toBe('11122233344');
    });
});

describe('formatCpf', () => {
    it('formats an 11-digit CPF as 000.000.000-00', () => {
        expect(formatCpf('12345678901')).toBe('123.456.789-01');
    });

    it('normalizes masked CPF before formatting', () => {
        expect(formatCpf('123.456.789-01')).toBe('123.456.789-01');
    });

    it('returns original value when digit length is not 11', () => {
        expect(formatCpf('12345')).toBe('12345');
    });
});

describe('formatDate', () => {
    it('formats YYYY-MM-DD to DD/MM/YYYY', () => {
        expect(formatDate('1990-03-15')).toBe('15/03/1990');
    });

    it('returns original value when date is invalid', () => {
        expect(formatDate('invalid-date')).toBe('invalid-date');
    });
});
