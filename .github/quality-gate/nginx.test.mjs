// Prova o nginx.conf e o docker-compose.prod.yml em containers temporários.
// Uso: node --test .github/quality-gate/nginx.test.mjs (precisa do Docker)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const API = resolve(dirname(fileURLToPath(import.meta.url)), "../../apps/api");
const IMAGE = "nginx:1.29-alpine";
const DOMAIN = "api.unidash.com.br";
const id = `unidash-nginx-test-${process.pid}`;
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

let dir;
let clientIp;

// O cliente é o próprio container do upstream, que tem um IP conhecido.
const curl = (...args) =>
  docker("exec", `${id}-upstream`, "curl", "-sk", "--connect-to", `::${id}-proxy:`, ...args);

before(async () => {
  dir = mkdtempSync(join(tmpdir(), "unidash-nginx-"));
  const live = join(dir, "letsencrypt/live", DOMAIN);
  mkdirSync(live, { recursive: true });
  execFileSync("openssl", [
    "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", `/CN=${DOMAIN}`,
    "-keyout", join(live, "privkey.pem"), "-out", join(live, "fullchain.pem"),
  ], { stdio: "ignore" });
  writeFileSync(
    join(dir, "upstream.conf"),
    'server { listen 3333; location / { default_type text/plain; return 200 "$http_x_forwarded_for|$http_x_forwarded_proto|$host|$request_uri"; } }'
  );

  docker("network", "create", id);
  docker("run", "-d", "--rm", "--name", `${id}-upstream`, "--network", id, "--network-alias", "unidash-api",
    "-v", `${join(dir, "upstream.conf")}:/etc/nginx/conf.d/default.conf:ro`, IMAGE);
  docker("run", "-d", "--rm", "--name", `${id}-proxy`, "--network", id,
    "-v", `${join(API, "nginx.conf")}:/etc/nginx/conf.d/default.conf:ro`,
    "-v", `${join(dir, "letsencrypt")}:/etc/letsencrypt:ro`, IMAGE);
  clientIp = docker("inspect", "-f", "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}", `${id}-upstream`);

  curl("--retry", "20", "--retry-delay", "1", "--retry-all-errors", "-o", "/dev/null", `http://${DOMAIN}/`);
});

after(() => {
  for (const args of [["rm", "-f", `${id}-proxy`, `${id}-upstream`], ["network", "rm", id]]) {
    try {
      docker(...args);
    } catch {
      // já removido
    }
  }
  rmSync(dir, { recursive: true, force: true });
});

test("FIX-16 forwards only the IP of who connected, discarding the client's X-Forwarded-For", () => {
  const [forwardedFor] = curl("-H", "X-Forwarded-For: 203.0.113.9", `https://${DOMAIN}/states`).split("|");

  assert.equal(forwardedFor, clientIp);
});

test("FIX-17 redirects HTTP to HTTPS keeping the path", () => {
  const redirect = curl("-o", "/dev/null", "-w", "%{http_code} %{redirect_url}", `http://${DOMAIN}/states?page=1`);

  assert.equal(redirect, `301 https://${DOMAIN}/states?page=1`);
});

test("FIX-17 forwards HTTPS straight to unidash-api:3333", () => {
  const [, proto, host, uri] = curl(`https://${DOMAIN}/states?page=1`).split("|");

  assert.deepEqual({ proto, host, uri }, { proto: "https", host: DOMAIN, uri: "/states?page=1" });
});

test("ASTR-04 waits for the assistant longer than the other routes and does not hold its answer", () => {
  const config = docker("exec", `${id}-proxy`, "nginx", "-T");
  const location = (path) => config.split(`location ${path} {`).at(-1).split("}")[0];

  assert.match(location("/course-assistant/"), /proxy_read_timeout 620s;[^]*proxy_buffering off;/);
  assert.match(location("/"), /proxy_read_timeout 75s;/);
  assert.doesNotMatch(location("/"), /proxy_buffering/);
});

test("ASTR-04 forwards the assistant route with the same headers", () => {
  const url = `https://${DOMAIN}/course-assistant/1/questions`;
  const [forwardedFor, proto, host, uri] = curl("-H", "X-Forwarded-For: 203.0.113.9", url).split("|");

  assert.deepEqual(
    { forwardedFor, proto, host, uri },
    { forwardedFor: clientIp, proto: "https", host: DOMAIN, uri: "/course-assistant/1/questions" }
  );
});

test("FIX-18 keeps port 3333 inside the Docker network and trusts one proxy", () => {
  const config = JSON.parse(
    execFileSync("docker", ["compose", "-f", join(API, "docker-compose.prod.yml"), "config", "--format", "json"], {
      encoding: "utf8",
      env: { ...process.env, DB_USER: "u", DB_PASSWORD: "p", DB_NAME: "n", EXTERNAL_DB_PORT: "5432" },
      stdio: ["ignore", "pipe", "ignore"],
    })
  );
  const api = config.services["unidash-api"];

  assert.equal(api.ports, undefined);
  assert.deepEqual(api.expose, ["3333"]);
  assert.equal(String(api.environment.TRUST_PROXY_HOPS), "1");
});
