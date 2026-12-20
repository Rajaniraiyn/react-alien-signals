import { rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });

const bundle = await Bun.build({
  entrypoints: ["src/index.ts", "src/core.ts"],
  outdir: "dist",
  target: "browser",
  format: "esm",
  packages: "external",
  splitting: false,
  minify: true,
  sourcemap: "linked",
});

if (!bundle.success) {
  for (const message of bundle.logs) {
    console.error(message);
  }
  process.exit(1);
}

const declarations = Bun.spawn(
  [process.execPath, "x", "--bun", "tsc", "--project", "tsconfig.build.json"],
  {
    stdout: "inherit",
    stderr: "inherit",
  },
);

const declarationExitCode = await declarations.exited;

if (declarationExitCode !== 0) {
  process.exit(declarationExitCode);
}
