import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createBuilder } from "vite";
import jahia from "@jahia/vite-plugin";

test("@jahia/vite-plugin output snapshot", () => {
  for (const entry of fs.readdirSync("expected", { recursive: true, withFileTypes: true })) {
    const expected = path.join(entry.parentPath, entry.name);
    const actual = path.join("dist", path.relative("expected", expected));

    if (entry.isDirectory()) {
      fs.accessSync(actual);
      continue;
    }

    const expectedContent = fs.readFileSync(expected, "utf8");
    const actualContent = fs.readFileSync(actual, "utf8");
    assert.strictEqual(actualContent, expectedContent, `File content mismatch for ${entry.name}`);
  }

  // Check if the assets are present
  const assets = [
    "vite-DrFLeNov.png",
    "fira-code-cyrillic-ext-wght-normal-DhYMMuQd.woff2",
    "fira-code-cyrillic-wght-normal-Y3u8pIsh.woff2",
    "fira-code-greek-ext-wght-normal-wWus70Ix.woff2",
    "fira-code-greek-wght-normal-B2SviObF.woff2",
    "fira-code-latin-ext-wght-normal-Dvfvaomy.woff2",
    "fira-code-latin-wght-normal-CHoedHDv.woff2",
    "fira-code-symbols2-wght-normal-CE6EOz_n.woff2",
  ];

  for (const asset of assets) {
    const assetPath = path.join("dist", "assets", asset);
    assert.ok(fs.existsSync(assetPath), `Asset ${asset} is missing`);
  }
});

test("@jahia/vite-plugin builds a module without client entries", async () => {
  // The CSS of the fixture has an `@import`, resolved with the client environment even in SSR
  const outputDir = "dist/no-client";
  const builder = await createBuilder({
    configFile: false,
    logLevel: "silent",
    plugins: [jahia({ outputDir, client: { inputGlob: "no-client/**/*.tsx" } })],
  });
  await builder.buildApp();

  assert.ok(fs.existsSync(path.join(outputDir, "server", "index.js")), "Server bundle is missing");
  assert.ok(!fs.existsSync(path.join(outputDir, "client")), "Client bundle should not exist");
});
