# TaskRep

Sistema de gestão e auditoria de tarefas domésticas desenvolvido para a República Alambique, no contexto da disciplina CSI485 — Engenharia de Software I (UFOP/ICEA, 2026/2).

**Equipe:** Gabriel Santos Caldeira, João Vitor Pereira Machado e Vinícius Cardoso de Souza.

## MVP

A versão funcional 2.5 reúne o quadro semanal de tarefas, gestão de moradores e tarefas, rodízio automático, reatribuição justificada, registro de conclusões e histórico de ocorrências. O sistema possui login local, permissões por cargo e interface adaptada a computadores e celulares.

A entrega E4-1 será identificada pela tag `mvp`. Consulte o [LEIAME.txt](LEIAME.txt) para o roteiro completo de instalação, credenciais fictícias, testes e limitações.

## Executar localmente

Requisitos: Node.js 22.13 ou superior (recomendado 24 LTS), npm, navegador moderno e internet para a primeira instalação. Na raiz do projeto:

```sh
npm ci
npm start
```

Abra <http://127.0.0.1:8080>. O SQLite é fornecido pelo Node.js; o banco fictício é inicializado automaticamente. Não é necessário instalar um servidor de banco separado.

| Perfil inicial | E-mail fictício | Senha fictícia |
| --- | --- | --- |
| Decano | `morador1@example.test` | `TaskRep-01!` |
| Vice-decano | `morador2@example.test` | `TaskRep-02!` |
| Conselheiro | `morador3@example.test` | `TaskRep-03!` |
| Morador | `morador4@example.test` | `TaskRep-04!` |

Dados e credenciais de teste são fictícios. A aplicação destina-se à avaliação local, não à exposição pública na internet.

## Funcionalidades

- Cadastro de moradores, cargos e tarefas por cômodo.
- Quadro semanal e consulta individual de obrigações.
- Rodízio automático no domingo, com horário configurável.
- Regimes padrão, diário e dias específicos, com agrupamento de tarefas leves.
- Reatribuição de etapas abertas pela gestão, mediante justificativa.
- Conclusão, postergação e histórico auditável, sem acumular obrigações entre semanas.
- Transferência de Decano com indicação de sucessor.

## Tecnologias e organização

Node.js, Express, React, Vite e SQLite (`node:sqlite`).

```text
backend/
  auth.js             Autenticação e sessões
  dominio.js          Regras e entidades de domínio
  servico.js          Operações e transações
  banco.js            Persistência e migrações
  schema.sql          Estrutura e proteção do histórico
  server.js           API HTTP, agendador e frontend compilado
frontend/
  src/main.jsx        Interface e integração HTTP
  src/quadro.js       Organização das marcações do quadro
  src/style.css       Estilos, temas e responsividade
tests/                Testes automatizados
LEIAME.txt            Roteiro de avaliação (Template 25)
```

## Verificação técnica

```sh
npm test
npm run build
npm audit
```

Em 12/12/2026, no ambiente Windows da equipe: 42/42 testes aprovados, build concluído com Vite 6.4.6 e zero vulnerabilidades conhecidas reportadas pelo npm audit. A aceitação formal e as medições de usabilidade e desempenho são verificações distintas. As limitações conhecidas estão no LEIAME.

## Créditos técnicos e uso de IA

Node.js, Express, React, Vite e plugin React são distribuídos sob licenças de código aberto; SQLite é de domínio público. Consulte as licenças distribuídas com as dependências. Houve assistência de IA na geração e adaptação do código e na revisão técnica e textual; a equipe deve declarar e validar esse uso conforme a política da disciplina (Template 13).
