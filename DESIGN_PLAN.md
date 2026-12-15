# Plano de Design — Contato Seguro Slim (Pessoas e Envolvimentos)

## 1. Entendimento do PRD e Objetivo

Com base em [MINI_PRD.md](MINI_PRD.md) e [API.md](API.md), o sistema atende o **membro de comitê**, responsável por receber, registrar e investigar relatos dentro de empresas.

Atualmente o front-end (`client/`) cobre apenas **Empresas** (`/companies`) e **Relatos** (`/records`). Esta entrega adiciona duas frentes complementares para tornar os relatos rastreáveis e úteis para investigação, **sem alterar nenhuma linha dentro de `server/`**:

### Épico 1: Pessoa
- Cadastro centralizado e global de pessoas no sistema (não vinculadas a uma empresa específica).
- Campos obrigatórios:
  - **Nome completo** (`name`)
  - **CPF** (`cpf`: exatamente 11 dígitos numéricos, único no sistema; conflito retorna `409`)
  - **E-mail** (`email`: formato válido)
  - **Data de nascimento** (`birth_date`: formato `YYYY-MM-DD`)
- Operações esperadas: listar, consultar/filtrar, cadastrar, editar e excluir pessoas para reutilização em múltiplos relatos.

### Épico 2: Envolvimento
- Vínculo entre **Pessoa** e **Relato** com um dos 4 papéis (`type`):
  - `whistleblower` — **Relatante**
  - `witness` — **Testemunha**
  - `victim` — **Vítima**
  - `denounced` — **Denunciado**
- Regras de negócio:
  - Uma mesma pessoa pode aparecer **apenas uma vez por relato** (duplicata retorna `409`), podendo participar de relatos diferentes com papéis diferentes.
  - Um relato sem nenhum envolvido do tipo `whistleblower` é considerado **anônimo** (`is_anonymous: true`, calculado pelo back-end).
  - A identificação de relato anônimo vs. identificado deve ficar visível de forma imediata na listagem de relatos, sem obrigar o membro de comitê a abrir a lista de envolvidos manualmente para descobrir.

### Fora de escopo (Não objetivos)
- Fluxo completo de investigação (tarefas, prazos, responsáveis).
- Autenticação, controle de acesso ou permissões.
- Notificações externas (e-mail, WhatsApp).

---

## 2. Análise dos Contratos da API e Observações Técnicas

A partir de [API.md](API.md) e da inspeção das respostas reais da API (`http://localhost:8080`):

1. **Envelope padrão:** todas as respostas seguem `{ statusCode: number, data: T }` (sucesso) ou `{ statusCode: number, error: { type: string, description: string } }` (erro), já tipado em `Service.DefaultResponse` e `Service.ServerException` em [client/src/domain/@shared/service.type.ts](client/src/domain/@shared/service.type.ts).
2. **Endpoints de Pessoas (`/people`):**
   - `GET /people` → `data.people: Person.Model[]`
   - `GET /people/{id}` → `data.person: Person.Model`
   - `POST /people` → `200`, `data.person: Person.Model` (o `statusCode` do corpo é `201`, mas o status HTTP real é `200`; ver item 5 abaixo)
   - `PUT /people/{id}` → `200`, `data.person: Person.Model`
   - `DELETE /people/{id}` → `200`
3. **Endpoints de Envolvimentos (`/records/{record_id}/involvements`):**
   - `GET /records/{record_id}/involvements` → `data: { involvements: Involvement.Model[], is_anonymous: boolean }` (cada item traz `person` populado, ou `null` se a pessoa foi excluída).
   - `POST /records/{record_id}/involvements` → `200`, `data.involvement` (retorna o vínculo recém-criado sem a relação `person` carregada).
   - `DELETE /records/{record_id}/involvements/{id}` → `200`.
4. **Gap observado em `GET /records`:** o endpoint de listagem de relatos retorna os campos do relato + `company`, mas **não inclui `is_anonymous`** nem a lista de envolvidos. Essa informação existe apenas em `GET /records/{record_id}/involvements`.
5. **Status HTTP de sucesso sempre `200`:** o `ResponseBuilder` do back-end chama `withStatus()`/`withHeader()` sem usar o retorno (objetos PSR-7 são imutáveis), então criações respondem HTTP `200` mesmo com `statusCode: 201` no corpo. O front-end não depende do status HTTP: decide sucesso/erro pela presença de `error` no corpo (`hasServiceError`).

---

## 3. Arquitetura e Solução Proposta (`client/`)

A implementação seguirá fielmente a arquitetura modular existente em `client/src/domain/` e `client/src/pages/`, utilizando React 19, TypeScript 5, Ant Design 5, Dayjs e React Router 7.

### 3.1. Configuração Global (`App.tsx` / `MainLayout.tsx` / `router.tsx`)
- Configurar `ConfigProvider` do Ant Design com locale `ptBR` (`antd/locale/pt_BR`) e `dayjs.locale('pt-br')` para que `DatePicker`, paginação e mensagens padrão de componentes fiquem em português.
- Adicionar a rota `/people` em [client/src/router.tsx](client/src/router.tsx) e o item **Pessoas** no menu lateral de [client/src/MainLayout.tsx](client/src/MainLayout.tsx), usando `selectedKeys={[initialKey]}` para manter o destaque sincronizado em navegações programáticas.

### 3.2. Domínio `person` (`client/src/domain/person/` + `pages/People.page.tsx`)
- **Tipos (`person.type.ts`):** `Person.Model` (`id`, `name`, `cpf`, `email`, `birth_date`, `created_at`, `updated_at`, `deleted_at`).
- **Serviços (`api/`):**
  - `list-people.service.ts` (`GET /people`)
  - `find-person.service.ts` (`GET /people/{id}`)
  - `create-person.service.ts` (`POST /people`)
  - `update-person.service.ts` (`PUT /people/{id}`)
  - `delete-person.service.ts` (`DELETE /people/{id}`)
- **Estado (`People.context.tsx`):** segue o padrão de `Companies.context.tsx` e `Records.context.tsx` (carregamento inicial, seleção para edição, controle de modais e `fetchPeople`).
- **Componentes (`components/`):**
  - `PersonFields.tsx`: formulário reutilizável para criação e edição com:
    - Nome completo obrigatório (validação contra string vazia/apenas espaços).
    - CPF obrigatório, sanitizado para apenas dígitos na submissão, exatamente 11 dígitos (`/^\d{11}$/`).
    - E-mail obrigatório com validação de formato.
    - Data de nascimento com `DatePicker` (formato visual `DD/MM/YYYY`, bloqueando datas futuras, convertido para `YYYY-MM-DD` ao enviar e convertido de `YYYY-MM-DD` para `dayjs` ao editar).
  - `CreatePersonModal.tsx` e `EditPersonModal.tsx`: modais com tratamento amigável de erro `409` (`CPF already registered` → `"Este CPF já está cadastrado no sistema."`) via `makeMessage` de `handleServiceError`.
  - `PeopleActionsCell.tsx`: ações de editar e excluir com `Popconfirm`.
- **Página (`People.page.tsx`):**
  - Listagem em `Table` com ID, Nome, CPF formatado visualmente (`000.000.000-00`), E-mail, Data de nascimento formatada (`DD/MM/YYYY`) e ações.
  - Barra de busca em tempo real por **nome, CPF (com ou sem pontuação) ou e-mail** para atender rapidamente o caso de consulta/localização de contatos.
- **Regras (`person.search.ts`, `person.validation.ts`):** a busca (`matchesPersonSearch`) é a mesma na listagem e na seleção de pessoa do Drawer; as validações de nome e CPF do formulário ficam em funções puras testadas, e `PersonFields` só as liga às regras do `Form`.

### 3.3. Domínio `involvement` (`client/src/domain/involvement/`)
- **Tipos (`involvement.type.ts`):**
  - `Involvement.Type = 'whistleblower' | 'witness' | 'victim' | 'denounced'`
  - `Involvement.Model` (incluindo `person?: Person.Model`)
  - Helper de labels e cores de `Tag` por tipo de envolvimento (ex.: Relatante, Testemunha, Vítima, Denunciado).
- **Serviços (`api/`):**
  - `list-involvements.service.ts` (`GET /records/{record_id}/involvements`)
  - `create-involvement.service.ts` (`POST /records/{record_id}/involvements`)
  - `delete-involvement.service.ts` (`DELETE /records/{record_id}/involvements/{id}`)
- **Interface de gestão de envolvidos (`RecordInvolvementsDrawer.tsx`):**
  - Aberta a partir da linha de cada relato na tela de **Relatos** (botão com ícone de pessoas/vínculos na coluna de ações).
  - Uso de `Drawer` amplo (`width={680}`) em vez de modal estreito para comportar confortavelmente:
    1. **Cabeçalho / Resumo do Relato:** título, empresa e indicador destacado (`Alert` / `Tag`) informando claramente se o relato é **Anônimo** (sem relatante) ou **Identificado** (possui relatante), com explicação objetiva da regra.
    2. **Formulário inline "Vincular pessoa":** `Select` pesquisável por nome/CPF/e-mail listando pessoas cadastradas (desabilitando ou sinalizando visualmente pessoas já vinculadas ao relato) + `Select` de tipo de envolvimento (`Relatante`, `Testemunha`, `Vítima`, `Denunciado`) + botão **Vincular**.
    3. **Tabela de envolvidos atuais:** pessoa (nome, CPF formatado, e-mail), `Tag` colorida do tipo de envolvimento e ação para desvincular (`Popconfirm`).
  - Ao vincular ou desvincular com sucesso, o hook `useRecordInvolvements` recarrega só `GET /records/{record_id}/involvements` (as pessoas não mudam) e grava a lista no store compartilhado de resumos, que atualiza anonimato e contagem na tabela de Relatos e no Dashboard sem nova consulta.

### 3.4. Melhorias na Tela de Relatos (`Records.page.tsx`, `Records.context.tsx`, `RecordsActionsCell.tsx`)
- **Identificação clara de anonimato na listagem:**
  - Os resumos vêm do store compartilhado `involvement-summary.store.ts` (via `useInvolvementSummaries`), com estado explícito por relato: `loading`, `error` ou `loaded` (`isAnonymous`, `count`). Uma falha aparece como **Indisponível**, nunca como "Anônimo".
  - Nova coluna **Identificação** exibindo `Tag` de destaque:
    - `Anônimo` (laranja/cinza com ícone de proteção/oculto) quando `is_anonymous === true`
    - `Identificado` (verde/azul com ícone de usuário) quando `is_anonymous === false`
  - Coluna **Envolvidos** mostrando a quantidade de pessoas vinculadas e acesso rápido ao Drawer.
  - Coluna **Empresa** exibindo `record.company?.name` (já retornado pela API) para dar contexto operacional na tabela.
- **Filtros operacionais:** busca por título/descrição/empresa e filtros rápidos por **Status** e por **Identificação** (`Todos`, `Anônimos`, `Identificados`), aplicados pela função pura `filterRecords` (`record.filters.ts`). Relatos com resumo ainda desconhecido não entram nos filtros de anonimato.

### 3.5. Bônus de Criatividade — Dashboard Operacional (`Dashboard.page.tsx`)
- Enriquecer a página inicial além do aviso de exemplo com:
  - Cards de indicadores (`Statistic`): Total de Empresas, Total de Pessoas, Total de Relatos, Relatos Anônimos vs. Identificados.
  - Distribuição de relatos por status (barras de progresso / tags) e links de acesso rápido para **Pessoas**, **Relatos** e **Empresas**.
- O carregamento fica no hook `useDashboardMetrics` e o cálculo na função pura `computeRecordMetrics` (`record.metrics.ts`); a página só exibe.

### 3.6. Organização em camadas e eficiência (revisão pós-feedback)
O feedback da avaliação apontou organização das regras de negócio, separação de responsabilidades entre camadas e eficiência no acesso a dados. No `client/` isso foi tratado assim:

| Camada | Responsabilidade | Arquivos |
|---|---|---|
| **API** | Só HTTP (um serviço por rota) | `domain/*/api/*.service.ts` (sem mudança) |
| **Regras de domínio** (funções puras, testadas) | Filtros, métricas, status, resumo de envolvidos, opções de pessoa, busca e validação | `record.status.ts`, `record.filters.ts`, `record.metrics.ts`, `involvement.rules.ts`, `person.search.ts`, `person.validation.ts`, `@shared/concurrency.ts` |
| **Estado / dados** (hooks e store) | Carregar, deduplicar, guardar e atualizar dados | `involvement-summary.store.ts`, `InvolvementSummaries.context.tsx`, `useRecordInvolvements.ts`, `dashboard/useDashboardMetrics.ts`, `Records.context.tsx` |
| **UI** | Só renderização e eventos | `pages/*.page.tsx`, `components/*.tsx` |

- **Fonte única de status:** rótulos e cores (tag e gráfico) em `RECORD_STATUS_META`, usados no formulário, na listagem e no Dashboard (antes havia três cópias, com cores diferentes entre Relatos e Dashboard).
- **Store de resumos de envolvidos:** `GET /records` não informa o anonimato e o `server/` não pode ser alterado, então cada resumo continua exigindo `GET /records/{id}/involvements`. O store reduz essas consultas ao mínimo: reaproveita resumos com menos de 30 s entre telas, não repete consultas em andamento, limita a 4 consultas simultâneas, mantém o valor anterior visível enquanto revalida e é atualizado direto após vincular/desvincular, criar (relato novo é anônimo com 0 envolvidos, pela regra do PRD) ou excluir relato.

---

## 4. Decisões Importantes e Riscos

| Risco / Desafio | Impacto | Decisão / Mitigação |
|---|---|---|
| **`GET /records` não retorna `is_anonymous`** e `server/` não pode ser alterado | Sem consultar `/involvements`, não seria possível mostrar na listagem se o relato é anônimo | Store compartilhado de resumos (seção 3.6): uma consulta por relato só quando o resumo não é conhecido ou tem mais de 30 s, sem duplicar consultas em andamento, e atualização direta após mutações. Relatos e Dashboard compartilham os mesmos resumos. |
| **Latência de ~1 s por requisição PHP no Docker Windows** | Múltiplas requisições degradam UX e sobrecarregam a API | Consultas de resumo com no máximo 4 simultâneas (`mapWithConcurrency`), estados `loading`/`error` explícitos e valor anterior visível durante a revalidação. |
| **Resposta de `POST /records/{id}/involvements` não traz `person` populado** | Lista ficaria sem nome/CPF se apenas inserisse o retorno no estado | Recarregar apenas `GET /records/{id}/involvements` após criar ou remover um vínculo (1 consulta em vez de 3), garantindo `person` completo e `is_anonymous` recalculado pelo back-end; a mesma resposta atualiza o resumo na listagem. |
| **Mensagens de erro da API em inglês (`409 Conflict`)** | UX inconsistente para usuário final em português | Usar `makeMessage` em `handleServiceError` mapeando `409` em Pessoas (`"Este CPF já está cadastrado."`) e em Envolvimentos (`"Esta pessoa já está vinculada a este relato."`), além de `404` e `422`. |
| **Formatação de CPF e data entre UI e API** | API exige CPF com 11 dígitos numéricos (`^\d{11}$`) e `birth_date` em `YYYY-MM-DD` | Normalizar CPF removendo caracteres não numéricos antes de validar/enviar e usar `DatePicker` com serialização explícita `format('YYYY-MM-DD')`. Na exibição em tabelas/selects, formatar para `000.000.000-00` e `DD/MM/YYYY`. |
| **Performance do Vite em Docker Windows** | Travamento do dev server ao varrer `.pnpm-store` | Configurado `interval: 1000` e `ignored` incluindo `**/.pnpm-store/**` em [client/vite.config.ts](client/vite.config.ts). |
| **Índices `UNIQUE` + *soft delete* no MySQL (`server/`)** | Como `people.cpf` e `involvements(record_id, person_id)` usam *soft delete* (`deleted_at`) mas o índice `UNIQUE` no MySQL inclui linhas removidas, recadastrar um CPF já excluído ou revincular uma pessoa já desvinculada do mesmo relato retorna `500` do back-end | Como `server/` não pode ser alterado, o risco é documentado aqui; o `Popconfirm` de exclusão de pessoa avisa que o CPF não poderá ser reutilizado, e os erros `500` desses dois fluxos são traduzidos para mensagens explicativas (`makePersonSaveErrorMessage` e `makeLinkInvolvementErrorMessage`) em vez de exibir o erro SQL cru. |
| **Pessoa excluída continua vinculada a relatos** | O back-end faz *soft delete* da pessoa mas mantém o envolvimento; `GET /records/{id}/involvements` passa a trazer `person: null`, e se ela era Relatante o relato continua "Identificado" | O tipo `Involvement.Model['person']` é `Person.Model \| null`; o Drawer exibe "Pessoa excluída (#id)" e o `Popconfirm` de exclusão avisa que os vínculos permanecem. |

---

## 5. Plano de Implementação e Validação

### Ordem de execução
1. **Base compartilhada:** helpers de formatação (CPF e data), `ConfigProvider` pt-BR em `App.tsx`, rotas e menu em `router.tsx` e `MainLayout.tsx`.
2. **Épico 1 (Pessoa):** tipos, serviços `/people`, `People.context.tsx`, componentes de formulário/modais/ações e `People.page.tsx` com busca.
3. **Épico 2 (Envolvimento):** tipos, serviços `/records/{record_id}/involvements`, `RecordInvolvementsDrawer.tsx`, atualização de `Records.context.tsx`, `RecordsActionsCell.tsx` e `Records.page.tsx` (coluna de anonimato + contagem + filtros).
4. **Dashboard:** indicadores consolidados em `Dashboard.page.tsx`.
5. **Qualidade automatizada:** rodar `pnpm lint`, `pnpm lint:tsc`, `pnpm test` (incluindo novos testes unitários para helpers de formatação/domínio e componentes/serviços) e `pnpm build`.
6. **Validação manual e evidências:** testar todos os cenários do PRD e fluxos de erro diretamente na aplicação (`https://localhost:5100`) e documentar em arquivo Markdown de evidências no repositório.
