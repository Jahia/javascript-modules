import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

for (const code of ["ECONNREFUSED", "ECONNRESET"]) {
  test(`jahia-deploy reports ${code} without a stack trace`, (t) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "jahia-deploy-"));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    fs.mkdirSync(path.join(cwd, "dist"));
    fs.writeFileSync(path.join(cwd, "dist", "package.tgz"), "");

    const cli = new URL("../bin/jahia-deploy.js", import.meta.url);
    const script = `
      globalThis.fetch = async () => {
        const cause = Object.assign(new Error("Connection failed"), { code: "${code}" });
        throw new TypeError("fetch failed", { cause });
      };
      await import("${cli.href}");
    `;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd,
      env: { JAHIA_HOST: "http://localhost:8080/", NO_COLOR: "1" },
      encoding: "utf8",
    });

    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stderr, /^\s+at /m);
    assert.match(result.stderr, new RegExp(code));
    assert.match(result.stderr, /JAHIA_HOST|check|running|reachable|retry/i);
  });
}
