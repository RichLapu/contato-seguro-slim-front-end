import { normalizeDigits } from '@domain/@shared/formatters';
import type { Dayjs } from 'dayjs';

import type { Person } from './person.type';

export type PersonFormValues = {
    name: string;
    cpf: string;
    email: string;
    birth_date: Dayjs;
};

/** Normalize and serialize Person form values to the API request payload. */
export function toPersonPayload(values: PersonFormValues): Person.Payload {
    return {
        name: values.name.trim(),
        cpf: normalizeDigits(values.cpf),
        email: values.email.trim(),
        birth_date: values.birth_date.format('YYYY-MM-DD'),
    };
}
