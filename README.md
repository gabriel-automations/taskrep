# TaskRep

Sistema de organização e acompanhamento de tarefas domésticas para repúblicas estudantis.

Desenvolvido para a República Alambique como projeto da disciplina de Engenharia de Software I da UFOP.

## Sobre o projeto

O TaskRep surgiu da necessidade de facilitar a organização das tarefas da república, substituindo o quadro branco por uma ferramenta digital que permite acompanhar a escala semanal, registrar conclusões e consultar o histórico de atividades da casa.

## Funcionalidades

- Quadro semanal de tarefas e responsáveis.
- Rodízio automático de tarefas.
- Cadastro e gerenciamento de moradores.
- Configuração de tarefas e frequências.
- Registro de conclusões e atrasos.
- Histórico semanal de atividades.
- Ajustes de escala pela gestão da república.
- Autenticação e permissões por cargo.
- Interface adaptada para computadores e celulares.

## Tecnologias

- React
- JavaScript
- Node.js
- Express
- SQLite
- Vite

## Como executar

É necessário ter o Node.js 22.13 ou superior instalado. Recomendamos o Node.js 24 LTS.

Clone o repositório:

```bash
git clone -b mvp https://github.com/gabriel-automations/taskrep.git
cd taskrep
```

Instale as dependências e inicie a aplicação:

```bash
npm ci
npm start
```

Acesse http://localhost:8080 no navegador.

O banco de dados é criado automaticamente na primeira execução.

## Dados de exemplo

Para iniciar o sistema com três semanas de histórico fictício, execute os comandos abaixo antes da primeira inicialização:

```bash
node popular-exemplo.mjs
npm start
```

### Contas para acesso

| Perfil | E-mail | Senha |
|---|---|---|
| Decano | morador1@example.test | TaskRep-01! |
| Vice-decano | morador2@example.test | TaskRep-02! |
| Conselheiro | morador3@example.test | TaskRep-03! |
| Morador | morador4@example.test | TaskRep-04! |

Os dados e as credenciais são fictícios. Esta versão é destinada à execução local e à avaliação acadêmica.

## Testes

Para executar os testes automatizados:

```bash
npm test
```

Para gerar o build da aplicação:

```bash
npm run build
```

Consulte o arquivo [LEIAME.txt](LEIAME.txt) para instruções detalhadas de instalação e avaliação do MVP.

## Equipe

- Gabriel Santos Caldeira
- João Vitor Pereira Machado
- Vinícius Cardoso de Souza

Universidade Federal de Ouro Preto - UFOP

ICEA | CSI485 - Engenharia de Software I | 2026/2
