# Virelo Seguros — Motor de Cotações

A Virelo Seguros é uma associação de proteção veicular. O sistema apoia o trabalho comercial do vendedor: registrar o cliente e o veículo, cotar os planos, gravar a negociação e enviar ao cliente uma proposta com a marca da empresa.

O app publicado está em [https://motor-cotacoes-vert.vercel.app](https://motor-cotacoes-vert.vercel.app).

O passo a passo das telas está no [manual de cotação](MANUAL.md).

## Escopo

O fluxo cobre a venda do início ao acompanhamento:

1. O vendedor informa o cliente e o veículo.
2. O sistema compara os planos disponíveis, com mensalidade, adesão, participação e serviços.
3. O vendedor escolhe o plano, os adicionais, o cupom e, se quiser, outra adesão.
4. A cotação recebe um número e fica gravada como retrato. Uma mudança posterior na tabela preserva esse retrato.
5. Quando há plano escolhido, o sistema gera um link para o cliente.
6. A negociação entra no funil e pode mudar de etapa: Novo lead, Cotação, Em negociação, Venda ou Perdida.

Veículo fora da tabela também fica registrado, com o motivo, para o comercial acompanhar.

O vendedor usa o início, o funil, a nova simulação, os rascunhos e o histórico de propostas. O administrador faz o mesmo e também cuida da configuração: regionais, bases, serviços, adicionais, planos, tabelas de preço e usuários.

## URL própria para cotar

Para abrir a simulação direto, use:

**[https://motor-cotacoes-vert.vercel.app/negociacao](https://motor-cotacoes-vert.vercel.app/negociacao)**

Esse endereço facilita o uso no dia a dia. Com a sessão ativa, ele abre a nova simulação na hora. Quem ainda precisa se identificar informa e-mail e senha e, depois da entrada, chega à mesma tela.

O login em `/login` leva ao Início.

## Rotas

| Rota | Quem acessa | Para que serve |
| --- | --- | --- |
| `/login` | público | identificação do usuário |
| `/negociacao` | vendedor ou administrador | atalho da nova simulação |
| `/` | autenticado | resumo do dia e atalho para cotar |
| `/negociacoes/nova` | autenticado | nova simulação |
| `/negociacoes/funil` | autenticado | funil das negociações |
| `/negociacoes/rascunho` | autenticado | rascunhos salvos |
| `/cotacoes` | autenticado | histórico e propostas |
| `/cotacoes/numero/{número}` | autenticado | detalhe da cotação gravada |
| `/configuracao/regionais` | administrador | configuração do catálogo, começando pelas regionais |
| `/proposta/{código}/{token}` | cliente, pelo link enviado | proposta pública |

A proposta pública usa o endereço publicado, neste formato:

`https://motor-cotacoes-vert.vercel.app/proposta/{código}/{token}`

O cliente abre esse link no celular ou no computador e vê o plano escolhido, os valores gravados e a validade. Cotações gravadas com plano escolhido geram esse link. Na tela da cotação, **Copiar link público** copia o endereço completo.

## Funcionalidades adicionais

Além do fluxo principal, o sistema ajuda o vendedor a continuar o atendimento sem recomeçar o preenchimento.

- **Rascunhos.** Durante a simulação, **Salvar rascunho** guarda o cliente, o veículo e, se a comparação já tiver começado, o plano em escolha. Em **Rascunhos**, o vendedor retoma de onde parou ou remove o que não precisa mais. No funil, o cartão com rascunho mostra o selo correspondente e o atalho para continuar.
- **Busca de cliente.** Quem já foi atendido pode ser encontrado por nome, celular ou e-mail e reaproveitado na nova simulação.
- **FIPE.** Marca, modelo e ano podem ser digitados ou escolhidos na lista. O valor FIPE vem da consulta e também pode ser informado à mão quando a busca não responde.
- **Zero km.** Quando o ano da FIPE aparece como Zero km, a cotação usa o ano da data comercial e a tela avisa esse ano antes de comparar os planos.
- **Celular com máscara.** O telefone é preenchido no formato `(11) 99999-9999`.
- **Resumo do veículo.** Enquanto o formulário é preenchido, o resumo ao lado acompanha marca, modelo, valor FIPE, estado e base.
- **Funil.** Cada cartão muda de etapa pelo seletor. No computador, o cartão também pode ser arrastado.
- **Painel e filtros.** O Início mostra o resumo do dia e as últimas cotações, com filtro por região, marca e status. O histórico usa os mesmos recortes.
- **Proposta para o cliente.** Além do link, a tela interna oferece impressão ou PDF, e a proposta pública tem o botão **Baixar PDF**.

## Propostas futuras

Estas evoluções melhoram o fluxo comercial depois da cotação, com menos passo manual entre a proposta, o pagamento e o fechamento da venda.

- **Notificação via WhatsApp.** Enviar ao cliente o link da proposta e os avisos de validade direto no celular informado na negociação.
- **Endpoint para concluir a negociação.** Uma rota própria para marcar a venda ou o encerramento, com o resultado da negociação gravado de forma explícita.
- **Atualização automática do funil.** A alteração das cotas no funil passa a acontecer sozinha quando a negociação avança, é paga ou é concluída.
- **Gerenciamento de usuários.** Ampliar a tela de acessos para cadastrar, editar o perfil e desativar vendedores e administradores.
- **Gateway de pagamento.** Cobrar a adesão no fechamento, confirmar o pagamento e seguir a negociação até a etapa de venda.

## Segurança e autenticação

As telas internas pedem identificação. Quem ainda não entrou é levado ao login e, depois da entrada, volta ao destino pedido.

Cada perfil tem um alcance próprio. O vendedor e o administrador cotam, consultam o histórico das cotações que gravaram e acompanham o funil. A configuração fica com o administrador. O vendedor que abre uma rota de configuração volta ao Início.

A proposta é o documento enviado ao cliente. Ela abre pelo link, com código e token. O token faz parte do endereço e autoriza a abertura da proposta. O código combina a data da gravação com o número da cotação.

As chaves do banco ficam no servidor, nas variáveis de ambiente. O acesso ao catálogo e às cotações passa pela sessão do usuário.

## Acessos de teste

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Vendedor | `vendedor@virelo.test` | `password` |
| Administrador | `administrador@virelo.test` | `password` |

## Como abrir o projeto

```bash
npm install
npm run dev
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000).

Copie `.env.example` para `.env` e preencha as variáveis do servidor. O arquivo de exemplo indica o que cada uma faz.

Para conferir o cálculo:

```bash
npm test
```
