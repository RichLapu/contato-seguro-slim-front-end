import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { toPersonPayload } from './person.mapper';

describe('toPersonPayload', () => {
    it('trims name/email, strips CPF punctuation, and formats birth_date as YYYY-MM-DD', () => {
        const payload = toPersonPayload({
            name: '  Maria Oliveira  ',
            cpf: '123.456.789-01',
            email: '  maria@example.com  ',
            birth_date: dayjs('1992-08-25'),
        });

        expect(payload).toEqual({
            name: 'Maria Oliveira',
            cpf: '12345678901',
            email: 'maria@example.com',
            birth_date: '1992-08-25',
        });
    });
});
