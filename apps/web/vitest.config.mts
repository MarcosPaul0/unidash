import { defineConfig } from "vitest/config";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsConfigPaths()],
  esbuild: { jsx: "automatic" },
  test: {
    setupFiles: ["./src/test/setup.ts"],
    env: {
      NEXT_PUBLIC_API_URL: "http://localhost:3333",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.spec.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/**/*.spec.tsx"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "text"],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 80,
      },
      include: [
        "src/utils/**",
        "src/lib/**",
        "src/store/**",
        "src/hooks/**",
        "src/services/**",
        "src/api/**",
        "src/routes/**",
        "src/config/**",
        "src/middleware.ts",
        "src/components/**",
        "src/app/api/**",
        "src/app/**/_components/**",
        "src/app/(private)/dashboard/_indicators/**",
        "src/app/(private)/dashboard/_contents/**",
      ],
      exclude: [
        "**/*.spec.ts",
        "**/*.spec.tsx",
        "**/*.interface.ts",
        "src/api/dtos/**",
        "src/api/responses/**",
        "src/test/**",
        "**/page.tsx",
        "**/layout.tsx",
        "src/app/(private)/dashboard/_charts/**",
      ],
    },
  },
});
