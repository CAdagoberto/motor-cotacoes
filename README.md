# Motor de Cotações — Virelo Seguros

Sistema fictício de cotação de proteção veicular da Virelo Seguros. O núcleo calcula a cotação; a persistência grava um snapshot imutável e o histórico consulta esse retrato sem recalcular o motor.

## Como rodar

```bash
npm install
npm run dev
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

Copie `.env.example` para `.env`. O app, no local e na Vercel, lê só estes nomes, todos no servidor:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

Na Vercel, cadastre as três em **Settings → Environment Variables**, no ambiente **Production**, sem o prefixo `NEXT_PUBLIC_`. As três podem ficar como **Sensitive**. Depois disso, faça um **Redeploy**.

`DIRECT_URL` e `DATABASE_URL` servem apenas aos scripts de schema e carga nesta máquina. O site publicado não as usa.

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

A tela `/login` autentica o usuário. Sem sessão, gravar cotação e consultar histórico retornam 401.

A URL alternativa `/negociacao` abre a simulação direto. Sem sessão, ela pede e-mail e senha e, depois da identificação, leva à nova simulação.

Usuários de teste:

- Vendedor: `vendedor@virelo.test` / `password`
- Administrador: `administrador@virelo.test` / `password`

O vendedor emite cotações e acompanha o funil. A configuração do catálogo fica restrita ao administrador.

## API

- `POST /api/auth/login` inicia a sessão.
- `POST /api/auth/logout` encerra a sessão.
- `GET /api/auth/session` devolve o usuário autenticado.
- `GET /api/clientes?q=...` busca clientes do usuário por nome, celular ou e-mail.
- `POST /api/negociacoes` cria um lead; `PATCH /api/negociacoes/[id]` atualiza um lead ainda sem cotação.
- `PATCH /api/negociacoes/[id]/etapa` move uma negociação entre Novo lead, Cotação, Em negociação, Venda e Perdida.
- `POST /api/cotacoes` calcula a cotação em memória.
- `POST /api/cotacoes/confirmar` calcula e grava o snapshot, vinculando-o a `cliente_id` e `negociacao_id`. Exige usuário autenticado. Aceita `Idempotency-Key` ou `chave_idempotencia`.
- `GET /api/cotacoes` lista o histórico do usuário autenticado. Filtros: `status`, `motivo`, `de`, `ate`, `data_inicial`, `data_final`, `pagina`, `limite`.
- `GET /api/cotacoes/[id]` consulta pelo identificador, somente se a cotação pertencer ao usuário.
- `GET /api/cotacoes/numero/[numero]` consulta pelo número sequencial, com a mesma restrição.
- `/proposta/{AAAAMMDD-NNNNNN}/{token}` exibe publicamente, sem login, o snapshot imutável do plano escolhido pelo vendedor. O código combina a data local de criação com o número; o token assinado impede acesso por tentativa de números sequenciais. Cotações sem plano escolhido não geram link público. O endpoint de confirmação devolve `link_publico` quando há plano selecionado. Na tela, o link para copiar usa o endereço publicado `https://motor-cotacoes-vert.vercel.app/proposta/{AAAAMMDD-NNNNNN}/{token}`.

Se a gravação falhar, a API informa que a cotação não foi persistida.

O contrato de cálculo segue o playbook: `data`, `base`, `uf`, `tipo`, `marca`, `modelo`, `placa`, `ano_modelo`, `valor_fipe_centavos`, `plano`, `adicionais`, `adesoes` e `cupom_pct`. A placa e o ano-modelo são obrigatórios ao criar/confirmar uma negociação; cálculos isolados continuam aceitando entradas antigas sem esses campos.

A consulta do histórico lê o snapshot gravado e não executa o motor de novo.

Para habilitar cadastro de clientes e etapas persistidas, aplique também `supabase/migrations/202612160007_clientes_funil.sql`. Para salvar a configuração editável, aplique `supabase/migrations/202612170001_configuracao_editavel.sql`.
