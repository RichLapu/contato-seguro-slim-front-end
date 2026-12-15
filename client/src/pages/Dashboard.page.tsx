import { useNavigate } from 'react-router';

import { Alert, Button, Card, Col, Progress, Row, Space, Statistic, Typography } from 'antd';

import {
    AuditOutlined,
    BuildOutlined,
    EyeInvisibleOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { useDashboardMetrics } from '@domain/dashboard/useDashboardMetrics';
import { RECORD_STATUS_META, RECORD_STATUSES } from '@domain/record/record.status';

export function Dashboard() {
    const { isLoading, companiesCount, peopleCount, records } = useDashboardMetrics();

    const navigate = useNavigate();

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
                            value={companiesCount}
                            prefix={<BuildOutlined />}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/people')}>
                        <Statistic
                            title="Pessoas cadastradas"
                            value={peopleCount}
                            prefix={<TeamOutlined />}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/records')}>
                        <Statistic
                            title="Relatos anônimos"
                            value={records.anonymous}
                            suffix={`/ ${records.total}`}
                            prefix={<EyeInvisibleOutlined />}
                            valueStyle={{ color: '#d46b08' }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card loading={isLoading} hoverable onClick={() => navigate('/records')}>
                        <Statistic
                            title="Relatos identificados"
                            value={records.identified}
                            suffix={`/ ${records.total}`}
                            prefix={<UserOutlined />}
                            valueStyle={{ color: '#389e0d' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Card title="Distribuição dos relatos por status" loading={isLoading}>
                <Row gutter={[16, 16]}>
                    {RECORD_STATUSES.map(status => {
                        const { label, chartColor } = RECORD_STATUS_META[status];
                        const count = records.byStatus[status];
                        const percent = records.total > 0
                            ? Math.round((count / records.total) * 100)
                            : 0;

                        return (
                            <Col xs={24} sm={12} lg={6} key={status}>
                                <Typography.Text strong>{label}</Typography.Text>
                                <Progress
                                    percent={percent}
                                    strokeColor={chartColor}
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
