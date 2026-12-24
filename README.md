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

# 💬 Assistente do curso (LLM)

O botão suspenso **Assistente do curso**, presente em todas as telas da área logada, responde perguntas sobre o curso com base nos critérios do INEP e nos dados do sistema. O código calcula os fatos; o modelo de linguagem só escolhe o tema e escreve o texto. Nada fica gravado. Sem o modelo, o restante do sistema funciona normalmente e o assistente avisa que está indisponível.

1. Instale o [Ollama](https://ollama.com/download) e baixe o modelo:

```bash
ollama pull gemma4:e2b-it-qat
```

2. Confira as variáveis em `apps/api/.env`:

| Variável | Exemplo | Uso |
| --- | --- | --- |
| `LLM_PROVIDER` | `ollama` | Provedor do modelo. Por enquanto, só `ollama` |
| `LLM_BASE_URL` | `http://host.docker.internal:11434` | Endereço do Ollama visto pela API. Com a API fora do Docker, use `http://localhost:11434` |
| `LLM_MODEL` | `gemma4:e2b-it-qat` | Modelo usado |
| `LLM_TOOL_SELECTION` | `structured_output` | Como o modelo escolhe as tools: `structured_output` (JSON com schema) ou `function_calling` (tools nativas do Ollama). Ainda não afeta o chat da tela |
| `LLM_TIMEOUT_SECONDS` | `120` | Limite, em segundos, para responder uma pergunta inteira. De 5 a 600 |

### 📊 Comparar as formas de escolher as tools

Faz 80 perguntas às duas opções de `LLM_TOOL_SELECTION`, em 3 rodadas, com o banco e o modelo do `apps/api/.env`. Leva cerca de 3 horas, só lê o banco, e as respostas ficam fora do git. Na pasta `apps/api`:

```bash
export EVALUATION_ID=minha-avaliacao
pnpm evaluate:strategies run.step      # faz as perguntas; interrompido, continua de onde parou
pnpm evaluate:strategies judging.step  # prepara os textos e a amostra de 20 em sample.md
pnpm evaluate:strategies judge.step    # o Claude Code dá as notas, com a sua conta
# preencha sample.md com sim ou não
pnpm evaluate:strategies report.step   # escreve report.md
```

Tudo fica em `.specs/features/assistant-strategy-evaluation/runs/<EVALUATION_ID>/`. Para um ensaio curto, use `QUESTIONS=Q01,Q27 ROUNDS=1` no primeiro passo. Mudar `dataset.json` exige aprovar o gabarito de novo, em `approval.json`.

### 🐳 API no Docker

Dentro do container, `localhost` é o próprio container; por isso o exemplo usa `host.docker.internal`. Faça o Ollama escutar no endereço da rede do Docker (em geral `172.17.0.1`) com `sudo systemctl edit ollama`:

```ini
[Service]
Environment="OLLAMA_HOST=172.17.0.1:11434"
```

Depois rode `sudo systemctl restart ollama`. O Ollama não tem senha: evite `0.0.0.0`, que o expõe a toda a rede. Com esse ajuste, a linha de comando também precisa do endereço: `OLLAMA_HOST=172.17.0.1:11434 ollama pull gemma4:e2b-it-qat`.

Para usar outro provedor, implemente o contrato `LanguageModel` em `apps/api/src/infra/language-model/` e registre-o em `language-model.module.ts`.

---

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

---

# ✅ Quality Gate de Pull Request

Todo PR para `develop` ou `main` roda o workflow `.github/workflows/quality-gate.yml`. O check **Quality Gate** só fica verde quando todas as verificações passam:

| Verificação | Critério | Comando local |
| --- | --- | --- |
| Testes e cobertura | Testes unitários da API e do web passando, com 80% ou mais de linhas, statements, funções e branches | `pnpm test:cov` |
| Lint | Nenhum erro de ESLint (avisos não bloqueiam) | `pnpm lint` |
| Tipos | Nenhum erro de TypeScript | `pnpm check-types` |
| Build | `shared`, API e web compilando | `pnpm build` |
| Duplicação | No máximo 16% de linhas duplicadas, sem contar testes | `pnpm duplication` |
| Vulnerabilidades | Nenhuma vulnerabilidade crítica nas dependências de produção | `pnpm audit:prod` |
| Segredos | Nenhum segredo nos commits do PR | `.github/quality-gate/scan-secrets.sh origin/develop HEAD` (Linux x64) |

- Para corrigir o lint da API automaticamente, use `pnpm --filter @repo/api lint:fix`.
- O teto de duplicação fica em `.jscpd.json`. Reduza-o conforme o código for refatorado.
- Ao mudar o próprio gate, rode `pnpm test:gate` e `node --test .github/quality-gate/clean-checkout.test.mjs`.

### 🔒 Bloqueio do merge

O ruleset `.github/rulesets/quality-gate.json` exige PR e o check **Quality Gate** em `main` e `develop`, sem exceção para administradores. Aplique-o uma única vez, depois que o workflow estiver nas duas branches:

```bash
gh api repos/{owner}/{repo}/rulesets --method POST --input .github/rulesets/quality-gate.json
```
