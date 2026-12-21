// Roda os comandos do gate numa cópia limpa do repositório, sem dist/, .env nem caches locais.
// Uso local: leva cerca de um minuto e não faz parte do workflow.
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const copy = mkdtempSync(path.join(tmpdir(), "unidash-gate-"));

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

describe("testes e cobertura", { concurrency: true }, () => {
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
