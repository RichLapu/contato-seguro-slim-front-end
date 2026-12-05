import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import {
    Alert,
    App,
    Button,
    Col,
    Divider,
    Drawer,
    Form,
    Popconfirm,
    Row,
    Select,
    Space,
    type TableColumnsType,
    Tag,
    Typography,
} from 'antd';

import {
    DeleteOutlined,
    EyeInvisibleOutlined,
    PlusOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { formatCpf, normalizeDigits } from '@domain/@shared/formatters';
import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { Table } from '@domain/@shared/Table';
import { listPeople } from '@domain/person/api/list-people.service';
import type { Person } from '@domain/person/person.type';
import { useRecordsContext } from '@domain/record/Records.context';

import { createInvolvement } from '../api/create-involvement.service';
import { deleteInvolvement } from '../api/delete-involvement.service';
import { listInvolvements } from '../api/list-involvements.service';
import { makeInvolvementErrorMessage, makeLinkInvolvementErrorMessage } from '../involvement.error';
import {
    type Involvement,
    INVOLVEMENT_TYPE_META,
    INVOLVEMENT_TYPE_OPTIONS,
} from '../involvement.type';

type LinkValues = {
    person_id: number;
    type: Involvement.Type;
};

export function RecordInvolvementsDrawer() {
    const [involvements, setInvolvements] = useState<Involvement.Model[]>([]);
    const [isAnonymous, setIsAnonymous] = useState(true);
    const [people, setPeople] = useState<Person.Model[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const {
        record,
        setRecordId,
        setIsInvolvementsDrawerVisible,
        refreshRecordSummary,
    } = useRecordsContext();

    if (!record)
        throw new Error('Value of the `record` property is unknown');

    const [form] = Form.useForm<LinkValues>();
    const app = App.useApp();
    const navigate = useNavigate();

    const loadData = useCallback(async () => {
        setIsLoading(true);

        const [involvementsRes, peopleRes] = await Promise.all([
            listInvolvements(record.id),
            listPeople(),
        ]);

        setIsLoading(false);

        if (hasServiceError(involvementsRes)) {
            handleServiceError(app, involvementsRes, makeInvolvementErrorMessage);
        } else {
            setInvolvements(involvementsRes.data.involvements);
            setIsAnonymous(involvementsRes.data.is_anonymous);
        }

        if (hasServiceError(peopleRes)) {
            handleServiceError(app, peopleRes);
        } else {
            setPeople(peopleRes.data.people);
        }
    }, [app, record.id]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const close = () => {
        setIsInvolvementsDrawerVisible(false);
        setRecordId(null);
    };

    const linkedPersonIds = useMemo(
        () => new Set(involvements.map(item => item.person_id)),
        [involvements]
    );

    const personOptions = useMemo(
        () =>
            people.map(person => {
                const alreadyLinked = linkedPersonIds.has(person.id);
                const formattedCpf = formatCpf(person.cpf);

                return {
                    value: person.id,
                    disabled: alreadyLinked,
                    searchText: `${person.name} ${person.cpf} ${formattedCpf} ${person.email}`.toLowerCase(),
                    label: alreadyLinked
                        ? `${person.name} (${formattedCpf}) — já vinculado`
                        : `${person.name} (${formattedCpf})`,
                };
            }),
        [people, linkedPersonIds]
    );

    const handleLink = async (values: LinkValues) => {
        setIsSubmitting(true);

        const response = await createInvolvement(record.id, values);

        setIsSubmitting(false);

        if (hasServiceError(response))
            return handleServiceError(app, response, makeLinkInvolvementErrorMessage);

        app.message.success('Pessoa vinculada ao relato com sucesso!');
        form.resetFields();

        await Promise.all([
            loadData(),
            refreshRecordSummary(record.id),
        ]);
    };

    const handleUnlink = async (involvementId: number) => {
        setDeletingId(involvementId);

        const response = await deleteInvolvement(record.id, involvementId);

        setDeletingId(null);

        if (hasServiceError(response))
            return handleServiceError(app, response, makeInvolvementErrorMessage);

        app.message.success('Vínculo removido com sucesso!');

        await Promise.all([
            loadData(),
            refreshRecordSummary(record.id),
        ]);
    };

    const columns: TableColumnsType<Involvement.Model> = [
        {
            title: 'Pessoa',
            key: 'person',
            render: (_, item) => {
                if (!item.person) {
                    return (
                        <Space direction="vertical" size={0}>
                            <Typography.Text type="secondary" italic>
                                Pessoa excluída (#{item.person_id})
                            </Typography.Text>
                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                O cadastro foi removido, mas o vínculo continua no relato.
                            </Typography.Text>
                        </Space>
                    );
                }

                return (
                    <Space direction="vertical" size={0}>
                        <Typography.Text strong>{item.person.name}</Typography.Text>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {item.person.email}
                        </Typography.Text>
                    </Space>
                );
            },
        },
        {
            title: 'CPF',
            key: 'cpf',
            render: (_, item) => (item.person ? formatCpf(item.person.cpf) : '-'),
        },
        {
            title: 'Envolvimento',
            dataIndex: 'type',
            render: (type: Involvement.Type) => {
                const meta = INVOLVEMENT_TYPE_META[type];

                return <Tag color={meta?.color}>{meta?.label ?? type}</Tag>;
            },
        },
        {
            key: 'actions',
            width: 80,
            render: (_, item) => (
                <Popconfirm
                    title="Desvincular pessoa"
                    description="Tem certeza que deseja remover este vínculo do relato?"
                    placement="left"
                    cancelText="Não"
                    okText="Sim"
                    okType="danger"
                    okButtonProps={{ loading: deletingId === item.id }}
                    onConfirm={() => handleUnlink(item.id)}
                >
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        title="Desvincular"
                    />
                </Popconfirm>
            ),
        },
    ];

    return (
        <Drawer
            open
            width={720}
            title={`Envolvidos — #${record.id} ${record.title}`}
            onClose={close}
        >
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                {record.company && (
                    <Typography.Text type="secondary">
                        Empresa: <Typography.Text strong>{record.company.name}</Typography.Text>
                    </Typography.Text>
                )}

                {isAnonymous ? (
                    <Alert
                        type="warning"
                        showIcon
                        icon={<EyeInvisibleOutlined />}
                        message="Relato anônimo"
                        description="Este relato não possui nenhum envolvido com o papel de Relatante."
                    />
                ) : (
                    <Alert
                        type="success"
                        showIcon
                        icon={<UserOutlined />}
                        message="Relato identificado"
                        description="Este relato possui pelo menos uma pessoa vinculada como Relatante."
                    />
                )}

                <Divider orientation="left" style={{ margin: '8px 0' }}>
                    Vincular pessoa
                </Divider>

                {!isLoading && people.length === 0 ? (
                    <Alert
                        type="info"
                        showIcon
                        message="Nenhuma pessoa cadastrada"
                        description="Cadastre uma pessoa antes de vinculá-la a um relato."
                        action={
                            <Button
                                size="small"
                                type="primary"
                                onClick={() => {
                                    close();
                                    navigate('/people');
                                }}
                            >
                                Ir para Pessoas
                            </Button>
                        }
                    />
                ) : (
                    <Form
                        form={form}
                        layout="vertical"
                        onFinish={handleLink}
                        autoComplete="off"
                    >
                        <Row gutter={12} align="bottom">
                            <Col xs={24} sm={12}>
                                <Form.Item<LinkValues>
                                    name="person_id"
                                    label="Pessoa"
                                    rules={[{ required: true, message: 'Selecione uma pessoa.' }]}
                                >
                                    <Select
                                        showSearch
                                        placeholder="Buscar por nome, CPF ou e-mail"
                                        options={personOptions}
                                        loading={isLoading}
                                        filterOption={(input, option) => {
                                            const term = input.trim().toLowerCase();
                                            const digits = normalizeDigits(term);
                                            const text = String(option?.searchText ?? '');

                                            return text.includes(term) || (digits.length > 0 && text.includes(digits));
                                        }}
                                    />
                                </Form.Item>
                            </Col>

                            <Col xs={24} sm={7}>
                                <Form.Item<LinkValues>
                                    name="type"
                                    label="Tipo de envolvimento"
                                    rules={[{ required: true, message: 'Selecione o tipo.' }]}
                                >
                                    <Select
                                        placeholder="Selecione o tipo"
                                        options={INVOLVEMENT_TYPE_OPTIONS}
                                    />
                                </Form.Item>
                            </Col>

                            <Col xs={24} sm={5}>
                                <Form.Item>
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        icon={<PlusOutlined />}
                                        loading={isSubmitting}
                                        block
                                    >
                                        Vincular
                                    </Button>
                                </Form.Item>
                            </Col>
                        </Row>
                    </Form>
                )}

                <Divider orientation="left" style={{ margin: '8px 0' }}>
                    Pessoas vinculadas ({involvements.length})
                </Divider>

                <Table
                    columns={columns}
                    dataSource={involvements}
                    loading={isLoading}
                />
            </Space>
        </Drawer>
    );
}
