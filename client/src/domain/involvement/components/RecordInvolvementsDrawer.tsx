import { useNavigate } from 'react-router';

import {
    Alert,
    Button,
    Col,
    Divider,
    Drawer,
    Form,
    Popconfirm,
    Row,
    Select,
    Space,
    Spin,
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
import { formatCpf } from '@domain/@shared/formatters';
import { Table } from '@domain/@shared/Table';
import { matchesPersonSearch } from '@domain/person/person.search';
import { useRecordsContext } from '@domain/record/Records.context';

import type { PersonOption } from '../involvement.rules';
import {
    type Involvement,
    INVOLVEMENT_TYPE_META,
    INVOLVEMENT_TYPE_OPTIONS,
} from '../involvement.type';
import { useRecordInvolvements } from '../useRecordInvolvements';

type LinkValues = {
    person_id: number;
    type: Involvement.Type;
};

export function RecordInvolvementsDrawer() {
    const {
        record,
        setRecordId,
        setIsInvolvementsDrawerVisible,
    } = useRecordsContext();

    if (!record)
        throw new Error('Value of the `record` property is unknown');

    const {
        involvements,
        isAnonymous,
        people,
        personOptions,
        isLoading,
        isSubmitting,
        deletingId,
        link,
        unlink,
    } = useRecordInvolvements(record.id);

    const [form] = Form.useForm<LinkValues>();
    const navigate = useNavigate();

    const close = () => {
        setIsInvolvementsDrawerVisible(false);
        setRecordId(null);
    };

    const handleLink = async (values: LinkValues) => {
        if (await link(values))
            form.resetFields();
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
                    onConfirm={() => unlink(item.id)}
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

                {isAnonymous === null && (
                    <Spin spinning={isLoading}>
                        <Alert
                            type="info"
                            showIcon
                            message="Identificação do relato"
                            description={isLoading
                                ? 'Consultando os envolvidos...'
                                : 'Não foi possível verificar se o relato é anônimo.'}
                        />
                    </Spin>
                )}

                {isAnonymous === true && (
                    <Alert
                        type="warning"
                        showIcon
                        icon={<EyeInvisibleOutlined />}
                        message="Relato anônimo"
                        description="Este relato não possui nenhum envolvido com o papel de Relatante."
                    />
                )}

                {isAnonymous === false && (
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
                                        filterOption={(input, option?: PersonOption) =>
                                            option !== undefined && matchesPersonSearch(option.person, input)
                                        }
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
