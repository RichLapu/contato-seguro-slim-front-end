import { normalizeDigits } from '@domain/@shared/formatters';

/** Mesma regra da API: o CPF tem exatamente 11 dígitos. */
export const CPF_LENGTH = 11;

/**
 * Valida o CPF digitado no formulário. Aceita a máscara (000.000.000-00), removida no envio.
 *
 * @returns a mensagem de erro, ou `null` se válido (o campo vazio é tratado pela regra de obrigatório)
 */
export function validateCpfInput(value: string | undefined): string | null {
    if (!value)
        return null;

    if (/[^\d.\-\s]/.test(value))
        return 'O CPF deve conter apenas números.';

    if (normalizeDigits(value).length !== CPF_LENGTH)
        return 'O CPF deve ter exatamente 11 dígitos numéricos.';

    return null;
}

/**
 * Valida o nome completo: não pode conter só espaços (a API rejeitaria após o `trim` do envio).
 *
 * @returns a mensagem de erro, ou `null` se válido (o campo vazio é tratado pela regra de obrigatório)
 */
export function validateNameInput(value: string | undefined): string | null {
    if (!value || value.trim().length > 0)
        return null;

    return 'O nome não pode ficar em branco.';
}
