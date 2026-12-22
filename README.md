# B2C UNO — loja virtual e painel administrativo

Estrutura de loja virtual B2C com painel administrativo próprio e integração
com o UNO ERP. O mesmo código serve a mais de um cliente: cada loja é uma
instalação separada (seu domínio, seu banco, suas credenciais), com a marca e o
conteúdo trocados nos pontos listados em
[Adaptando para um novo cliente](#adaptando-para-um-novo-cliente).

- **Vitrine** (`/`) — catálogo com variações, busca, filtros, carrinho, checkout
  em 3 etapas com pagamento dentro da loja e área do cliente.
- **Painel** (`/admin`) — dashboard, produtos, variações, categorias, banners,
  pedidos, clientes, cupons, frete, carrinhos abandonados, usuários,
  integrações e configurações da loja.
- **API v1** (`/api/v1`) — por onde o ERP envia cadastro, estoque, preço e nota
  fiscal, e de onde lê os pedidos.

| Camada | Tecnologia |
|---|---|
| Front-end | React 19 · TypeScript · Vite 6 · Tailwind 4 |
| Back-end | Node.js 20+ · Express · TypeScript |
| Banco | MySQL 5.7+ / MariaDB 10.3+ |
| Hospedagem | Hostinger Business/Cloud/VPS (gerenciador de Node.js do hPanel) ou qualquer plataforma com Node |

Um único processo Node serve a vitrine compilada **e** a API: não há proxy, nem
Apache, nem `.htaccess`. Os cabeçalhos de segurança, o fallback de rota da SPA,
o cache dos assets e o gzip estão em `server/src/app.ts`, cada bloco com o
comentário do que ele reproduz.

> **Estado atual.** A primeira loja em produção sobre esta estrutura é a Quéops
> Pirâmides, e o código ainda carrega a marca dela em alguns pontos (textos,
> cores, semente do catálogo, alguns nomes internos). A seção
> [Adaptando para um novo cliente](#adaptando-para-um-novo-cliente) diz
> exatamente onde.

---

## O que a loja faz

| Área | Recursos |
|---|---|
| Catálogo | Categorias e subcategorias editáveis, grupos de variações (tamanho, cor, modelo), várias fotos por produto, busca sem acento em todo o catálogo |
| Vitrine | Banners da home gerenciados no painel, destaques e novidades, páginas legais, "loja fechada" com um clique |
| Venda | Cupons, desconto no Pix, parcelamento, prazo de fabricação por produto e venda sob encomenda (opcional) |
| Pagamento | Mercado Pago, cartão e Pix, sem sair da loja |
| Frete | Correios, Melhor Envio e Envia, com tabela própria como reserva |
| ERP | Cadastro, estoque, preço, categorias, fotos e NF-e pela API; campos travados no painel não são sobrescritos pelo ERP |
| Painel | Vários usuários, chaves de API, webhooks, carrinhos abandonados |

---

## Rodando localmente

**Pré-requisitos:** Node.js 20+ (22 recomendado) e MySQL/MariaDB.

```bash
# 1. Dependências
npm install

# 2. Banco de dados (use o nome que quiser; ele vai no .env)
mysql -u root -e "CREATE DATABASE loja CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

# 3. Variáveis de ambiente
cp .env.example .env
node -e "console.log('APP_KEY=' + require('crypto').randomBytes(32).toString('base64'))"
#   → cole no .env, junto com os dados do banco.
#     Em desenvolvimento: APP_ENV=development, SECURE_COOKIES=false, PUBLIC_DIR=dist

# 4. Catálogo inicial + tabelas + primeiro administrador
npm run seed:catalogo
npm run migrar -- --admin-email=voce@exemplo.com --admin-pass='UmaSenhaBemForte' --demo

# 5. Suba os dois servidores (em terminais separados)
npm run dev:api     # API Node em http://127.0.0.1:8080, com recarga automática
npm run dev         # Vite em http://localhost:3000 (faz proxy de /api)
```

Loja em <http://localhost:3000> · painel em <http://localhost:3000/admin>.

Para ver como fica em produção — um processo só, servindo tudo:

```bash
npm run preview     # build do front + build do servidor + sobe em :8080
```

> A flag `--demo` cria 140 pedidos fictícios para o dashboard ter histórico.
> **Não use em produção.**

O banco se atualiza sozinho: a cada subida o servidor compara as tabelas com
`server/db/schema.sql` e cria o que falta (tabela, coluna, índice). A migração
só acrescenta, nunca apaga. Para desfazer uma mudança de esquema há um arquivo
por versão em `server/db/rollback/`, para rodar à mão e com backup feito.

---

## Adaptando para um novo cliente

Cada cliente é uma **instalação própria**: um clone do repositório, um banco,
um `.env` e um domínio. Não há multi-loja no mesmo processo.

### 1. O que se configura sem tocar no código

| Onde | O que |
|---|---|
| `.env` | Banco, `APP_KEY`, domínio, ambiente. Modelo em `.env.example` |
| Painel → Configurações | Nome da loja, desconto do Pix, loja aberta/fechada, venda sob encomenda |
| Painel → Integrações | Mercado Pago, Correios, Melhor Envio, Envia, WhatsApp, chaves de API e webhooks. As credenciais ficam cifradas no banco |
| Painel → Banners | Slides do topo, banners laterais e banner promocional |
| Painel → Produtos, Variações, Categorias | Todo o catálogo, à mão ou vindo do ERP |
| Painel → Frete, Cupons, Usuários | Regras de frete e frete grátis, cupons e quem acessa |

### 2. O que hoje ainda se troca no código

Estes pontos trazem a marca da primeira loja. Para um cliente novo, edite-os
antes do primeiro build:

| Arquivo | O que tem |
|---|---|
| `src/config.ts` | Telefone, WhatsApp, e-mail, horário, endereço, razão social, CNPJ e número de parcelas |
| `index.html` | Título, descrição, `canonical` e metadados de compartilhamento (domínio incluído) |
| `src/index.css` | Paleta da marca (`--color-brand-*`) e fontes |
| `src/assets/` e `public/favicon.svg` | Logotipo (versão normal e branca) e favicon |
| `src/content.ts` | Textos institucionais: categorias em destaque, "nossa história" |
| `src/components/TrustBar.tsx` e `ValueProps.tsx` | Os quatro selos da home e a área de diferenciais |
| `src/legal.ts` | Política de troca, privacidade e termos. **Texto jurídico: quem define é o cliente** |
| `src/banners.ts` e `server/src/banners.ts` | Banners padrão, usados até o painel gravar os do cliente |
| `server/src/store.ts` (`DEFAULT_SETTINGS`) | Nome da loja e regras comerciais iniciais, usados até o painel gravar as do cliente |
| `src/data.ts` | Semente do catálogo, só para a carga inicial. Com ERP, pode ficar vazia |
| `public/robots.txt` e `scripts/gerar-sitemap.mjs` | Domínio do sitemap |
| `package.json` | `name` e `description` do pacote |

Identificadores internos que não aparecem para o cliente final e **podem ficar
como estão**, mas convém conhecer:

- número de pedido com prefixo `QP-` (`server/src/routes/public.ts`);
- chaves de API com prefixo `qp_live_` (`server/src/routes/admin.ts`);
- chave do carrinho no navegador, `queops_cart_v1` (`src/cart/storage.ts`).

Trocar o prefixo do pedido ou da chave de API depois que a loja está no ar
invalida o que já foi emitido. Decida antes de publicar.

### 3. Roteiro

```bash
# clone para a pasta do cliente e aponte para o repositório dele
git clone https://github.com/uno-solucoes/b2c-uno.git loja-do-cliente
cd loja-do-cliente

# edite os arquivos da tabela acima, então:
npm install
npm run lint          # tipos do front e do servidor
npm run teste         # regras de preço, pagamento, ERP
npm run build
npm run empacotar     # monta deploy/, o pacote que vai para o servidor
```

Depois, o passo a passo de servidor está em [DEPLOY.md](DEPLOY.md).

Para achar o que ainda cita a marca anterior:

```bash
grep -rIil "quéops\|queops" --exclude-dir={node_modules,deploy,.git,dist,.build} .
```

Boa parte do que esse comando lista são testes e comentários, que não chegam
ao cliente.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento do front (porta 3000) |
| `npm run dev:api` | API Node local com recarga automática (porta 8080) |
| `npm run build` | Build completo: front em `dist/` **e** servidor em `.build/` |
| `npm run build:front` | Só o front |
| `npm run build:server` | Só o servidor (`app.js`, `migrate.js`, `diagnostico.js`) |
| `npm start` | Sobe o pacote de produção versionado (`server.js` → `deploy/app.js`) — é o que o hPanel executa |
| `npm run start:build` | Sobe o que o `npm run build` acabou de gerar (`.build/app.js` + `dist/`) |
| `npm run preview` | `build` + `start`, como em produção |
| `npm run lint` | Checagem de tipos do front e do servidor |
| `npm run migrar` | Cria/atualiza as tabelas e carrega o catálogo |
| `npm run seed:catalogo` | Gera `server/db/catalog.json` a partir de `src/data.ts` |
| `npm run sync:midia` | Baixa imagens de produtos e banners para `public/` |
| `npm run gerar:sitemap` | Gera `public/sitemap.xml` a partir do catálogo |
| `npm run empacotar` | Monta a pasta `deploy/` pronta para subir |
| `npm run diagnostico` | Confere ambiente, banco, tabelas e catálogo |
| `npm run zerar` | Esvazia catálogo, pedidos e clientes (simula por padrão) |
| `npm run teste` | Testes unitários (`node --test`, sem banco) |
| `npm run teste:pagamento` | Travas de pagamento contra um MySQL de verdade |
| `npm run teste:cobranca` | Checkout pela HTTP: nenhum pedido sem cobrança |
| `npm run teste:notas` | Notas fiscais (NF-e): upload do ERP e acesso do cliente |
| `npm run teste:parados` | Produtos fora da vitrine: por que cada um está parado |
| `npm run teste:variacoes` | Variações: o grupo morre na vitrine e não entra no pedido |
| `npm run teste:envia` | Envia: tradução da cotação e as travas da etiqueta |
| `npm run teste:e2e` | Testes de ponta a ponta no navegador (Playwright) |

Os demais `teste:*` estão no `package.json`, um por área, e
[`tests/README.md`](tests/README.md) explica como rodá-los.

---

## API (v1) e integração com o ERP

Para o UNO ERP e automações (n8n, Make, Zapier). Gere uma chave em
**Painel → Integrações → API** e envie no header:

```bash
curl -H "Authorization: Bearer qp_live_..." \
     https://DOMINIO-DA-LOJA/api/v1/products
```

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/v1/products` | Catálogo |
| GET | `/api/v1/products/:id` | Um produto |
| PUT | `/api/v1/products/:id` | Cria ou atualiza o cadastro de um produto |
| POST | `/api/v1/products/batch` | O mesmo, em lote |
| POST | `/api/v1/products/:id/imagem` | Envia a foto do produto |
| PATCH | `/api/v1/products/:id/stock` | Sincroniza estoque |
| GET · PUT | `/api/v1/categories`, `/api/v1/categories/:code` | Árvore de categorias do ERP |
| PUT | `/api/v1/categories/:code/link` | Amarra uma categoria do ERP a uma da loja |
| GET | `/api/v1/orders?status=&since=` | Pedidos |
| GET | `/api/v1/orders/:id` | Um pedido |
| PATCH | `/api/v1/orders/:id` | Muda o status |
| POST | `/api/v1/orders/:id/invoices` | Envia a NF-e (XML + DANFE) — `multipart/form-data` |
| PATCH | `/api/v1/orders/:id/invoices/:key` | Cancela uma nota |
| GET | `/api/v1/invoices/:token.xml\|.pdf` | Baixa o arquivo (confere quem pede) |
| GET | `/api/v1/customers` | Clientes |

O servidor guarda apenas o hash do token: ele aparece uma única vez, na
criação. Webhooks (`order.created`, `order.status_changed`) são configurados na
mesma tela.

**Quem manda em cada campo.** O ERP é a fonte do cadastro, mas a lojista pode
assumir um campo no painel: editar e salvar, ou fechar o cadeado ao lado do
campo, trava aquele campo naquele produto, e o que o ERP enviar para ele passa a
ser ignorado (a resposta da API lista o campo em `ignored`). Soltar a trava é no
mesmo lugar, ou em massa em Produtos → Travas do ERP.

O contrato completo, campo a campo, com exemplos e a matriz de responsabilidade,
está no manual em PDF na raiz do repositório. Ele é gerado por
`scripts/manual-uno.py`: ao mudar a API, edite o script e gere o PDF de novo.

---

## Pagamentos (Mercado Pago)

Cartão e Pix são pagos **dentro da loja**, sem redirecionar o cliente. Como as
credenciais são cadastradas em Painel → Integrações (cifradas no banco), a
lojista troca a conta do Mercado Pago sozinha, sem mexer no servidor.

Quatro regras que o código impõe — e que os testes provam:

1. **Sem cobrança não existe pedido.** `POST /api/orders` recusa com 503 antes de
   gravar qualquer coisa quando não há meio de pagamento ligado. A tela nunca diz
   "Total pago" para um pedido que ninguém pagou.
2. **O valor nunca vem do navegador.** A cobrança usa o total recalculado pelo
   servidor dentro da transação, a partir dos preços do banco.
3. **O status é consultado, não acreditado.** O webhook diz apenas "o pedido X
   mudou"; o status verdadeiro vem de uma consulta autenticada à API. A
   assinatura (`x-signature`) é conferida à parte, e sem a chave secreta
   cadastrada nenhum aviso é aceito.
4. **Estoque volta uma vez só.** Recusa, expiração e falha de comunicação
   devolvem as peças à prateleira; avisos repetidos ou simultâneos não inflam o
   estoque (trava `stock_restored` + `FOR UPDATE`).

O cartão é digitado num formulário do Mercado Pago embutido na página (Bricks):
os números não passam pelo nosso JavaScript nem pelo nosso servidor — o que
chega aqui é um token de uso único. É isso que mantém a loja fora do escopo de
PCI-DSS.

Como ligar: [`DEPLOY.md` § 9](DEPLOY.md). Como testar, com os cartões que forçam
aprovação e recusa: [`tests/README.md`](tests/README.md).

---

## Estoque, fabricação e encomenda

- O estoque só baixa quando o pedido é criado. Carrinho, mesmo abandonado, não
  reserva nada.
- Cada produto pode ter um **prazo de fabricação**, em dias úteis, somado ao
  prazo do frete em tudo que o cliente lê.
- Com a **venda sob encomenda** ligada (Configurações), produto com prazo de
  fabricação continua à venda sem saldo: havendo estoque para a quantidade
  pedida, sai como pronta entrega; passando do estoque, o pedido inteiro leva o
  prazo. Desligada, que é o padrão, sem saldo o produto fica indisponível.

As regras estão em `server/src/fabricacao.ts` e `server/src/pricing.ts`.

---

## Estrutura

```
server/
  src/
    index.ts         entrada: valida o ambiente, testa o banco e sobe o servidor
    app.ts           Express: rotas, headers de segurança, estáticos, SPA, erros
    config.ts        variáveis de ambiente (e a validação delas)
    db.ts            pool do MySQL + helpers all/one/run/transaction
    schema.ts        atualização automática do banco na subida
    session.ts       sessão em cookie httpOnly, com estado no MySQL
    auth.ts          CSRF, bcrypt, limite de tentativas, chaves de API
    pricing.ts       frete, cupom e desconto Pix — as regras de dinheiro
    fabricacao.ts    prazo de fabricação e venda sob encomenda
    store.ts         configurações da loja e conversão banco → front
    variacoes.ts     grupos de variações
    banners.ts       banners da home
    erp-produtos.ts  cadastro vindo do ERP e travas de campo
    erp-categorias.ts categorias do ERP e da loja
    correios.ts · melhorenvio.ts · envia.ts   cotação e etiqueta
    payments/        Mercado Pago, pedidos e devolução de estoque
    notas.ts         notas fiscais (XML e DANFE)
    crypto.ts        AES-256-GCM das credenciais de integração
    providers.ts     handshake com os provedores + proteção contra SSRF
    routes/          público, conta do cliente, painel, API v1
    migrate.ts       instalador do banco (linha de comando)
    diagnostico.ts   checagem da instalação, para rodar no servidor
  db/
    schema.sql       esquema do MySQL
    rollback/        um SQL por mudança de esquema, para desfazer à mão
    catalog.json     catálogo para a carga inicial
  tests/             testes unitários do servidor
src/
  api/client.ts      cliente HTTP (CSRF + sessão)
  catalog/           catálogo da vitrine, vindo da API
  admin/             painel administrativo
  components/        telas da loja
  config.ts          dados de contato e cadastro da loja
  content.ts · legal.ts   textos institucionais e documentos legais
  data.ts            SEMENTE do catálogo (só para a carga inicial)
scripts/             build do servidor, empacotamento, catálogo, imagens, manual
tests/               testes com banco e de ponta a ponta
deploy/              pacote de produção, gerado e versionado (ver Deploy)
public/              estáticos servidos como estão (favicon, robots, sitemap)
```

**Onde ficam as regras de negócio:** frete, cupom e desconto do Pix vivem em
`server/src/pricing.ts`. O navegador nunca informa preço — manda apenas
`{productId, quantity}`, e o servidor calcula tudo a partir do banco. A mesma
função alimenta a prévia do checkout e a gravação do pedido, esta última dentro
da transação que baixa o estoque.

---

## Segurança

- Senhas em bcrypt (custo 12); sessão em cookie `httpOnly` + `SameSite=Lax`,
  com o estado no MySQL e o identificador trocado a cada login.
- Token CSRF exigido em toda requisição que altera dados.
- Bloqueio após 8 tentativas de login erradas em 15 minutos (por e-mail e por IP).
- Credenciais de integrações cifradas com AES-256-GCM no banco e **nunca**
  enviadas ao navegador — o handshake com cada provedor acontece no servidor.
- Todas as consultas usam prepared statements com parâmetros.
- CSP restritiva; `frame-ancestors` e HSTS enviados como header pelo Express.
- URLs de ERP e webhook são recusadas quando apontam para endereços internos
  (loopback, redes privadas, metadados de nuvem) — evita usar o painel para
  varrer a rede do servidor.
- Fora do repositório, sempre: `.env`, as imagens enviadas pelo painel
  (`midia/`) e as notas fiscais (`notas/`), que trazem CPF e endereço do
  comprador.

**Limitação conhecida:** não há envio de e-mail, então não existe "esqueci minha
senha" nem confirmação de cadastro. Por isso, um e-mail que já comprou como
visitante não pode criar senha sozinho (seria uma forma de assumir a conta
alheia) — o acesso precisa ser liberado manualmente. Ligar um serviço de e-mail
transacional é o próximo passo natural.

---

## Deploy

Veja [DEPLOY.md](DEPLOY.md) para a Hostinger, passo a passo.

**O pacote `deploy/` é versionado de propósito.** O deploy por Git do hPanel só
faz `git clone`, sem build no servidor. Por isso, a cada publicação:

```bash
npm run build && npm run empacotar
git add deploy && git commit -m "deploy/: regera o pacote"
git push
```

e então, no hPanel: **Avançado → GIT → Deploy** e **Avançado → Node.js →
Restart**. O Restart é o que aplica mudanças de banco.

**Em qualquer plataforma que faça build a partir do Git** (Render, Railway,
Coolify, Dokku, Docker…), a sequência convencional já funciona sem configuração
extra:

```bash
npm install
npm run build         # front → dist/  +  servidor → .build/
npm run start:build   # roda o que o build acabou de gerar
```

Duas coisas foram feitas para que isso valha:

- `npm run build` compila o **front e o servidor**. A pasta `.build/` não é
  versionada (é artefato), então um `start` logo depois do clone não encontraria
  o `app.js` — e o erro apareceria como se fosse do código.
- A pasta da vitrine é **detectada**: `public/` no pacote de deploy, `dist/`
  quando se roda o projeto inteiro. `PUBLIC_DIR` continua existindo e tem
  precedência, mas não é mais obrigatório. Errar essa pasta dava página em
  branco sem nenhuma mensagem.

O que a plataforma precisa: Node 20+, as variáveis do `.env.example` e instalar
as `devDependencies` no build (o padrão da maioria).

---

## Histórico: de PHP para Node

A primeira versão do back-end era PHP 8 puro, escolhido para rodar em qualquer
plano compartilhado. Com um plano que tem o gerenciador de Node.js, o back-end
foi reescrito em Node/Express mantendo **o mesmo contrato de API e o mesmo
esquema de banco** — o front-end não mudou uma linha.

A equivalência foi verificada com `tests/paridade-php-node.mjs`, que aponta as
duas implementações para o mesmo banco e compara as respostas campo por campo,
e rodando as suítes de ponta a ponta sem alteração contra o servidor Node.
