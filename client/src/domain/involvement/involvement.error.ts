import type { MakeMessage } from '@domain/@shared/service.helper';

/** Map backend involvement error codes to user-friendly Portuguese descriptions. */
export const makeInvolvementErrorMessage: MakeMessage = response => {
    if (response.statusCode === 409)
        return 'Esta pessoa já está vinculada a este relato.';

    if (response.statusCode === 404)
        return 'Relato ou pessoa não encontrada.';

    return null;
};

/**
 * Same as `makeInvolvementErrorMessage`, for linking only.
 *
 * The backend checks duplicates ignoring soft-deleted involvements, but the
 * MySQL UNIQUE index (record_id, person_id) still includes them. Re-linking a
 * person previously unlinked from the same record therefore fails with a 500.
 */
export const makeLinkInvolvementErrorMessage: MakeMessage = response => {
    if (response.statusCode === 500)
        return 'Não foi possível vincular. Esta pessoa já foi vinculada e removida deste relato anteriormente, e o sistema não permite um novo vínculo.';

    return makeInvolvementErrorMessage(response);
};
