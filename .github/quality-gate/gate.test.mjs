import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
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
  assert.doesNotMatch(workflowText, /\$\{\{[^}]*\bsecrets\b|github\.token|pull_request_target/);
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

/** Roda os passos de auditoria do workflow contra um registro npm falso com um único aviso. */
async function runAudit(t, severity) {
  const dir = mkdtempSync(path.join(tmpdir(), "unidash-audit-"));
  const counts = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, [severity]: 1 };
  const advisory = {
    id: 1,
    title: "Aviso de teste",
    module_name: "probe",
    severity,
    vulnerable_versions: "<2.0.0",
    patched_versions: ">=2.0.0",
    url: "https://example.com/aviso",
    findings: [{ version: "1.0.0", paths: [".>probe"] }],
  };
  const server = createServer((_, response) => {
    response.setHeader("content-type", "application/json");
    response.end(
      JSON.stringify({
        actions: [],
        advisories: { 1: advisory },
        muted: [],
        metadata: { vulnerabilities: counts, dependencies: 1, totalDependencies: 1 },
      }),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const { packageManager, scripts } = JSON.parse(read("package.json"));
  writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "probe-root", packageManager, scripts, dependencies: { probe: "1.0.0" } }),
  );
  writeFileSync(path.join(dir, ".npmrc"), `registry=http://127.0.0.1:${server.address().port}/\n`);
  writeFileSync(
    path.join(dir, "pnpm-lock.yaml"),
    `lockfileVersion: '9.0'
importers:
  .:
    dependencies:
      probe:
        specifier: 1.0.0
        version: 1.0.0
packages:
  probe@1.0.0:
    resolution: {integrity: sha512-AAAA}
snapshots:
  probe@1.0.0: {}
`,
  );
  const steps = commandsOf(checks.audit).split("\n").filter((line) => line.startsWith("pnpm audit"));
  assert.equal(steps.length, 2);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(npm|pnpm)_/i.test(key)),
  );
  const results = [];
  for (const step of steps) {
    results.push(
      await new Promise((resolve) => {
        execFile("bash", ["-e", "-c", step], { cwd: dir, env }, (error, stdout, stderr) =>
          resolve({ code: error ? error.code : 0, output: stdout + stderr }),
        );
      }),
    );
  }
  return { list: results[0], block: results[1] };
}

test("GATE-14 uma vulnerabilidade crítica em produção reprova", async (t) => {
  const { block } = await runAudit(t, "critical");
  assert.notEqual(block.code, 0, block.output);
  assert.match(block.output, /Aviso de teste/);
});

test("GATE-15 vulnerabilidade alta, moderada ou baixa passa e aparece no log", async (t) => {
  for (const severity of ["high", "moderate", "low"]) {
    const { list, block } = await runAudit(t, severity);
    assert.equal(list.code, 0, list.output);
    assert.match(list.output, /Aviso de teste/);
    assert.match(list.output, new RegExp(severity));
    assert.equal(block.code, 0, block.output);
  }
});

/** Repositório temporário com um commit base e um commit de PR com o conteúdo dado. */
function runSecretScan(t, { before = "", content, range }) {
  const dir = mkdtempSync(path.join(tmpdir(), "unidash-secrets-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      "git",
      ["-c", "user.name=gate", "-c", "user.email=gate@example.com", "-c", "commit.gpgsign=false", ...args],
      { cwd: dir, encoding: "utf8" },
    ).trim();
  const commit = (file, text) => {
    writeFileSync(path.join(dir, file), text);
    git("add", "-A");
    git("commit", "-q", "-m", file);
    return git("rev-parse", "HEAD");
  };
  git("init", "-q");
  const base = commit("base.txt", `base\n${before}`);
  const head = commit("config.ts", content);
  const args = range ?? [base, head];
  const script = path.join(root, ".github/quality-gate/scan-secrets.sh");
  const { status, stdout, stderr } = spawnSync(script, args, { cwd: dir, encoding: "utf8" });
  return { code: status, output: stdout + stderr };
}

// Montado em tempo de execução para este arquivo não conter um segredo.
const secret = ["ghp", "R4nd0mT0k3nV4lu3F0rG4t3Pr0b3Xy7Zq9Lk"].join("_");

test("GATE-16 GATE-17 um segredo num commit do PR reprova, com o valor oculto no log", (t) => {
  const { code: status, output } = runSecretScan(t, { content: `const token = "${secret}";\n` });
  assert.equal(status, 1, output);
  assert.match(output, /config\.ts/);
  assert.match(output, /REDACTED/);
  assert.ok(!output.includes(secret), "o segredo apareceu no log");
});

test("GATE-16 só os commits do PR contam, e um intervalo inválido reprova", (t) => {
  const clean = runSecretScan(t, { before: `token = "${secret}"\n`, content: "export {};\n" });
  assert.equal(clean.code, 0, clean.output);
  const invalid = runSecretScan(t, { content: "export {};\n", range: ["deadbeef", "HEAD"] });
  assert.notEqual(invalid.code, 0);
  const empty = runSecretScan(t, { content: "export {};\n", range: ["HEAD", "HEAD"] });
  assert.notEqual(empty.code, 0);
});

test("GATE-16 o gate examina do commit base ao commit final do PR, com o histórico completo", () => {
  const [checkout, scan] = checks.secrets.steps;
  assert.equal(checkout.with["fetch-depth"], 0);
  assert.equal(scan.run, '.github/quality-gate/scan-secrets.sh "$BASE_SHA" "$HEAD_SHA"');
  assert.deepEqual(scan.env, {
    BASE_SHA: "${{ github.event.pull_request.base.sha }}",
    HEAD_SHA: "${{ github.event.pull_request.head.sha }}",
  });
});

test("GATE-18 o ruleset exige PR e Quality Gate em main e develop, sem aprovação nem bypass", () => {
  const ruleset = JSON.parse(read(".github/rulesets/quality-gate.json"));
  assert.equal(ruleset.enforcement, "active");
  assert.equal(ruleset.target, "branch");
  assert.deepEqual(ruleset.bypass_actors, []);
  assert.deepEqual(ruleset.conditions.ref_name, {
    include: ["refs/heads/main", "refs/heads/develop"],
    exclude: [],
  });
  const rules = Object.fromEntries(ruleset.rules.map((rule) => [rule.type, rule.parameters]));
  assert.equal(rules.pull_request.required_approving_review_count, 0);
  // 15368 é o GitHub Actions: outro app não consegue publicar um check com o mesmo nome.
  assert.deepEqual(rules.required_status_checks.required_status_checks, [
    { context: gate.name, integration_id: 15368 },
  ]);
});

test("GATE-19 o README documenta o comando que aplica o ruleset", () => {
  assert.match(
    read("README.md"),
    /gh api repos\/\{owner\}\/\{repo\}\/rulesets --method POST --input \.github\/rulesets\/quality-gate\.json/,
  );
});
