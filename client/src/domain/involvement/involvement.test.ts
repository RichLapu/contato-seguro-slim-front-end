import { describe, expect, it } from 'vitest';

import { makeInvolvementErrorMessage, makeLinkInvolvementErrorMessage } from './involvement.error';
import { INVOLVEMENT_TYPE_META, INVOLVEMENT_TYPE_OPTIONS } from './involvement.type';

describe('involvement metadata', () => {
    it('exposes all four PRD involvement types in options', () => {
        expect(INVOLVEMENT_TYPE_OPTIONS.map(o => o.value)).toEqual([
            'whistleblower',
            'witness',
            'victim',
            'denounced',
        ]);
        expect(INVOLVEMENT_TYPE_META.whistleblower.label).toBe('Relatante');
    });
});

describe('makeInvolvementErrorMessage', () => {
    it('returns Portuguese conflict message for 409', () => {
        const msg = makeInvolvementErrorMessage({
            statusCode: 409,
            error: { type: 'CONFLICT', description: 'Person already involved in this record' },
        });

        expect(msg).toBe('Esta pessoa já está vinculada a este relato.');
    });

    it('returns Portuguese not-found message for 404', () => {
        const msg = makeInvolvementErrorMessage({
            statusCode: 404,
            error: { type: 'NOT_FOUND', description: 'Record not found' },
        });

        expect(msg).toBe('Relato ou pessoa não encontrada.');
    });

    it('returns null for other errors', () => {
        const msg = makeInvolvementErrorMessage({
            statusCode: 422,
            error: { type: 'UNPROCESSABLE_ENTITY', description: 'Type is required' },
        });

        expect(msg).toBeNull();
    });
});

describe('makeLinkInvolvementErrorMessage', () => {
    it('explains the re-link after unlink case on 500', () => {
        const msg = makeLinkInvolvementErrorMessage({
            statusCode: 500,
            error: { type: 'SERVER_ERROR', description: 'SQLSTATE[23000]: Integrity constraint violation' },
        });

        expect(msg).toContain('removida deste relato anteriormente');
    });

    it('falls back to the generic mapper for other codes', () => {
        const msg = makeLinkInvolvementErrorMessage({
            statusCode: 409,
            error: { type: 'CONFLICT', description: 'Person already involved in this record' },
        });

        expect(msg).toBe('Esta pessoa já está vinculada a este relato.');
    });
});
