# Motor de Cotações — Pancore

Sistema de cotação de proteção veicular. O núcleo calcula a cotação; a persistência grava um snapshot imutável e o histórico consulta esse retrato sem recalcular o motor.

## Como rodar

```bash
npm install
npm run dev
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha as chaves do Supabase. A chave secreta fica só no servidor.

## Banco

```bash
npm run db:apply-schema
npm run db:seed
npm run db:validate
```

## Testes

```bash
npm test
```

Os casos oficiais P01 a P10 usam o `dados.json`. Os testes de integração com o Supabase rodam quando as variáveis de ambiente estão disponíveis.

## Acesso

A tela `/login` autentica o vendedor. Sem sessão, gravar cotação e consultar histórico retornam 401.

## API

- `POST /api/auth/login` inicia a sessão.
- `POST /api/auth/logout` encerra a sessão.
- `GET /api/auth/session` devolve o usuário autenticado.
- `POST /api/cotacoes` calcula a cotação em memória.
- `POST /api/cotacoes/confirmar` calcula e grava o snapshot. Exige usuário autenticado.
- `GET /api/cotacoes` lista o histórico. Filtros: `responsavel`, `cliente`, `status`, `motivo`, `de`, `ate`.
- `GET /api/cotacoes/[id]` consulta pelo identificador.
- `GET /api/cotacoes/numero/[numero]` consulta pelo número sequencial.

O contrato de cálculo segue o playbook: `data`, `base`, `uf`, `tipo`, `marca`, `modelo`, `ano_modelo`, `valor_fipe_centavos`, `plano`, `adicionais`, `adesoes` e `cupom_pct`.

A consulta do histórico lê o snapshot gravado e não executa o motor de novo.
