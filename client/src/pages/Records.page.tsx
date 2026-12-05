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
    Typography,
} from 'antd';

import { EyeInvisibleOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { CompaniesContextProvider } from '@domain/company/Companies.context';
import { RecordInvolvementsDrawer } from '@domain/involvement/components/RecordInvolvementsDrawer';
import type { Involvement } from '@domain/involvement/involvement.type';
import { CreateRecordModal } from '@domain/record/components/CreateRecordModal';
import { EditRecordModal } from '@domain/record/components/EditRecordModal';
import { RecordsActionsCell } from '@domain/record/components/RecordsActionsCell';
import type { Record as RecordDomain } from '@domain/record/record.type';
import { RecordsContextProvider } from '@domain/record/Records.context';

type AnonymityFilter = 'all' | 'anonymous' | 'identified';

const STATUS_META: Record<RecordDomain.Status, { label: string; color: string }> = {
    awaiting_investigation: { label: 'Aguardando investigação', color: 'default' },
    investigation_in_progress: { label: 'Investigação em andamento', color: 'processing' },
    resolved: { label: 'Resolvido', color: 'success' },
    archived: { label: 'Arquivado', color: 'warning' },
};

const STATUS_FILTER_OPTIONS = [
    { label: 'Todos os status', value: 'all' },
    ...(Object.entries(STATUS_META) as [RecordDomain.Status, { label: string; color: string }][]).map(
        ([value, meta]) => ({ label: meta.label, value })
    ),
];

const ANONYMITY_FILTER_OPTIONS: { label: string; value: AnonymityFilter }[] = [
    { label: 'Todos os relatos', value: 'all' },
    { label: 'Somente anônimos', value: 'anonymous' },
    { label: 'Somente identificados', value: 'identified' },
];

function RecordsContent({
    isLoading,
    records,
    involvementSummaryByRecordId,
    setRecordId,
    setIsCreateModalVisible,
    setIsInvolvementsDrawerVisible,
}: {
    isLoading: boolean;
    records: RecordDomain.Model[];
    involvementSummaryByRecordId: Record<number, Involvement.RecordSummary>;
    setRecordId: (id: number) => void;
    setIsCreateModalVisible: (visible: boolean) => void;
    setIsInvolvementsDrawerVisible: (visible: boolean) => void;
}) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | RecordDomain.Status>('all');
    const [anonymityFilter, setAnonymityFilter] = useState<AnonymityFilter>('all');

    const filteredRecords = useMemo(() => {
        const term = search.trim().toLowerCase();

        return records.filter(item => {
            const matchesSearch =
                !term ||
                item.title.toLowerCase().includes(term) ||
                item.description.toLowerCase().includes(term) ||
                (item.company?.name.toLowerCase().includes(term) ?? false);

            const matchesStatus = statusFilter === 'all' || item.status === statusFilter;

            const summary = involvementSummaryByRecordId[item.id];
            const matchesAnonymity =
                anonymityFilter === 'all' ||
                (!summary?.isLoading &&
                    ((anonymityFilter === 'anonymous' && summary?.isAnonymous === true) ||
                        (anonymityFilter === 'identified' && summary?.isAnonymous === false)));

            return matchesSearch && matchesStatus && matchesAnonymity;
        });
    }, [records, search, statusFilter, anonymityFilter, involvementSummaryByRecordId]);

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
                const meta = STATUS_META[value];

                return <Tag color={meta?.color}>{meta?.label ?? value}</Tag>;
            },
        },
        {
            title: 'Identificação',
            key: 'anonymity',
            render: (_, item) => {
                const summary = involvementSummaryByRecordId[item.id];

                if (!summary || summary.isLoading)
                    return <Spin size="small" />;

                return summary.isAnonymous ? (
                    <Tag icon={<EyeInvisibleOutlined />} color="orange">
                        Anônimo
                    </Tag>
                ) : (
                    <Tag icon={<UserOutlined />} color="green">
                        Identificado
                    </Tag>
                );
            },
        },
        {
            title: 'Envolvidos',
            key: 'involvements',
            render: (_, item) => {
                const summary = involvementSummaryByRecordId[item.id];

                if (!summary || summary.isLoading)
                    return <Spin size="small" />;

                return (
                    <Button
                        size="small"
                        type="link"
                        icon={<TeamOutlined />}
                        onClick={() => {
                            setRecordId(item.id);
                            setIsInvolvementsDrawerVisible(true);
                        }}
                    >
                        {summary.count} {summary.count === 1 ? 'envolvido' : 'envolvidos'}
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
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    style={{ width: 320 }}
                />

                <Select
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={STATUS_FILTER_OPTIONS}
                    style={{ width: 230 }}
                />

                <Select
                    value={anonymityFilter}
                    onChange={setAnonymityFilter}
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
                        involvementSummaryByRecordId,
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
                                involvementSummaryByRecordId={involvementSummaryByRecordId}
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
