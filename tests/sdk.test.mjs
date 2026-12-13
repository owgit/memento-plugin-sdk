import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineWorkflow, validateWorkflow, parseWorkflow, permissionSummary } from "../plugins/sdk.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("SDK generates the same site rule as the shipped example", () => {
  const example = parseWorkflow(read("plugins/GitHub-Focus.plugin.json"));
  const value = defineWorkflow({ name: "GitHub Focus", when: "site", domain: "github.com",
    actions: ["island.card", "time.track"], message: "Review tests and outstanding comments before merging." });
  assert.deepEqual(value, example);
  assert.match(permissionSummary(value.permissions), /Match an HTTPS site.*Show an Island card.*Track time/);
});

test("SDK refuses extra authority, unbound actions, confusable labels and invalid triggers", () => {
  const base = defineWorkflow({ name: "Focus", when: "site", domain: "github.com", actions: ["time.track"] });
  for (const edit of [
    { version: 3 }, { domain: "github.com/path" }, { domain: "*.github.com" }, { domain: "github..com" },
    { domain: "Github.com" }, { name: "X\u202e" }, { name: "X\u200b" }, { name: " Prompt" },
    { enabled: true }, { message: null }, { path: "/Applications/Sample.app" }, { allowed: ["app.launch"] },
    { permissions: ["site.match", "island.card"] }, { permissions: ["time.track"] },
    { permissions: ["site.match", "time.track", "time.track"] }, { permissions: ["site.match", "shell.run"] },
    { permissions: ["site.match", "shortcut.run"], shortcut: "Name" }, { permissions: ["site.match", null] }
  ]) assert.throws(() => validateWorkflow({ ...base, ...edit }));
  assert.throws(() => defineWorkflow({ name: "Morning", when: "daily", minute: 1440, actions: ["app.launch"] }));
  assert.throws(() => defineWorkflow({ name: "Run", when: "manual", shortcut: "Run", actions: ["shortcut.run", "app.launch"] }));
  assert.throws(() => defineWorkflow({ name: "Run", when: "manual", actions: [], permissions: ["app.launch"] }));
  assert.throws(() => parseWorkflow(" ".repeat(8193) + JSON.stringify(base)));
});

test("CLI scaffolds each workflow, validates it offline and never overwrites an existing file", () => {
  const folder = mkdtempSync(join(tmpdir(), "memento-sdk-"));
  const cli = "plugins/cli.mjs";
  try {
    for (const trigger of ["site", "app", "daily", "manual"]) {
      const file = join(folder, trigger + ".plugin.json");
      execFileSync(process.execPath, [cli, "init", trigger, file]);
      const result = JSON.parse(execFileSync(process.execPath, [cli, "check", file], { encoding: "utf8" }));
      assert.equal(result.when, trigger);
      assert.equal(result.requiresLocalApproval, true);
      assert.equal(result.valid, true);
      writeFileSync(file, "{}");
      assert.equal(spawnSync(process.execPath, [cli, "init", trigger, file]).status, 1);
      assert.equal(readFileSync(file, "utf8"), "{}");
      assert.equal(spawnSync(process.execPath, [cli, "check", file]).status, 1);
    }
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("the Swedish calculator sample requests only card and launch permissions", () => {
  const sample = parseWorkflow(read("plugins/Raknepaus.plugin.json"));
  assert.equal(sample.when, "manual");
  assert.deepEqual(sample.permissions, ["island.card", "app.launch"]);
});
