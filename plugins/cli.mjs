import { readFileSync, statSync, writeFileSync } from "node:fs";
import { parseWorkflow, permissionSummary } from "./sdk.mjs";

const samples = new Map([
  ["site", "GitHub-Focus"], ["app", "Writing"], ["manual", "Daily-Review"], ["daily", "Morning"]
]);
const usage = "node plugins/cli.mjs init <site|app|manual|daily> <file.plugin.json>\nnode plugins/cli.mjs check <file.plugin.json>";
const [command, arg, destination, ...extra] = process.argv.slice(2);
try {
  if (command === "init" && samples.has(arg) && destination && !extra.length) {
    const file = new URL("./" + samples.get(arg) + ".plugin.json", import.meta.url);
    const template = parseWorkflow(readFileSync(file, "utf8"));
    writeFileSync(destination, JSON.stringify(template, null, 2) + "\n", { flag: "wx" });
    console.log("Created " + destination);
  } else if (command === "check" && arg && !destination) {
    const info = statSync(arg);
    if (!info.isFile() || info.size > 8192) throw new Error("Choose a regular file up to 8192 bytes.");
    const value = parseWorkflow(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(arg)));
    console.log(JSON.stringify({ valid: true, name: value.name, when: value.when, domain: value.domain,
      minute: value.minute, permissions: value.permissions, summary: permissionSummary(value.permissions),
      requiresLocalApproval: true }, null, 2));
  } else {
    console.log(usage);
    if (command && command !== "--help") process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? "Invalid JSON." : error.message);
  process.exitCode = 1;
}
