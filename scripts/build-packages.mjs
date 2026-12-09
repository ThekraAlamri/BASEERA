import { build } from "esbuild";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
const temp = await mkdtemp(join(tmpdir(), "baseera-build-"));
try {
  const extension = join(temp, "extension");
  const sdk = join(temp, "sdk");
  await Promise.all([
    mkdir(extension),
    mkdir(sdk),
    mkdir("public", { recursive: true }),
  ]);
  await Promise.all([
    ...["manifest.json", "popup.html", "popup.css", "page.css"].map((file) =>
      cp("apps/extension/" + file, join(extension, file)),
    ),
    cp("apps/extension/icons", join(extension, "icons"), { recursive: true }),
    build({
      entryPoints: ["apps/extension/popup.ts"],
      outfile: join(extension, "popup.js"),
      bundle: true,
      format: "esm",
      target: "chrome120",
    }),
    build({
      entryPoints: ["apps/extension/background.ts"],
      outfile: join(extension, "background.js"),
      bundle: true,
      format: "iife",
      target: "chrome120",
    }),
    build({
      entryPoints: ["apps/extension/content.ts"],
      outfile: join(extension, "content.js"),
      bundle: true,
      format: "iife",
      target: "chrome120",
    }),
    build({
      entryPoints: ["packages/accessibility-core/index.ts"],
      outfile: "public/baseera.js",
      bundle: true,
      format: "esm",
      minify: true,
    }),
    build({
      entryPoints: ["packages/accessibility-core/audit.ts"],
      outfile: join(sdk, "audit.js"),
      bundle: true,
      format: "esm",
      minify: true,
    }),
    cp("packages/accessibility-core", join(sdk, "src"), { recursive: true }),
    cp("docs/SDK.md", join(sdk, "README.md")),
    ...["sdk-example.html", "sdk-example.js", "validation.css"].map((file) =>
      cp("public/" + file, join(sdk, file)),
    ),
    cp("LICENSE", join(sdk, "LICENSE")),
  ]);
  await cp("public/baseera.js", join(sdk, "baseera.js"));
  execFileSync(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "packages/accessibility-core/index.ts",
    "--declaration",
    "--emitDeclarationOnly",
    "--skipLibCheck",
    "--target",
    "ES2022",
    "--outDir",
    sdk,
  ]);
  const runtime = join(sdk, "package.json");
  await writeFile(
    runtime,
    JSON.stringify(
      {
        name: "baseera-accessibility",
        version: "1.0.0",
        private: true,
        type: "module",
        types: "./index.d.ts",
        exports: { ".": { types: "./index.d.ts", import: "./baseera.js" } },
      },
      null,
      2,
    ) + "\n",
  );
  for (const [folder, name] of [
    [extension, "baseera-extension.zip"],
    [sdk, "baseera-sdk.zip"],
  ]) {
    const output = resolve("public", name);
    await rm(output, { force: true });
    execFileSync("zip", ["-q", "-r", output, "."], { cwd: folder });
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
