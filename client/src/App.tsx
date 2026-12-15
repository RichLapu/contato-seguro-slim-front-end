import { RouterProvider } from 'react-router';

import { App as AntdAppProvider, ConfigProvider } from 'antd';
import ptBR from 'antd/locale/pt_BR';

import { InvolvementSummariesProvider } from '@domain/involvement/InvolvementSummaries.context';
import dayjs from 'dayjs';

import { router } from './router';

import 'dayjs/locale/pt-br';

dayjs.locale('pt-br');

/** @see https://ant.design/components/overview/ */
export function App() {
    return (
        <ConfigProvider locale={ptBR}>
            <AntdAppProvider>
                <InvolvementSummariesProvider>
                    <RouterProvider router={router} />
                </InvolvementSummariesProvider>
            </AntdAppProvider>
        </ConfigProvider>
    );
}
