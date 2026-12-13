// Memento Plugin SDK. This module runs in creator tools and the submit form.
// Only its portable JSON output is imported by Memento.
const triggers = new Map([
  ["manual", { required: null, actions: ["island.card", "app.launch", "shortcut.run"] }],
  ["site", { required: "site.match", actions: ["island.card", "time.track", "app.launch"] }],
  ["app", { required: "app.match", actions: ["island.card", "time.track", "app.launch"] }],
  ["daily", { required: "clock.daily", actions: ["app.launch"] }]
]);

const labels = new Map([
  ["site.match", "Match an HTTPS site"], ["app.match", "Match a selected app"],
  ["clock.daily", "Daily trigger"], ["time.track", "Track time"],
  ["island.card", "Show an Island card"], ["app.launch", "Launch a selected app"],
  ["shortcut.run", "Run a shortcut after confirmation"]
]);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function plain(value, limit, field) {
  check(typeof value === "string" && value.trim() === value && value.length &&
    !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>]/u.test(value) && Array.from(value).length <= limit,
    "Use 1–" + limit + " plain text characters for " + field + ".");
}

const ascii = "abcdefghijklmnopqrstuvwxyz0123456789-";
function validHost(domain) {
  if (typeof domain !== "string" || domain.length > 253) return false;
  const parts = domain.split(".");
  return parts.length >= 2 && parts.every(p => p.length && p.length <= 63 &&
    !p.startsWith("-") && !p.endsWith("-") && Array.from(p).every(c => ascii.includes(c)));
}

export function validateWorkflow(value) {
  check(value?.version === 2 && value.kind === "workflow", "Expected a version 2 workflow.");
  plain(value.name, 40, "name");
  const spec = triggers.get(value.when);
  check(spec, "Choose manual, site, app or daily for when.");
  const keys = ["kind", "version", "name", "when", "permissions"];
  if (value.when === "site") {
    keys.push("domain");
    check(validHost(value.domain), "Use a lowercase ASCII domain without a path.");
  }
  if (value.when === "daily") {
    keys.push("minute");
    check(Number.isInteger(value.minute) && value.minute >= 0 && value.minute < 1440, "Use a minute from 0 to 1439.");
  }
  const p = value.permissions;
  check(Array.isArray(p) && new Set(p).size === p.length &&
    (!spec.required || p.includes(spec.required)) && p.some(x => spec.actions.includes(x)) &&
    p.every(x => spec.actions.includes(x) || (spec.required && x === spec.required)) &&
    !(p.includes("app.launch") && p.includes("shortcut.run")),
    "Invalid permissions for " + value.when + ". Include the trigger and compatible actions without duplicates.");
  if (p.includes("island.card")) { keys.push("message"); plain(value.message, 320, "message"); }
  if (p.includes("shortcut.run")) { keys.push("shortcut"); plain(value.shortcut, 80, "shortcut"); }
  check(Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)),
    "Only include these fields for this plugin — " + keys.join(", ") + ".");
  return value;
}

// Build a manifest with the trigger permission derived from the chosen event.
export function defineWorkflow({ name, when, actions, ...fields }) {
  const spec = triggers.get(when);
  check(spec && Array.isArray(actions), "Choose a trigger and an array of actions.");
  check(!["kind", "version", "permissions"].some(k => Object.hasOwn(fields, k)), "The SDK supplies kind, version and permissions.");
  return validateWorkflow({ kind: "workflow", version: 2, name, when, ...fields,
    permissions: spec.required ? [spec.required, ...actions] : [...actions] });
}

export function parseWorkflow(text) {
  check(typeof text === "string" && new TextEncoder().encode(text).length <= 8192, "Use up to 8192 UTF-8 bytes.");
  return validateWorkflow(JSON.parse(text));
}

export function permissionSummary(permissions) {
  return permissions.map(p => labels.get(p) ?? "Unsupported permission").join(" · ");
}
