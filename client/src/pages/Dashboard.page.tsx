import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Alert, App, Button, Card, Col, Progress, Row, Space, Statistic, Typography } from 'antd';

import {
    AuditOutlined,
    BuildOutlined,
    EyeInvisibleOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { hasServiceError } from '@domain/@shared/service.helper';
import { listCompanies } from '@domain/company/api/list-companies.service';
import { listInvolvements } from '@domain/involvement/api/list-involvements.service';
import { listPeople } from '@domain/person/api/list-people.service';
import { listRecords } from '@domain/record/api/list-records.service';
import type { Record as RecordDomain } from '@domain/record/record.type';

type Metrics = {
    companiesCount: number;
    peopleCount: number;
    recordsCount: number;
    anonymousCount: number;
    identifiedCount: number;
    statusCounts: Record<RecordDomain.Status, number>;
};

const INITIAL_METRICS: Metrics = {
    companiesCount: 0,
    peopleCount: 0,
    recordsCount: 0,
    anonymousCount: 0,
    identifiedCount: 0,
    statusCounts: {
        awaiting_investigation: 0,
        investigation_in_progress: 0,
        resolved: 0,
        archived: 0,
    },
};

const STATUS_ITEMS: { key: RecordDomain.Status; label: string; color: string }[] = [
    { key: 'awaiting_investigation', label: 'Aguardando investigação', color: '#8c8c8c' },
    { key: 'investigation_in_progress', label: 'Investigação em andamento', color: '#1677ff' },
    { key: 'resolved', label: 'Resolvido', color: '#52c41a' },
    { key: 'archived', label: 'Arquivado', color: '#faad14' },
];

export function Dashboard() {
    const [metrics, setMetrics] = useState<Metrics>(INITIAL_METRICS);
    const [isLoading, setIsLoading] = useState(true);

    const navigate = useNavigate();
    const { notification } = App.useApp();

    useEffect(() => {
        let active = true;

        async function loadMetrics() {
            setIsLoading(true);

            const [companiesRes, peopleRes, recordsRes] = await Promise.all([
                listCompanies(),
                listPeople(),
                listRecords(),
            ]);

            if (!active) return;

            const companiesCount = hasServiceError(companiesRes) ? 0 : companiesRes.data.companies.length;
            const peopleCount = hasServiceError(peopleRes) ? 0 : peopleRes.data.people.length;
            const records = hasServiceError(recordsRes) ? [] : recordsRes.data.records;

            const statusCounts: Metrics['statusCounts'] = {
                awaiting_investigation: 0,
                investigation_in_progress: 0,
                resolved: 0,
                archived: 0,
            };

            for (const item of records) {
                statusCounts[item.status] = (statusCounts[item.status] ?? 0) + 1;
            }

            const involvementResults = await Promise.allSettled(
                records.map(item => listInvolvements(item.id))
            );

            if (!active) return;

            const hasFailure =
                hasServiceError(companiesRes) ||
                hasServiceError(peopleRes) ||
                hasServiceError(recordsRes) ||
                involvementResults.some(result => result.status !== 'fulfilled' || hasServiceError(result.value));

            if (hasFailure) {
                notification.warning({
                    key: 'dashboard-metrics',
                    message: 'Indicadores incompletos',
                    description: 'Não foi possível carregar todos os dados do painel. Alguns números podem estar desatualizados.',
                });
            }

            let anonymousCount = 0;
            let identifiedCount = 0;

            for (const result of involvementResults) {
                if (result.status !== 'fulfilled' || hasServiceError(result.value))
                    continue;

                if (result.value.data.is_anonymous) {
                    anonymousCount += 1;
                } else {
                    identifiedCount += 1;
                }
            }

            setMetrics({
                companiesCount,
                peopleCount,
                recordsCount: records.length,
                anonymousCount,
                identifiedCount,
                statusCounts,
            });
            setIsLoading(false);
        }

        loadMetrics();

        return () => {
            active = false;
        };
    }, [notification]);

    return (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Row justify="space-between" align="middle" gutter={[16, 16]}>
                <Col>
                    <Typography.Title level={3} style={{ margin: 0 }}>
                        Bem-vindo(a) ao Contato Seguro Slim!
                    </Typography.Title>
                </Col>

                <Col>
                    <Space wrap>
                        <Button icon={<TeamOutlined />} onClick={() => navigate('/people')}>
                            Gerenciar Pessoas
                        </Button>
                        <Button type="primary" icon={<AuditOutlined />} onClick={() => navigate('/records')}>
                            Gerenciar Relatos
                        </Button>
                    </Space>
                </Col>
            </Row>

            <Alert
                type="warning"
                showIcon
                message="Aviso sobre os dados de exemplo"
                description="Os dados cadastrados neste ambiente são meramente ilustrativos e foram gerados para fins de desenvolvimento e teste. Empresas, relatos e demais informações são fictícios. Qualquer semelhança com pessoas, empresas ou situações reais é mera coincidência."
            />

            <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/companies')}>
                        <Statistic
                            title="Empresas cadastradas"
                            value={metrics.companiesCount}
                            prefix={<BuildOutlined />}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/people')}>
                        <Statistic
                            title="Pessoas cadastradas"
                            value={metrics.peopleCount}
                            prefix={<TeamOutlined />}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/records')}>
                        <Statistic
                            title="Relatos anônimos"
                            value={metrics.anonymousCount}
                            suffix={`/ ${metrics.recordsCount}`}
                            prefix={<EyeInvisibleOutlined />}
                            valueStyle={{ color: '#d46b08' }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/records')}>
                        <Statistic
                            title="Relatos identificados"
                            value={metrics.identifiedCount}
                            suffix={`/ ${metrics.recordsCount}`}
                            prefix={<UserOutlined />}
                            valueStyle={{ color: '#389e0d' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Card title="Distribuição dos relatos por status" loading={isLoading}>
                <Row gutter={[16, 16]}>
                    {STATUS_ITEMS.map(item => {
                        const count = metrics.statusCounts[item.key];
                        const percent = metrics.recordsCount > 0
                            ? Math.round((count / metrics.recordsCount) * 100)
                            : 0;

                        return (
                            <Col xs={24} sm={12} lg={6} key={item.key}>
                                <Typography.Text strong>{item.label}</Typography.Text>
                                <Progress
                                    percent={percent}
                                    strokeColor={item.color}
                                    format={() => `${count}`}
                                />
                            </Col>
                        );
                    })}
                </Row>
            </Card>
        </Space>
    );
}
