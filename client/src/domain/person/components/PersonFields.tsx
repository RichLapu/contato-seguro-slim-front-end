import { Fragment } from 'react';

import { DatePicker, Form, Input } from 'antd';

import { normalizeDigits } from '@domain/@shared/formatters';
import dayjs from 'dayjs';

import type { PersonFormValues } from '../person.mapper';

export function PersonFields() {
    return (
        <Fragment>
            <Form.Item<PersonFormValues>
                name="name"
                label="Nome completo"
                rules={[
                    { required: true, message: 'Por favor, digite o nome completo.' },
                    {
                        validator: (_, value: string | undefined) => {
                            if (!value || value.trim().length > 0)
                                return Promise.resolve();

                            return Promise.reject(new Error('O nome não pode ficar em branco.'));
                        },
                    },
                ]}
            >
                <Input placeholder="Nome completo da pessoa" />
            </Form.Item>

            <Form.Item<PersonFormValues>
                name="cpf"
                label="CPF"
                rules={[
                    { required: true, message: 'Por favor, digite o CPF.' },
                    {
                        validator: (_, value: string | undefined) => {
                            if (!value)
                                return Promise.resolve();

                            if (/[^\d.\-\s]/.test(value))
                                return Promise.reject(new Error('O CPF deve conter apenas números.'));

                            if (normalizeDigits(value).length !== 11)
                                return Promise.reject(new Error('O CPF deve ter exatamente 11 dígitos numéricos.'));

                            return Promise.resolve();
                        },
                    },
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
