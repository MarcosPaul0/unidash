# 🧭 Visão Geral do Sistema

O **UniDash** é um sistema web desenvolvido para apoiar a gestão acadêmica de cursos de graduação em instituições públicas.
Sua principal função é consolidar dados acadêmicos em dashboards interativos, permitindo visualizar indicadores institucionais, acompanhar o desempenho dos cursos e auxiliar na tomada de decisões estratégicas.

<br>

<a href="docs/deployment-diagrams/deployment-v1.png" style>
  <img src="docs/deployment-diagrams/deployment-v1.png" alt="Diagrama de Implantação" height="500px">
</a>

<br><br>

# 📚 Estrutura Geral do Projeto

O repositório é um monorepo gerenciado com **pnpm workspaces** e **Turborepo**.

```
/ (repo root)
├─ apps/
│  ├─ api/                    # API Rest (NestJS + Prisma)
│  └─ web/                    # Interface web (Next.js)
├─ packages/
│  ├─ shared/                 # Constantes, DTOs (schemas zod) e tipos de resposta usados pela API e pelo web
│  ├─ eslint-config/          # Configurações ESLint compartilhadas (nest, next, library)
│  └─ typescript-config/      # tsconfigs base compartilhados (nestjs, nextjs, library)
├─ docs/                      # Diagramas, documentação, modelos ER, etc.
├─ package.json               # Scripts da raiz (turbo)
├─ pnpm-workspace.yaml
└─ turbo.json
```

Os pacotes internos usam o escopo `@repo/*` (ex.: `@repo/shared`). No web, o alias `@unidash/*` continua apontando para `apps/web/src/*`.

### 🧰 Desenvolvimento local (sem Docker)

Requer **Node.js 22+** e **pnpm 10** (`corepack enable` instala a versão definida no `package.json`).

```bash
pnpm install          # instala tudo e gera o Prisma Client
pnpm dev              # sobe api + web (e o build em watch do @repo/shared)
pnpm dev:api          # apenas a API
pnpm dev:web          # apenas o web
pnpm build            # build de todos os pacotes
pnpm lint
pnpm test
pnpm check-types
```

Para rodar um comando em um pacote específico: `pnpm --filter @repo/api <script>`.

---

<br>

Antes de executar o projeto, certifique-se de ter instalado:

| Requisito             | Versão recomendada |
| --------------------- | ------------------ |
| 🐳 **Docker**         | 20+                |
| 📦 **Docker Compose** | 1.29+              |

<br><br>

# 🏗️ Executando o Backend

### 📁 1. Acesse a pasta da API

```bash
cd apps/api
```

### ⚙️ 2. Crie o arquivo `.env`

Antes de rodar o backend, é necessário criar um arquivo `.env` na pasta **apps/api**, usando como base o arquivo **`.env.example`**:

```bash
cp .env.example .env
```

Edite o `.env` conforme necessário (credenciais do banco, portas, configurações específicas etc.).

### ▶️ 3. Execute o Docker Compose

```bash
docker compose up --build
```

### 🔍 Observações

- O build usa a raiz do monorepo como contexto (para incluir `packages/` e o `pnpm-lock.yaml`); isso já está configurado no `docker-compose.yml`.
- O backend normalmente expõe a API em `http://localhost:3333`.
- O Docker Compose também sobe o container do banco PostgreSQL, garantindo que a aplicação tenha acesso ao ambiente completo.
- Após o build inicial, os próximos `up` serão significativamente mais rápidos.

<br><br>

# 🎨 Executando o Frontend

### 📁 1. Acesse a pasta do web

```bash
cd apps/web
```

### ⚙️ 2. Crie o arquivo `.env`

Assim como no backend, é necessário criar o arquivo `.env` baseado no **`.env.example`**:

```bash
cp .env.example .env
```

Edite o arquivo conforme suas configurações (por exemplo, a URL da API).

### ▶️ 3. Execute o Docker Compose

```bash
docker compose up --build
```

### 🔍 Observações

- O frontend estará disponível em `http://localhost:3000`.
- Após o build inicial, os próximos `up` serão significativamente mais rápidos.
