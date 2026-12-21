import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const workflowText = read(".github/workflows/quality-gate.yml");
const workflow = parse(workflowText);
const { "quality-gate": gate, ...checks } = workflow.jobs;

const commandsOf = (job) => job.steps.map((step) => step.run ?? "").join("\n");

function runGate(results) {
  const needs = Object.fromEntries(
    Object.entries(results).map(([job, result]) => [job, { result, outputs: {} }]),
  );
  return spawnSync("bash", ["-e", "-c", commandsOf(gate)], {
    env: { ...process.env, NEEDS: JSON.stringify(needs) },
    encoding: "utf8",
  }).status;
}

test("GATE-01 roda em todo PR para develop e main, sem filtro de caminho", () => {
  assert.deepEqual(workflow.on, { pull_request: { branches: ["develop", "main"] } });
});

test("GATE-02 cancela a execução anterior do mesmo PR", () => {
  assert.deepEqual(workflow.concurrency, {
    group: "quality-gate-${{ github.event.pull_request.number }}",
    "cancel-in-progress": true,
  });
});

test("GATE-03 Quality Gate depende de todas as verificações e roda sempre", () => {
  assert.equal(gate.name, "Quality Gate");
  assert.equal(gate.if, "always()");
  assert.deepEqual([...gate.needs].sort(), Object.keys(checks).sort());
  assert.doesNotMatch(workflowText, /continue-on-error/);
  for (const [name, job] of Object.entries(checks)) {
    assert.equal(job.if, undefined, `${name} não pode ser condicional`);
  }
});

test("GATE-03 Quality Gate só passa com todas as verificações em sucesso", () => {
  assert.equal(runGate({ a: "success", b: "success" }), 0);
  for (const result of ["failure", "cancelled", "skipped"]) {
    assert.notEqual(runGate({ a: "success", b: result }), 0, result);
  }
  assert.notEqual(runGate({}), 0, "sem verificações");
});

test("GATE-04 usa só leitura de contents e nenhum segredo", () => {
  assert.deepEqual(workflow.permissions, { contents: "read" });
  for (const job of Object.values(workflow.jobs)) assert.equal(job.permissions, undefined);
  assert.doesNotMatch(workflowText, /secrets\s*[.[]|github\.token|pull_request_target/);
});

test("GATE-05 GATE-06 o job de testes roda a suíte com cobertura de API e web", () => {
  assert.match(commandsOf(checks.tests), /^pnpm test:cov$/m);
  assert.equal(JSON.parse(read("package.json")).scripts["test:cov"], "turbo run test:cov");
  for (const app of ["api", "web"]) {
    const { scripts } = JSON.parse(read(`apps/${app}/package.json`));
    assert.equal(scripts["test:cov"], "vitest run --coverage");
  }
});

test("GATE-06 os limites de cobertura de API e web são 80 nas quatro métricas", () => {
  for (const app of ["api", "web"]) {
    const config = read(`apps/${app}/vitest.config.mts`);
    for (const metric of ["lines", "statements", "functions", "branches"]) {
      assert.match(config, new RegExp(`\\b${metric}: 80,`), `${app} ${metric}`);
    }
  }
});

test("GATE-07 GATE-08 o gate roda build e check-types da raiz", () => {
  assert.match(commandsOf(checks.build), /^pnpm build$/m);
  assert.match(commandsOf(checks["check-types"]), /^pnpm check-types$/m);
});

test("GATE-09 GATE-10 o gate roda o lint da raiz, sem --fix em nenhum pacote", () => {
  assert.match(commandsOf(checks.lint), /^pnpm lint$/m);
  for (const pkg of ["apps/api", "apps/web", "packages/shared"]) {
    const { lint } = JSON.parse(read(`${pkg}/package.json`)).scripts;
    assert.match(lint, /^eslint /, pkg);
    assert.doesNotMatch(lint, /--fix/, pkg);
  }
});

/** Roda `pnpm duplication` com a configuração do repositório sobre os arquivos dados. */
function runDuplication(t, files) {
  const dir = mkdtempSync(path.join(tmpdir(), "unidash-jscpd-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(path.join(root, ".jscpd.json"), path.join(dir, ".jscpd.json"));
  for (const src of ["apps/api/src", "apps/web/src", "packages/shared/src"]) {
    mkdirSync(path.join(dir, src), { recursive: true });
  }
  for (const [file, content] of Object.entries(files)) writeFileSync(path.join(dir, file), content);
  const { duplication } = JSON.parse(read("package.json")).scripts;
  const result = spawnSync(path.join(root, "node_modules/.bin", duplication), {
    cwd: dir,
    encoding: "utf8",
  });
  return { code: result.status, output: result.stdout + result.stderr };
}

/** `lines` linhas de código sem repetição entre prefixos diferentes. */
const code = (prefix, lines) =>
  Array.from({ length: lines }, (_, i) => `export const ${prefix}${i} = ${prefix}Fn${i}(${i});`).join("\n") + "\n";

test("GATE-12 duplicação acima de 16% reprova, em qualquer um dos três pacotes", (t) => {
  for (const other of ["apps/web/src", "packages/shared/src", "apps/api/src"]) {
    // 20 linhas repetidas em 100: 20%.
    const { code: status, output } = runDuplication(t, {
      "apps/api/src/a.ts": code("shared", 20) + code("a", 30),
      [`${other}/b.ts`]: code("shared", 20) + code("b", 30),
    });
    assert.notEqual(status, 0, output);
    assert.match(output, /threshold/i);
  }
});

test("GATE-12 duplicação de até 16% passa, e arquivos de teste não contam", (t) => {
  // 15 linhas repetidas em 100: 15%.
  const below = runDuplication(t, {
    "apps/api/src/a.ts": code("shared", 15) + code("a", 35),
    "apps/web/src/b.ts": code("shared", 15) + code("b", 35),
  });
  assert.equal(below.code, 0, below.output);
  assert.match(below.output, /1[0-6](\.\d+)?%/);

  const onlyTests = runDuplication(t, {
    "apps/api/src/a.ts": code("a", 50),
    "apps/api/src/a.spec.ts": code("same", 50),
    "apps/api/src/b.e2e-spec.ts": code("same", 50),
    "apps/web/src/c.spec.tsx": code("same", 50),
  });
  assert.equal(onlyTests.code, 0, onlyTests.output);
});

test("GATE-13 o PR e a máquina local usam o mesmo comando, teto e escopo", () => {
  assert.match(commandsOf(checks.duplication), /^pnpm duplication$/m);
  assert.equal(JSON.parse(read("package.json")).scripts.duplication, "jscpd");
  const config = JSON.parse(read(".jscpd.json"));
  assert.equal(config.threshold, 16);
  assert.deepEqual(config.path, ["apps/api/src", "apps/web/src", "packages/shared/src"]);
});
