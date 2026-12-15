# Evidências de Testes e Validação — Contato Seguro Slim

Este documento registra as verificações automatizadas, os testes ponta a ponta executados contra a API real (`http://localhost:8080`) e as validações manuais realizadas na interface web (`https://localhost:5100/`), acompanhadas das respectivas capturas de tela em `evidencias/`.

---

## 1. Verificações Automatizadas do Front-end (`client/`)

Executadas dentro do container `frontend`:

| Verificação | Comando | Resultado Obtido |
|---|---|---|
| Lint (ESLint) | `pnpm lint` | **Aprovado** (0 erros, 0 *warnings*) |
| Typecheck (TypeScript) | `pnpm exec tsc -b` | **Aprovado** (0 erros). Os 4 erros que existiam em `service.helper.test.ts` (mock parcial de `useAppProps` no teste do template) foram corrigidos com uma conversão de tipo explícita no próprio teste, sem mudar o que ele verifica. *Obs.: `pnpm lint:tsc` usa o `tsconfig.json` raiz, que tem `files: []` e não verifica nenhum arquivo; por isso o typecheck é feito com `tsc -b`, o mesmo do `pnpm build`.* |
| Testes Unitários (Vitest) | `pnpm test` | **Aprovado** — 12 arquivos, **74/74 testes** (os 5 arquivos originais + `concurrency`, `involvement-summary.store`, `involvement.rules`, `person.search`, `person.validation`, `record.filters` e `record.metrics`) |
| Build de Produção | `pnpm build` (`tsc -b && vite build`) | **Aprovado** — bundle gerado em `dist/` (o aviso de *chunk* acima de 500 kB vem do tamanho do Ant Design e já existia) |

---

## 2. Cenários Validados Ponta a Ponta contra a API Real (`http://localhost:8080`)

### Cenário 1 — Cadastrar nova pessoa e verificar retorno (Épico 1)
1. **O que foi testado:** Criação e persistência de uma nova pessoa no sistema.
2. **Como foi testado:** Enviado `POST /people` com `name: "Mariana Souza"`, `cpf: "77788899900"`, `email: "mariana.souza@example.com"`, `birth_date: "1992-05-20"`.
3. **Resultado esperado:** resposta de sucesso com os dados persistidos da pessoa e ID atribuído (o corpo traz `statusCode: 201`, mas o back-end sempre responde HTTP `200` em sucesso; ver seção 2 do [DESIGN_PLAN.md](DESIGN_PLAN.md)).
4. **Resultado obtido:** HTTP `200` com `{ id: 6, name: "Mariana Souza" }` persistido no MySQL.

### Cenário 2 — Tentar cadastrar pessoa com CPF já existente (Épico 1)
1. **O que foi testado:** Regra de unicidade de CPF no sistema.
2. **Como foi testado:** Enviado `POST /people` usando o CPF já cadastrado `"12345678901"` (Ana Silva).
3. **Resultado esperado:** Rejeição com status `409 Conflict` (mapeado na UI pelo `makePersonErrorMessage` para `"Este CPF já está cadastrado no sistema."`).
4. **Resultado obtido:** HTTP `409` com descrição `"CPF already registered"`.

### Cenário 3 — Editar dados de uma pessoa (Épico 1)
1. **O que foi testado:** Atualização cadastral de pessoa existente.
2. **Como foi testado:** Enviado `PUT /people/6` alterando `name` para `"Mariana Souza Silva"` e `email` para `"mariana.silva@example.com"`.
3. **Resultado esperado:** HTTP `200` com os novos valores persistidos.
4. **Resultado obtido:** HTTP `200` retornando `name: "Mariana Souza Silva"`.

### Cenário 4 — Vincular pessoa sem papel de relatante mantém relato anônimo (Épico 2)
1. **O que foi testado:** Vínculo de testemunha em um relato sem relatante e preservação do estado `is_anonymous`.
2. **Como foi testado:** Enviado `POST /records/3/involvements` com `{ person_id: 6, type: "witness" }`, seguido de `GET /records/3/involvements`.
3. **Resultado esperado:** Vínculo criado (`count = 1`) e `is_anonymous = true`.
4. **Resultado obtido:** HTTP `200` na criação; listagem retornou `count = 1` e `is_anonymous = true`.

### Cenário 5 — Tentar vincular a mesma pessoa duas vezes no mesmo relato (Épico 2)
1. **O que foi testado:** Regra de unicidade de pessoa por relato (cenário de falha / vínculo inválido).
2. **Como foi testado:** Enviado `POST /records/3/involvements` com `{ person_id: 6, type: "victim" }` para o mesmo relato `#3` onde a pessoa `6` já era `witness`.
3. **Resultado esperado:** Rejeição com HTTP `409 Conflict` (mapeado na UI para `"Esta pessoa já está vinculada a este relato."`).
4. **Resultado obtido:** HTTP `409` com descrição `"Person already involved in this record"`.

### Cenário 6 — Vincular relatante torna o relato identificado (Épico 2)
1. **O que foi testado:** Transição automática de `is_anonymous` ao adicionar um envolvido do tipo `whistleblower`.
2. **Como foi testado:** Enviado `POST /records/3/involvements` com `{ person_id: 1, type: "whistleblower" }`, seguido de `GET /records/3/involvements`.
3. **Resultado esperado:** Vínculo criado (`count = 2`) e `is_anonymous = false`.
4. **Resultado obtido:** HTTP `200` na criação; listagem retornou `count = 2` e `is_anonymous = false`.

### Cenário 7 — Desvincular envolvidos e excluir pessoa de teste (Limpeza e regra de anonimato)
1. **O que foi testado:** Remoção de vínculos com recálculo de anonimato e exclusão da pessoa cadastrada para teste.
2. **Como foi testado:** Enviado `DELETE /records/3/involvements/{id}` para os dois vínculos do relato `#3`, consultado `GET /records/3/involvements` e enviado `DELETE /people/6`.
3. **Resultado esperado:** Ambos os vínculos removidos (`count = 0`), relato `#3` volta a `is_anonymous = true`, e pessoa `6` removida (`200`).
4. **Resultado obtido:** `DELETE` dos vínculos retornou `200`, relato `#3` voltou para `count = 0` e `is_anonymous = true`, e `DELETE /people/6` retornou `200`.

---

## 3. Validação Manual na Interface Web (`https://localhost:5100/`) e Evidências Visuais

### 3.1. Dashboard Operacional (`/`)
1. **O que foi testado:** Exibição consolidada dos indicadores de empresas, pessoas, relatos anônimos/identificados e distribuição por status.
2. **Como foi testado:** Acessada a rota `/` no navegador após aceitar o certificado HTTPS local.
3. **Resultado esperado:** Exibição dos 4 cards de contagem (`2` empresas, `3` pessoas, `2 / 3` relatos anônimos, `1 / 3` relatos identificados), barras de distribuição por status e atalhos rápidos.
4. **Resultado obtido:** Todos os indicadores e gráficos de status renderizados corretamente conforme esperado.

![Dashboard operacional com indicadores e distribuição por status](evidencias/Dashboard.png)

---

### 3.2. Épico 1 — Listagem e Consulta de Pessoas (`/people`)
1. **O que foi testado:** Listagem centralizada de pessoas com formatação de CPF, data de nascimento e campo de busca.
2. **Como foi testado:** Acessado o menu **Pessoas** (`/people`) e conferida a tabela inicial com os registros populados.
3. **Resultado esperado:** Exibição das colunas ID, Nome completo, CPF (`000.000.000-00`), E-mail, Data de nascimento (`DD/MM/YYYY`) e ações de edição/exclusão.
4. **Resultado obtido:** Listagem renderizada corretamente com formatação e barra de busca operacional.

![Tela de listagem de pessoas](evidencias/People1.png)

---

### 3.3. Épico 1 — Validação de CPF Único no Cadastro (`/people`)
1. **O que foi testado:** Bloqueio e feedback ao usuário na tentativa de cadastrar pessoa com CPF já existente no sistema.
2. **Como foi testado:** Aberto o modal **Cadastrar pessoa**, preenchido nome completo e e-mail fictícios (`João Pereira`, `joao.pereira@example.com`), data de nascimento (`13/05/1996`) e informado o CPF já existente `12345678901`, clicando em **Cadastrar**.
3. **Resultado esperado:** Requisição rejeitada com `409 Conflict` e exibição de notificação clara informando que o CPF já está cadastrado.
4. **Resultado obtido:** Notificação exibida no canto superior direito com `"Algo deu errado! Este CPF já está cadastrado no sistema."`, mantendo o formulário aberto para correção.

![Erro de validação ao tentar cadastrar CPF já existente](evidencias/PeopleError.jpg)

---

### 3.4. Épico 2 — Listagem de Relatos com Identificação de Anonimato (`/records`)
1. **O que foi testado:** Distinção visual imediata entre relatos anônimos e identificados diretamente na listagem de relatos, sem necessidade de inspecionar envolvidos manualmente.
2. **Como foi testado:** Acessado o menu **Relatos** (`/records`) e verificadas as colunas **Identificação**, **Envolvidos**, **Empresa** e os filtros disponíveis.
3. **Resultado esperado:** Relato `#1` exibindo tag verde `Identificado` (`2 envolvidos`) e relatos `#2` e `#3` exibindo tag laranja `Anônimo` (`1 envolvido` e `0 envolvidos`).
4. **Resultado obtido:** Tags de identificação, contagens de envolvidos e filtros por busca/status/anonimato exibidos exatamente conforme esperado.

![Listagem de relatos com coluna de identificação e envolvidos](evidencias/Records1.png)

---

### 3.5. Épico 2 — Gestão de Envolvidos por Relato (`/records` → Drawer Envolvidos)
1. **O que foi testado:** Consulta de envolvidos vinculados a um relato, indicação de anonimato dentro do painel e formulário de novo vínculo.
2. **Como foi testado:** Clicado no ícone/link de **Envolvidos** do relato `#1` (`Descumprimento de política de privacidade de dados`).
3. **Resultado esperado:** Drawer exibindo empresa associada, alerta `Relato identificado` (por possuir envolvido do tipo `Relatante`), formulário de vínculo (`Pessoa` + `Tipo de envolvimento`) e tabela com os vínculos atuais (`Ana Silva` como `Relatante` e `Bruno Costa` como `Denunciado`).
4. **Resultado obtido:** Drawer carregado com o alerta verde de relato identificado, campos de vínculo e tabela completa dos envolvidos com tags coloridas por papel.

![Drawer de envolvidos exibindo relato identificado e pessoas vinculadas](evidencias/Records2.png)

---

### 3.6. Épico 1 — Cadastrar nova pessoa pela interface e verificar na listagem (`/people`)
1. **O que foi testado:** Cadastro de pessoa pelo modal e exibição imediata na listagem.
2. **Como foi testado:** Banco recriado com `phinx:migrate` + `phinx:seed`. Em **Pessoas**, clicado em **Cadastrar**, preenchidos `Mariana Souza`, CPF `77788899900`, `mariana.souza@example.com` e data `20/05/1992`, e clicado em **Cadastrar**.
3. **Resultado esperado:** Modal fechado e nova linha na tabela com CPF formatado (`000.000.000-00`) e data em `DD/MM/YYYY`.
4. **Resultado obtido:** Modal fechado e a pessoa `#4 Mariana Souza` apareceu na listagem com CPF `777.888.999-00` e data `20/05/1992`.

![Pessoa cadastrada aparecendo na listagem](evidencias/PeopleCreate.jpg)

---

### 3.7. Épico 2 — Vincular Relatante torna o relato identificado (`/records` → Drawer Envolvidos)
1. **O que foi testado:** Vínculo de pessoa a um relato pela interface e mudança automática de anônimo para identificado.
2. **Como foi testado:** No relato `#3` (tag `Anônimo`, `0 envolvidos`), aberto o Drawer **Envolvidos**, selecionada `Mariana Souza`, tipo **Relatante**, e clicado em **Vincular**. Depois, fechado o Drawer para conferir a tabela de relatos.
3. **Resultado esperado:** Pessoa listada com a tag `Relatante`, alerta do Drawer mudando de **Relato anônimo** para **Relato identificado** e, na tabela de relatos, tag `Identificado` com `1 envolvido`.
4. **Resultado obtido:** Conforme esperado: o alerta mudou para **Relato identificado**, a tabela do Drawer passou a `Pessoas vinculadas (1)` com Mariana Souza (`Relatante`), e a linha `#3` da listagem passou a exibir `Identificado` e `1 envolvido`.

| Antes (relato anônimo) | Depois (relato identificado) |
|---|---|
| ![Drawer do relato #3 antes do vínculo](evidencias/RecordsLink-antes.jpg) | ![Drawer do relato #3 após vincular Relatante](evidencias/RecordsLink.jpg) |

![Listagem de relatos com o #3 identificado](evidencias/RecordsLink-tabela.jpg)

---

### 3.8. Épico 2 — Cenário de falha: vínculo sem dados obrigatórios e pessoa já vinculada
1. **O que foi testado:** Bloqueio de vínculo inválido pela interface.
2. **Como foi testado:** No Drawer **Envolvidos** do relato `#1`, clicado em **Vincular** sem selecionar pessoa nem tipo; depois aberto o seletor de pessoa.
3. **Resultado esperado:** Mensagens `"Selecione uma pessoa."` e `"Selecione o tipo."` sem envio à API; Ana Silva e Bruno Costa aparecem desabilitados com o sufixo `— já vinculado`, impedindo o vínculo duplicado (que a API rejeitaria com `409`, ver Cenário 5).
4. **Resultado obtido:** Conforme esperado: as duas mensagens de obrigatoriedade apareceram em vermelho, e no seletor Ana Silva e Bruno Costa ficaram desabilitados com `— já vinculado`, enquanto Carla Mendes e Mariana Souza permaneceram selecionáveis.

| Campos obrigatórios | Pessoas já vinculadas desabilitadas |
|---|---|
| ![Validação de campos obrigatórios no vínculo](evidencias/RecordsLinkError.jpg) | ![Pessoas já vinculadas desabilitadas no seletor](evidencias/RecordsLinkError-ja-vinculado.jpg) |

---

### 3.9. Tratamento das limitações do back-end (soft delete + índice `UNIQUE`)

Riscos descritos na seção 4 do [DESIGN_PLAN.md](DESIGN_PLAN.md), validados na interface logo após os cenários 3.6–3.8.

**a) Revincular pessoa removida do mesmo relato**
1. **O que foi testado:** Tentativa de vincular de novo a um relato uma pessoa que já foi desvinculada dele.
2. **Como foi testado:** No relato `#3`, desvinculada Mariana Souza (relato voltou a `Anônimo`) e tentado vinculá-la novamente como **Relatante**.
3. **Resultado esperado:** O back-end responde `500` (`Duplicate entry '3-4'`); a interface mostra mensagem explicativa em vez do erro SQL.
4. **Resultado obtido:** `POST /records/3/involvements` retornou `500` e foi exibida a notificação *"Não foi possível vincular. Esta pessoa já foi vinculada e removida deste relato anteriormente, e o sistema não permite um novo vínculo."*

![Mensagem amigável ao revincular pessoa removida](evidencias/Ajuste-revincular-500.jpg)

**b) Aviso ao excluir pessoa**
1. **O que foi testado:** Aviso exibido ao excluir uma pessoa vinculada a relatos.
2. **Como foi testado:** Mariana Souza vinculada como **Testemunha** no relato `#2`; em **Pessoas**, clicado em excluir na linha dela e depois em **Sim**.
3. **Resultado esperado:** Confirmação avisando que os vínculos permanecem e que o CPF não poderá ser cadastrado novamente.
4. **Resultado obtido:** Confirmação exibida com o aviso completo; após **Sim**, mensagem `"Pessoa excluída com sucesso!"` e a pessoa saiu da listagem.

![Confirmação de exclusão com aviso](evidencias/Ajuste-excluir-pessoa-aviso.jpg)

**c) Recadastrar CPF de pessoa excluída**
1. **O que foi testado:** Tentativa de cadastrar o CPF de uma pessoa excluída.
2. **Como foi testado:** Tentado cadastrar novamente uma pessoa com o CPF `77788899900` (da Mariana Souza excluída).
3. **Resultado esperado:** O back-end responde `500`; a interface mostra mensagem explicativa em vez do erro SQL.
4. **Resultado obtido:** Notificação *"Não foi possível salvar a pessoa. Verifique se o CPF não pertence a uma pessoa excluída anteriormente."*, com o modal mantido aberto.

![Mensagem amigável ao reutilizar CPF de pessoa excluída](evidencias/Ajuste-cpf-excluido-500.jpg)

**d) Vínculo de pessoa excluída no Drawer**
1. **O que foi testado:** Exibição, no Drawer, do vínculo de uma pessoa excluída.
2. **Como foi testado:** Aberto o Drawer **Envolvidos** do relato `#2` após excluir Mariana Souza.
3. **Resultado esperado:** O vínculo continua listado (a API retorna `person: null`) sem quebrar a tela, identificado como pessoa excluída.
4. **Resultado obtido:** Linha exibida como *"Pessoa excluída (#4)"* com a observação *"O cadastro foi removido, mas o vínculo continua no relato."*, CPF `-` e tag `Testemunha`.

![Vínculo de pessoa excluída no Drawer](evidencias/Ajuste-pessoa-excluida-drawer.jpg)

---

## 4. Revisão de camadas e eficiência (pós-feedback)

Mudanças descritas na seção 3.6 do [DESIGN_PLAN.md](DESIGN_PLAN.md). Validadas com o build de produção (`pnpm build`) servido localmente por um proxy que registra cada chamada à API. Base: 3 relatos e 4 pessoas do seed. Os dados criados nos testes foram removidos do banco de desenvolvimento em seguida (ver o fim da seção).

### 4.1. Requisições à API por ação (antes × depois)
1. **O que foi testado:** Quantas chamadas à API cada ação faz depois da revisão, comparando com o código anterior.
2. **Como foi testado:** Cada ação foi executada na interface com o registro de chamadas zerado antes. O "antes" foi contado no código anterior (chamadas feitas em cada fluxo). N = número de relatos.
3. **Resultado esperado:** Menos chamadas sem mudar o comportamento. O resumo de envolvidos de um relato só é consultado quando ainda não é conhecido ou tem mais de 30 s.
4. **Resultado obtido:**

| Ação | Antes | Depois (medido) |
|---|---:|---:|
| Abrir o Dashboard | 3 + N, todas de uma vez | 3 + N, no máximo 4 simultâneas (6 com N = 3) |
| Ir do Dashboard para Relatos (até 30 s) | 2 + N | **2** (resumos reaproveitados) |
| Abrir o Drawer de envolvidos | 2 | 2 |
| Vincular pessoa | 4 (`POST` + envolvidos + pessoas + envolvidos de novo) | **2** (`POST` + envolvidos) |
| Desvincular pessoa | 4 | **2** (`DELETE` + envolvidos) |
| Cadastrar relato | 2 + N + 1 (inclui o relato novo) | **2** se os resumos têm até 30 s; senão 2 + N, nunca o relato novo |
| Excluir relato | 2 + N | **2** |
| Editar relato | 2 + N | **2** se os resumos têm até 30 s; senão 2 + N |

### 4.2. Dashboard e Relatos mostram os mesmos dados da API
1. **O que foi testado:** Indicadores do Dashboard, colunas Identificação e Envolvidos e o filtro de anonimato, depois da troca para o store compartilhado de resumos.
2. **Como foi testado:** Aberto o **Dashboard**, conferidos os números com `GET /records/{id}/involvements` de cada relato. Em seguida, aberto **Relatos** pelo menu e selecionado o filtro **Somente anônimos**.
3. **Resultado esperado:** Números iguais aos da API; o filtro mostra só os relatos anônimos.
4. **Resultado obtido:** Dashboard com 2 empresas, 4 pessoas, 1/3 anônimo, 2/3 identificados e status 1/1/1/0, iguais à API. Em Relatos, `#1` Identificado (2 envolvidos), `#2` Anônimo (1) e `#3` Identificado (1); o filtro mostrou só o `#2`.

### 4.3. Vincular e desvincular atualizam o anonimato sem consulta extra
1. **O que foi testado:** Atualização da listagem após vincular e desvincular um Relatante.
2. **Como foi testado:** Com o filtro **Somente anônimos** ativo, aberto o Drawer do `#2`. Buscado o CPF `111.222` (Carla Mendes, já vinculada) e depois vinculada Ana Silva como **Relatante**. Em seguida, desvinculada.
3. **Resultado esperado:** Pessoa já vinculada desabilitada na busca; ao vincular, o relato passa a Identificado e sai do filtro; ao desvincular, volta a Anônimo, tudo sem consulta extra.
4. **Resultado obtido:** Carla Mendes aparece como "já vinculado" e desabilitada. Após vincular, o Drawer mostrou "Relato identificado" e o `#2` saiu do filtro. Após desvincular, voltou a "Anônimo" e reapareceu. Cada ação fez 2 chamadas (seção 4.1).

### 4.4. Relato novo é anônimo sem consultar envolvidos
1. **O que foi testado:** Resumo de um relato recém-cadastrado.
2. **Como foi testado:** Em **Relatos**, cadastrado um relato temporário e conferidas as chamadas registradas. Depois, o relato foi excluído.
3. **Resultado esperado:** Relato novo exibido como Anônimo com 0 envolvidos (regra do PRD: sem Relatante é anônimo), sem chamar `/records/{id}/involvements` para ele.
4. **Resultado obtido:** O relato apareceu como **Anônimo · 0 envolvidos** sem nenhuma consulta de envolvidos para ele. Após a exclusão, a lista voltou aos 3 relatos com 2 chamadas.

### 4.5. Busca e validação em Pessoas
1. **O que foi testado:** Busca compartilhada (`matchesPersonSearch`) e validações do formulário (`person.validation`).
2. **Como foi testado:** Em **Pessoas**, buscado `987.654` e `BRUNO.COSTA@EXAMPLE`. No modal de cadastro, digitado nome só com espaços, CPF `123.45a`, CPF `123.456.789` e CPF `123.456.789-09`.
3. **Resultado esperado:** Busca por CPF com máscara e por e-mail sem diferenciar maiúsculas; mensagens de validação para nome em branco, CPF com letra e CPF incompleto; CPF com máscara aceito.
4. **Resultado obtido:** As duas buscas encontraram Bruno Costa. Exibidas as mensagens "O nome não pode ficar em branco.", "O CPF deve conter apenas números." e "O CPF deve ter exatamente 11 dígitos numéricos."; o CPF `123.456.789-09` foi aceito sem erro.

### 4.6. Cadastro de pessoa e CPF duplicado (Épico 1)
1. **O que foi testado:** Os dois cenários de validação do Épico 1, refeitos após a revisão.
2. **Como foi testado:** Cadastrada `Teste Requisito` com CPF `456.789.123-09` e data `15/03/1990`. Depois, tentado cadastrar `Teste Duplicado` com o CPF `45678912309`.
3. **Resultado esperado:** A primeira pessoa aparece na listagem; a segunda é recusada com mensagem clara e o modal continua aberto.
4. **Resultado obtido:** "Pessoa cadastrada com sucesso!" e a pessoa `#5` apareceu com CPF `456.789.123-09`, gravado na API só com dígitos (`45678912309`) e data `1990-03-15`. Na segunda tentativa, a API respondeu `409` e a tela mostrou "Este CPF já está cadastrado no sistema." com o modal aberto.

### 4.7. Vínculo sem dados obrigatórios (Épico 2)
1. **O que foi testado:** Cenário de falha do Épico 2 com o formulário de vínculo vazio.
2. **Como foi testado:** No Drawer do relato `#1`, clicado em **Vincular** sem escolher pessoa nem tipo.
3. **Resultado esperado:** Mensagens nos dois campos e nenhuma chamada à API.
4. **Resultado obtido:** Exibidos "Selecione uma pessoa." e "Selecione o tipo."; nenhuma chamada registrada.

Em todos os cenários da seção 4, o console do navegador não mostrou erros de JavaScript (apenas o registro de rede do `409` esperado no item 4.6). Os dados de teste (o vínculo Ana↔`#2`, o relato temporário e a pessoa `#5`) foram removidos do banco de desenvolvimento depois da verificação: por causa do índice `UNIQUE` com *soft delete* (seção 3.9), o vínculo removido impediria revincular a mesma pessoa ao relato e o CPF da pessoa excluída não poderia ser reutilizado.
