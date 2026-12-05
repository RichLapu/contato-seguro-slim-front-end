import { useState } from 'react';

import { App, Divider, Form, Modal } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';

import { createPerson } from '../api/create-person.service';
import { usePeopleContext } from '../People.context';
import { makePersonSaveErrorMessage } from '../person.error';
import { type PersonFormValues, toPersonPayload } from '../person.mapper';
import { PersonFields } from './PersonFields';

export function CreatePersonModal() {
    const [isSending, setIsSending] = useState(false);

    const { setIsCreateModalVisible, fetchPeople } = usePeopleContext();

    const [form] = Form.useForm<PersonFormValues>();

    const app = App.useApp();

    const close = () => setIsCreateModalVisible(false);

    const onFinish = async (values: PersonFormValues) => {
        setIsSending(true);

        const response = await createPerson(toPersonPayload(values));

        setIsSending(false);

        if (hasServiceError(response))
            return handleServiceError(app, response, makePersonSaveErrorMessage);

        app.message.success('Pessoa cadastrada com sucesso!');
        close();
        fetchPeople();
    };

    return (
        <Modal
            open
            title="Cadastrar pessoa"
            confirmLoading={isSending}
            onOk={form.submit}
            okText="Cadastrar"
            onCancel={close}
            cancelText="Cancelar"
        >
            <Divider />

            <Form
                form={form}
                onFinish={onFinish}
                name="createPerson"
                layout="vertical"
                autoComplete="off"
            >
                <PersonFields />
            </Form>
        </Modal>
    );
}
