import dayjs from 'dayjs';

/** Remove all non-digit characters from a string (e.g. CPF/CNPJ masks). */
export function normalizeDigits(value: string): string {
    return value.replace(/\D/g, '');
}

/** Format an 11-digit CPF string as 000.000.000-00. */
export function formatCpf(cpf: string): string {
    const digits = normalizeDigits(cpf);

    if (digits.length !== 11)
        return cpf;

    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/** Format an ISO/YYYY-MM-DD date string to DD/MM/YYYY. */
export function formatDate(date: string): string {
    const parsed = dayjs(date);

    if (!parsed.isValid())
        return date;

    return parsed.format('DD/MM/YYYY');
}
