# Tasks API

API REST em NestJS para gerenciar **tarefas** (criar e alterar status).

## Requisitos (desenvolvimento)

- **Node.js 20**
- npm

## Rodar em desenvolvimento

```bash
npm install
npm run start:dev
```

A API sobe em `http://localhost:3000` (rotas sob `/api/v1`). Documentação Swagger: `http://localhost:3000/docs`.

## Testes

```bash
npm test
```

## Observação — `organizationId` no header

O `organizationId` vai no header **`x-organization-id`**. A ideia é o sistema poder atender **vários clientes (organizações)**. Cada requisição informa de qual organização se trata; a API usa isso para **isolar os dados** — uma organização não acessa tarefas de outra.
