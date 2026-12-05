import { describe, expect, it } from 'vitest';

import { makePersonErrorMessage, makePersonSaveErrorMessage } from './person.error';

describe('makePersonErrorMessage', () => {
    it('returns Portuguese conflict message for 409', () => {
        const msg = makePersonErrorMessage({
            statusCode: 409,
            error: { type: 'CONFLICT', description: 'CPF already registered' },
        });

        expect(msg).toBe('Este CPF já está cadastrado no sistema.');
    });

    it('returns Portuguese not-found message for 404', () => {
        const msg = makePersonErrorMessage({
            statusCode: 404,
            error: { type: 'NOT_FOUND', description: 'Person not found' },
        });

        expect(msg).toBe('Pessoa não encontrada.');
    });

    it('translates known 422 validation messages', () => {
        const msg = makePersonErrorMessage({
            statusCode: 422,
            error: { type: 'UNPROCESSABLE_ENTITY', description: 'Invalid email format' },
        });

        expect(msg).toBe('Por favor, digite um e-mail válido.');
    });

    it('returns null for unknown 422 messages so default fallback applies', () => {
        const msg = makePersonErrorMessage({
            statusCode: 422,
            error: { type: 'UNPROCESSABLE_ENTITY', description: 'Some new rule' },
        });

        expect(msg).toBeNull();
    });

    it('returns null for 500 on generic person operations', () => {
        const msg = makePersonErrorMessage({
            statusCode: 500,
            error: { type: 'SERVER_ERROR', description: 'SQLSTATE[23000]' },
        });

        expect(msg).toBeNull();
    });
});

describe('makePersonSaveErrorMessage', () => {
    it('explains the soft-deleted CPF case on 500', () => {
        const msg = makePersonSaveErrorMessage({
            statusCode: 500,
            error: { type: 'SERVER_ERROR', description: 'SQLSTATE[23000]: Integrity constraint violation' },
        });

        expect(msg).toContain('pessoa excluída anteriormente');
    });

    it('falls back to the generic mapper for other codes', () => {
        const msg = makePersonSaveErrorMessage({
            statusCode: 409,
            error: { type: 'CONFLICT', description: 'CPF already registered' },
        });

        expect(msg).toBe('Este CPF já está cadastrado no sistema.');
    });
});
