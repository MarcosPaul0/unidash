// Roda os comandos do gate numa cópia limpa do repositório, sem dist/, .env nem caches locais.
// Uso local: leva cerca de um minuto e não faz parte do workflow.
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const copy = mkdtempSync(path.join(tmpdir(), "unidash-gate-"));

const { jobs } = parse(readFileSync(path.join(root, ".github/workflows/quality-gate.yml"), "utf8"));

/** Os mesmos comandos que o job executa no GitHub. */
const jobCommands = (id) =>
  jobs[id].steps.flatMap((step) => (step.run ? [step.run] : [])).join(" && ");

function run(command, cwd = copy) {
  return new Promise((resolve) => {
    execFile(
      "bash",
      ["-c", command],
      { cwd, env: { ...process.env, CI: "true", NO_COLOR: "1" }, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) => resolve({ code: error ? error.code : 0, output: stdout + stderr }),
    );
  });
}

const tail = ({ output }) => output.slice(-3000);

before(async () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
    cwd: root,
    encoding: "utf8",
  });
  for (const file of files.split("\0").filter(Boolean)) {
    const source = path.join(root, file);
    if (existsSync(source)) cpSync(source, path.join(copy, file), { recursive: true });
  }
  const install = await run(
    "pnpm install --frozen-lockfile --prefer-offline && pnpm --filter @repo/shared build",
  );
  assert.equal(install.code, 0, tail(install));
});

after(() => rmSync(copy, { recursive: true, force: true }));

describe("antes de qualquer build", { concurrency: true }, () => {
  test("GATE-08 pnpm check-types passa numa cópia limpa", async () => {
    const result = await run(jobCommands("check-types"));
    assert.equal(result.code, 0, tail(result));
  });

  test("GATE-09 pnpm lint passa nos três pacotes, com avisos visíveis", async () => {
    const result = await run(jobCommands("lint"));
    assert.equal(result.code, 0, tail(result));
    for (const pkg of ["api", "web", "shared"]) {
      assert.match(result.output, new RegExp(`@repo/${pkg}:lint: > eslint`));
    }
    assert.match(result.output, /\(0 errors, \d+ warnings?\)/);
  });
});

test("GATE-07 pnpm build passa e mantém dist/src/infra/main.js", async () => {
  const result = await run(jobCommands("build"));
  assert.equal(result.code, 0, tail(result));
  assert.ok(existsSync(path.join(copy, "apps/api/dist/src/infra/main.js")));
  assert.ok(existsSync(path.join(copy, "apps/web/.next/BUILD_ID")));
  assert.ok(existsSync(path.join(copy, "packages/shared/dist/index.js")));
});

describe("falhas provocadas", { concurrency: true }, () => {
  for (const dir of ["apps/api", "apps/web", "packages/shared"]) {
    test(`GATE-10 um erro de lint em ${dir} reprova sem alterar o arquivo`, async () => {
      const file = path.join(copy, dir, "src/gate-lint-probe.ts");
      const source = "export function probe() {\n  var value = 1;\n  return value;\n}\n";
      writeFileSync(file, source);
      const result = await run("pnpm lint", path.join(copy, dir));
      const after = readFileSync(file, "utf8");
      rmSync(file);
      assert.notEqual(result.code, 0);
      assert.match(result.output, /no-var/);
      assert.equal(after, source);
    });
  }

  for (const [app, spec] of [
    ["api", "src/core/either.spec.ts"],
    ["web", "src/middleware.spec.ts"],
  ]) {
    const cwd = path.join(copy, "apps", app);

    test(`GATE-05 um teste falho em ${app} reprova test:cov`, async () => {
      writeFileSync(
        path.join(cwd, "src/gate-probe.spec.ts"),
        'import { expect, it } from "vitest";\nit("probe", () => expect(1).toBe(2));\n',
      );
      const result = await run(
        "pnpm test:cov src/gate-probe.spec.ts --coverage.thresholds.lines=0 --coverage.thresholds.statements=0 --coverage.thresholds.functions=0 --coverage.thresholds.branches=0 --coverage.reportsDirectory=coverage-probe",
        cwd,
      );
      assert.notEqual(result.code, 0);
      assert.match(result.output, /1 failed/);
    });

    test(`GATE-06 cobertura abaixo de 80% em ${app} reprova test:cov com os testes passando`, async () => {
      const result = await run(`pnpm test:cov ${spec}`, cwd);
      assert.notEqual(result.code, 0);
      assert.doesNotMatch(result.output, /\d+ failed/);
      for (const metric of ["lines", "statements", "functions", "branches"]) {
        assert.match(
          result.output,
          new RegExp(`Coverage for ${metric} \\([\\d.]+%\\) does not meet global threshold \\(80%\\)`),
        );
      }
    });
  }
});
