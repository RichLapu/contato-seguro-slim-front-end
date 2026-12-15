import { Fragment } from 'react';

import { DatePicker, Form, Input } from 'antd';

import dayjs from 'dayjs';

import type { PersonFormValues } from '../person.mapper';
import { validateCpfInput, validateNameInput } from '../person.validation';

/** Adapta uma validação do domínio (mensagem ou `null`) para a regra do formulário. */
const toRule = (validate: (value: string | undefined) => string | null) => ({
    validator: (_: unknown, value: string | undefined) => {
        const error = validate(value);

        return error ? Promise.reject(new Error(error)) : Promise.resolve();
    },
});

export function PersonFields() {
    return (
        <Fragment>
            <Form.Item<PersonFormValues>
                name="name"
                label="Nome completo"
                rules={[
                    { required: true, message: 'Por favor, digite o nome completo.' },
                    toRule(validateNameInput),
                ]}
            >
                <Input placeholder="Nome completo da pessoa" />
            </Form.Item>

            <Form.Item<PersonFormValues>
                name="cpf"
                label="CPF"
                rules={[
                    { required: true, message: 'Por favor, digite o CPF.' },
                    toRule(validateCpfInput),
                ]}
            >
                <Input placeholder="11 dígitos numéricos (ex: 12345678901)" maxLength={14} />
            </Form.Item>

            <Form.Item<PersonFormValues>
                name="email"
                label="E-mail"
                rules={[
                    { required: true, message: 'Por favor, digite o e-mail.' },
                    { type: 'email', message: 'Por favor, digite um e-mail válido.' },
                ]}
            >
                <Input placeholder="nome@exemplo.com" />
            </Form.Item>

            <Form.Item<PersonFormValues>
                name="birth_date"
                label="Data de nascimento"
                rules={[{ required: true, message: 'Por favor, selecione a data de nascimento.' }]}
            >
                <DatePicker
                    format="DD/MM/YYYY"
                    placeholder="Selecione a data de nascimento"
                    style={{ width: '100%' }}
                    disabledDate={current => Boolean(current && current.isAfter(dayjs().endOf('day')))}
                />
            </Form.Item>
        </Fragment>
    );
}
