import { Fragment, useMemo, useState } from 'react';

import { Button, Input, Row, type TableColumnsType, Typography } from 'antd';

import { formatCpf, formatDate, normalizeDigits } from '@domain/@shared/formatters';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { CreatePersonModal } from '@domain/person/components/CreatePersonModal';
import { EditPersonModal } from '@domain/person/components/EditPersonModal';
import { PeopleActionsCell } from '@domain/person/components/PeopleActionsCell';
import { PeopleContextProvider } from '@domain/person/People.context';
import type { Person } from '@domain/person/person.type';

const COLUMNS: TableColumnsType<Person.Model> = [
    {
        title: 'ID',
        dataIndex: 'id',
        render: value => `#${value}`,
    },
    {
        title: 'Nome completo',
        dataIndex: 'name',
    },
    {
        title: 'CPF',
        dataIndex: 'cpf',
        render: value => formatCpf(value),
    },
    {
        title: 'E-mail',
        dataIndex: 'email',
    },
    {
        title: 'Data de nascimento',
        dataIndex: 'birth_date',
        render: value => formatDate(value),
    },
    {
        render: (_, person) => <PeopleActionsCell person={person} />,
    },
];

function PeopleContent({
    isLoading,
    people,
    setIsCreateModalVisible,
}: {
    isLoading: boolean;
    people: Person.Model[];
    setIsCreateModalVisible: (visible: boolean) => void;
}) {
    const [search, setSearch] = useState('');

    const filteredPeople = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term)
            return people;

        const termDigits = normalizeDigits(term);

        return people.filter(person => {
            const matchesName = person.name.toLowerCase().includes(term);
            const matchesEmail = person.email.toLowerCase().includes(term);
            const matchesCpf = termDigits.length > 0 && normalizeDigits(person.cpf).includes(termDigits);

            return matchesName || matchesEmail || matchesCpf;
        });
    }, [people, search]);

    return (
        <main>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Typography.Title level={3} style={{ margin: 0 }}>
                    Pessoas
                </Typography.Title>

                <Button
                    type="primary"
                    onClick={() => setIsCreateModalVisible(true)}
                >
                    Cadastrar
                </Button>
            </Row>

            <Input.Search
                placeholder="Buscar por nome, CPF ou e-mail..."
                allowClear
                value={search}
                onChange={event => setSearch(event.target.value)}
                style={{ maxWidth: 420, marginBottom: 16 }}
            />

            <Table
                columns={COLUMNS}
                dataSource={filteredPeople}
                loading={isLoading}
            />
        </main>
    );
}

export function People() {
    return (
        <PeopleContextProvider>
            {({
                isLoading,
                people,
                setIsCreateModalVisible,
                isCreateModalVisible,
                isEditModalVisible,
            }) => (
                <Fragment>
                    <PeopleContent
                        isLoading={isLoading}
                        people={people}
                        setIsCreateModalVisible={setIsCreateModalVisible}
                    />

                    <Show when={isCreateModalVisible}>
                        <CreatePersonModal />
                    </Show>

                    <Show when={isEditModalVisible}>
                        <EditPersonModal />
                    </Show>
                </Fragment>
            )}
        </PeopleContextProvider>
    );
}
