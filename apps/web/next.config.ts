import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera .next/standalone (usado pelo Dockerfile.prod). No monorepo, o
  // tracing precisa partir da raiz para incluir os pacotes do workspace.
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
