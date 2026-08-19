# Mari Boutique Sync

Sistema interno que roda **em paralelo** ao ERP SISloja da Mari Boutique, fechando duas lacunas da integração dele com a Nuvemshop:

1. Venda física no PDV não dá baixa automática no estoque do site — este sistema compara o estoque físico importado com o estoque exibido na Nuvemshop e permite forçar a atualização via API.
2. Fotos de produtos não sincronizam corretamente — este sistema compara as fotos importadas com as fotos atuais no site e permite reenviá-las via API.

Não substitui o SISloja nem a integração existente dele com a Nuvemshop.

## Stack

- Next.js 14 (App Router) + TypeScript, React e API routes no mesmo projeto
- PostgreSQL + Prisma ORM
- NextAuth (Credentials) com dois perfis: **Administrador** e **Operador**
- Tailwind CSS (paleta terracota / coral / creme / preto)
- Nuvemshop (Tiendanube) REST API v1, OAuth2

## Pré-requisitos

- Node.js 20+ e npm
- Um banco PostgreSQL (local, ou gratuito no [Neon](https://neon.tech) / [Supabase](https://supabase.com))

## Configuração local

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL, NEXTAUTH_SECRET, etc.
npx prisma migrate dev --name init
npm run seed                  # cria o usuário Administrador inicial
npm run dev
```

Gere um `NEXTAUTH_SECRET` com `openssl rand -base64 32`.

O seed cria (ou usa as variáveis `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` do `.env.local`):

- **email:** `admin@mariboutiq.com.br`
- **senha:** `TrocarSenha123!`

Troque a senha assim que possível (tela Configurações → Usuários → Redefinir senha).

### Dados fictícios para demonstração

Para ver as telas populadas (estoque, fotos, histórico, alertas) sem precisar importar planilha real nem conectar a Nuvemshop ainda:

```bash
npm run seed:demo         # cria ~14 produtos fictícios, logs e alertas de exemplo
npm run seed:demo:clear   # remove tudo isso quando for conectar os dados reais
```

`seed:demo:clear` não mexe em usuários nem numa conexão real com a Nuvemshop já configurada.

## Conectar a Nuvemshop

1. Crie um app no [Partner Portal da Nuvemshop](https://partners.nuvemshop.com.br) (ou dev.nuvemshop.com.br) e anote `Client ID` e `Client Secret`.
2. Configure a **Callback URL** do app como `<sua-url>/api/nuvemshop/oauth/callback`.
3. Preencha `NUVEMSHOP_CLIENT_ID` e `NUVEMSHOP_CLIENT_SECRET` no `.env.local`/variáveis de ambiente do deploy.
4. Logado como Administrador, vá em **Configurações** e clique em "Conectar com a Nuvemshop".

## Importação de estoque físico e fotos (camada desacoplada)

A API do SISloja ainda não foi confirmada com o suporte deles, então a importação hoje é manual, por planilha CSV/Excel, nas telas **Sincronização de Estoque** e **Sincronização de Fotos**:

- **Estoque:** colunas `sku`, `nome` (ou `produto`), `quantidade` (ou `estoque`), `categoria`, `classificacao`.
- **Fotos:** colunas `sku` e `foto`/`url` (link público da imagem).

A lógica de importação vive em [src/lib/import](src/lib/import) atrás das interfaces `StockDataSource` / `PhotoDataSource` ([types.ts](src/lib/import/types.ts)). Quando a API do SISloja estiver disponível, basta criar uma nova classe implementando essas interfaces (ex. `SislojaApiStockSource`) e trocar a fonte usada em [importService.ts](src/lib/import/importService.ts) — sem mexer no banco, nas telas ou no restante do sistema.

## Regra de negócio: produtos elegíveis para sincronização

Só entram na comparação de estoque/fotos os produtos marcados como **ativos** na Nuvemshop, com **categoria** e **classificação** preenchidas (ver [src/lib/nuvemshop/sync.ts](src/lib/nuvemshop/sync.ts)). Como a Nuvemshop não tem um campo nativo de "classificação", esta integração usa a primeira tag do produto para esse papel — ajuste esse mapeamento em `upsertProductCache` se a convenção da loja for outra.

Produtos do estoque físico que nunca foram ativados no site (ou estão incompletos na Nuvemshop) aparecem separadamente na aba "Não ativados no site", sem serem tratados como erro.

## Deploy

- **App:** [Vercel](https://vercel.com) — importe o repositório, configure as variáveis de ambiente (mesmas do `.env.example`) e rode `npx prisma migrate deploy` (pode ser um passo do build ou rodado manualmente apontando para o banco de produção).
- **Banco:** [Neon](https://neon.tech) ou [Supabase](https://supabase.com), plano gratuito — use a connection string com `sslmode=require` em `DATABASE_URL`.

## Estrutura

```
prisma/schema.prisma        modelo de dados (usuários, estoque físico, cache Nuvemshop, logs, alertas)
src/lib/auth.ts              NextAuth (Credentials) + perfis Admin/Operador
src/lib/rbac.ts               helpers de autorização usados nas API routes
src/lib/import/               camada de importação desacoplada (CSV/Excel hoje, API SISloja no futuro)
src/lib/nuvemshop/            OAuth2, cliente REST e regras de comparação/sincronização
src/app/(app)/                 telas autenticadas (dashboard, estoque, fotos, histórico, alertas, configurações)
src/app/api/                  API routes (import, nuvemshop, alerts, users, settings)
```
