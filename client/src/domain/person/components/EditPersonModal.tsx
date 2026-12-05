import { useState } from 'react';

import { App, Divider, Form, Modal } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import dayjs from 'dayjs';

import { updatePerson } from '../api/update-person.service';
import { usePeopleContext } from '../People.context';
import { makePersonSaveErrorMessage } from '../person.error';
import { type PersonFormValues, toPersonPayload } from '../person.mapper';
import { PersonFields } from './PersonFields';

export function EditPersonModal() {
    const [isSending, setIsSending] = useState(false);

    const {
        person,
        setIsEditModalVisible,
        setPersonId,
        fetchPeople,
    } = usePeopleContext();

    if (!person)
        throw new Error('Value of the `person` property is unknown');

    const app = App.useApp();

    const [form] = Form.useForm<PersonFormValues>();

    const close = () => {
        setIsEditModalVisible(false);
        setPersonId(null);
    };

    const onFinish = async (values: PersonFormValues) => {
        setIsSending(true);

        const response = await updatePerson(person.id, toPersonPayload(values));

        setIsSending(false);

        if (hasServiceError(response))
            return handleServiceError(app, response, makePersonSaveErrorMessage);

        app.message.success('Pessoa atualizada com sucesso!');
        close();
        fetchPeople();
    };

    return (
        <Modal
            open
            title="Editar pessoa"
            confirmLoading={isSending}
            onOk={form.submit}
            okText="Confirmar"
            onCancel={close}
            cancelText="Cancelar"
        >
            <Divider />

            <Form
                form={form}
                onFinish={onFinish}
                name="editPerson"
                layout="vertical"
                autoComplete="off"
                initialValues={{
                    name: person.name,
                    cpf: person.cpf,
                    email: person.email,
                    birth_date: dayjs(person.birth_date),
                }}
            >
                <PersonFields />
            </Form>
        </Modal>
    );
}
