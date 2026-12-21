import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
