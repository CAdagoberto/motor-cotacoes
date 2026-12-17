# Motor de Cotações — Virelo Seguros

Sistema fictício de cotação de proteção veicular da Virelo Seguros. O núcleo calcula a cotação; a persistência grava um snapshot imutável e o histórico consulta esse retrato sem recalcular o motor.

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
- `POST /api/cotacoes/confirmar` calcula e grava o snapshot. Exige usuário autenticado. Aceita `Idempotency-Key` ou `chave_idempotencia`.
- `GET /api/cotacoes` lista o histórico do usuário autenticado. Filtros: `status`, `motivo`, `de`, `ate`, `data_inicial`, `data_final`, `pagina`, `limite`.
- `GET /api/cotacoes/[id]` consulta pelo identificador, somente se a cotação pertencer ao usuário.
- `GET /api/cotacoes/numero/[numero]` consulta pelo número sequencial, com a mesma restrição.
- `/proposta/{AAAAMMDD-NNNNNN}/{token}` exibe publicamente, sem login, o snapshot imutável do plano escolhido pelo vendedor. O código combina a data local de criação com o número; o token assinado impede acesso por tentativa de números sequenciais. Cotações sem plano escolhido não geram link público. O endpoint de confirmação devolve `link_publico` quando há plano selecionado.

Se a gravação falhar, a API informa que a cotação não foi persistida.

O contrato de cálculo segue o playbook: `data`, `base`, `uf`, `tipo`, `marca`, `modelo`, `ano_modelo`, `valor_fipe_centavos`, `plano`, `adicionais`, `adesoes` e `cupom_pct`.

A consulta do histórico lê o snapshot gravado e não executa o motor de novo.
