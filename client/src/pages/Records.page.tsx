import { Fragment, useMemo, useState } from 'react';

import {
    Button,
    Input,
    Row,
    Select,
    Space,
    Spin,
    type TableColumnsType,
    Tag,
    Tooltip,
    Typography,
} from 'antd';

import { EyeInvisibleOutlined, QuestionCircleOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { CompaniesContextProvider } from '@domain/company/Companies.context';
import { RecordInvolvementsDrawer } from '@domain/involvement/components/RecordInvolvementsDrawer';
import type { Involvement } from '@domain/involvement/involvement.type';
import { useInvolvementSummaries } from '@domain/involvement/InvolvementSummaries.context';
import { CreateRecordModal } from '@domain/record/components/CreateRecordModal';
import { EditRecordModal } from '@domain/record/components/EditRecordModal';
import { RecordsActionsCell } from '@domain/record/components/RecordsActionsCell';
import {
    ANONYMITY_FILTER_OPTIONS,
    filterRecords,
    INITIAL_RECORD_FILTERS,
    type RecordFilters,
} from '@domain/record/record.filters';
import { RECORD_STATUS_META, RECORD_STATUS_OPTIONS } from '@domain/record/record.status';
import type { Record as RecordDomain } from '@domain/record/record.type';
import { RecordsContextProvider } from '@domain/record/Records.context';

const STATUS_FILTER_OPTIONS = [
    { label: 'Todos os status', value: 'all' },
    ...RECORD_STATUS_OPTIONS,
];

function AnonymityTag({ summary }: { summary: Involvement.Summary | undefined }) {
    if (!summary || summary.status === 'loading')
        return <Spin size="small" />;

    if (summary.status === 'error')
        return (
            <Tooltip title="Não foi possível consultar os envolvidos deste relato.">
                <Tag icon={<QuestionCircleOutlined />}>Indisponível</Tag>
            </Tooltip>
        );

    return summary.isAnonymous ? (
        <Tag icon={<EyeInvisibleOutlined />} color="orange">
            Anônimo
        </Tag>
    ) : (
        <Tag icon={<UserOutlined />} color="green">
            Identificado
        </Tag>
    );
}

function RecordsContent({
    isLoading,
    records,
    setRecordId,
    setIsCreateModalVisible,
    setIsInvolvementsDrawerVisible,
}: {
    isLoading: boolean;
    records: RecordDomain.Model[];
    setRecordId: (id: number) => void;
    setIsCreateModalVisible: (visible: boolean) => void;
    setIsInvolvementsDrawerVisible: (visible: boolean) => void;
}) {
    const [filters, setFilters] = useState<RecordFilters>(INITIAL_RECORD_FILTERS);

    const recordIds = useMemo(() => records.map(item => item.id), [records]);
    const summaries = useInvolvementSummaries(recordIds);

    const filteredRecords = useMemo(
        () => filterRecords(records, filters, summaries),
        [records, filters, summaries]
    );

    const changeFilter = <K extends keyof RecordFilters>(key: K) => (value: RecordFilters[K]) =>
        setFilters(current => ({ ...current, [key]: value }));

    const openInvolvements = (id: number) => {
        setRecordId(id);
        setIsInvolvementsDrawerVisible(true);
    };

    const columns: TableColumnsType<RecordDomain.Model> = [
        {
            title: 'ID',
            dataIndex: 'id',
            render: value => `#${value}`,
        },
        {
            title: 'Título',
            dataIndex: 'title',
        },
        {
            title: 'Empresa',
            key: 'company',
            render: (_, item) => item.company?.name ?? `#${item.company_id}`,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            render: (value: RecordDomain.Status) => {
                const meta = RECORD_STATUS_META[value];

                return <Tag color={meta?.tagColor}>{meta?.label ?? value}</Tag>;
            },
        },
        {
            title: 'Identificação',
            key: 'anonymity',
            render: (_, item) => <AnonymityTag summary={summaries.get(item.id)} />,
        },
        {
            title: 'Envolvidos',
            key: 'involvements',
            render: (_, item) => {
                const summary = summaries.get(item.id);

                if (!summary || summary.status === 'loading')
                    return <Spin size="small" />;

                const label = summary.status === 'loaded'
                    ? `${summary.count} ${summary.count === 1 ? 'envolvido' : 'envolvidos'}`
                    : 'Ver envolvidos';

                return (
                    <Button
                        size="small"
                        type="link"
                        icon={<TeamOutlined />}
                        onClick={() => openInvolvements(item.id)}
                    >
                        {label}
                    </Button>
                );
            },
        },
        {
            render: (_, record) => <RecordsActionsCell record={record} />,
        },
    ];

    return (
        <main>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Typography.Title level={3} style={{ margin: 0 }}>
                    Relatos
                </Typography.Title>

                <Button
                    type="primary"
                    onClick={() => setIsCreateModalVisible(true)}
                >
                    Cadastrar
                </Button>
            </Row>

            <Space wrap style={{ marginBottom: 16 }}>
                <Input.Search
                    placeholder="Buscar por título, descrição ou empresa..."
                    allowClear
                    value={filters.search}
                    onChange={event => changeFilter('search')(event.target.value)}
                    style={{ width: 320 }}
                />

                <Select
                    value={filters.status}
                    onChange={changeFilter('status')}
                    options={STATUS_FILTER_OPTIONS}
                    style={{ width: 230 }}
                />

                <Select
                    value={filters.anonymity}
                    onChange={changeFilter('anonymity')}
                    options={ANONYMITY_FILTER_OPTIONS}
                    style={{ width: 200 }}
                />
            </Space>

            <Table
                columns={columns}
                dataSource={filteredRecords}
                loading={isLoading}
            />
        </main>
    );
}

export function Records() {
    return (
        <CompaniesContextProvider>
            {() => (
                <RecordsContextProvider>
                    {({
                        isLoading,
                        records,
                        setRecordId,
                        setIsCreateModalVisible,
                        isCreateModalVisible,
                        isEditModalVisible,
                        isInvolvementsDrawerVisible,
                        setIsInvolvementsDrawerVisible,
                    }) => (
                        <Fragment>
                            <RecordsContent
                                isLoading={isLoading}
                                records={records}
                                setRecordId={setRecordId}
                                setIsCreateModalVisible={setIsCreateModalVisible}
                                setIsInvolvementsDrawerVisible={setIsInvolvementsDrawerVisible}
                            />

                            <Show when={isCreateModalVisible}>
                                <CreateRecordModal />
                            </Show>

                            <Show when={isEditModalVisible}>
                                <EditRecordModal />
                            </Show>

                            <Show when={isInvolvementsDrawerVisible}>
                                <RecordInvolvementsDrawer />
                            </Show>
                        </Fragment>
                    )}
                </RecordsContextProvider>
            )}
        </CompaniesContextProvider>
    );
}
