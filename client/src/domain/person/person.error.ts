import type { MakeMessage } from '@domain/@shared/service.helper';

/** Known backend validation (422) descriptions translated to Portuguese. */
const VALIDATION_MESSAGES: Record<string, string> = {
    'Name is required': 'O nome completo é obrigatório.',
    'CPF is required': 'O CPF é obrigatório.',
    'Invalid CPF format. Must be 11 digits': 'O CPF deve ter exatamente 11 dígitos numéricos.',
    'Email is required': 'O e-mail é obrigatório.',
    'Invalid email format': 'Por favor, digite um e-mail válido.',
    'Birth date is required': 'A data de nascimento é obrigatória.',
    'Invalid birth date format': 'Data de nascimento inválida.',
};

/** Map backend person error codes/messages to user-friendly Portuguese descriptions. */
export const makePersonErrorMessage: MakeMessage = response => {
    if (response.statusCode === 409)
        return 'Este CPF já está cadastrado no sistema.';

    if (response.statusCode === 404)
        return 'Pessoa não encontrada.';

    if (response.statusCode === 422)
        return VALIDATION_MESSAGES[response.error.description] ?? null;

    return null;
};

/**
 * Same as `makePersonErrorMessage`, for create/update only.
 *
 * The backend validates CPF uniqueness ignoring soft-deleted people, but the
 * MySQL UNIQUE index still includes them. Reusing the CPF of a deleted person
 * therefore fails with a 500 carrying a raw SQL message.
 */
export const makePersonSaveErrorMessage: MakeMessage = response => {
    if (response.statusCode === 500)
        return 'Não foi possível salvar a pessoa. Verifique se o CPF não pertence a uma pessoa excluída anteriormente.';

    return makePersonErrorMessage(response);
};
