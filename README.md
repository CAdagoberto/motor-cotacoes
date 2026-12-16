# Motor de Cotações — Pancore

Sistema de cotação de proteção veicular. Esta etapa entrega o núcleo do motor: regras comerciais, cálculo determinístico e snapshot imutável.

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

## Testes do motor

```bash
npm test
```

Os casos oficiais P01 a P10 usam o `dados.json`. Os testes de integração com o Supabase rodam quando as variáveis de ambiente estão disponíveis.

## API do motor

- `POST /api/cotacoes` calcula a cotação em memória.
- `POST /api/cotacoes/confirmar` calcula e grava o snapshot.

O contrato de entrada segue o playbook: `data`, `base`, `uf`, `tipo`, `marca`, `modelo`, `ano_modelo`, `valor_fipe_centavos`, `plano`, `adicionais`, `adesoes` e `cupom_pct`.
