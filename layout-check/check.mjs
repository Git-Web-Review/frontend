// Measures how much each page moves when its data replaces its skeleton.
//
//   npx vite --config layout-check/vite.config.ts &   # the app on fake data
//   node layout-check/check.mjs [outDir]              # CHROME=<binary> to choose
//
// For every route: a screenshot with the API held (the skeleton), then a
// load with a short API delay, recording the browser's own layout-shift
// entries (the CLS metric) and the elements that moved.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const app = "http://localhost:5798";
const outDir = process.argv[2] ?? "/tmp/layout-check";
// Each route lists landmarks found in both its skeleton and its content;
// the check reports how far each one moves when the data arrives.
const common = [".app-main", ".app-brand"];
const routes = {
  dashboard: [
    "/dashboard",
    [
      ".dashboard-tabs",
      ".dashboard-panel",
      ".review-list-item ~ .review-list-item",
    ],
  ],
  "dashboard-snippets": [
    "/dashboard?tab=snippets",
    [".dashboard-panel", ".review-list-item"],
  ],
  "review-overview": [
    "/review/r1",
    [
      ".review-page .card-header",
      ".review-header-title",
      ".review-header-title + div",
      ".review-readonly-value",
      ".review-description",
      ".card-header-tabs",
      ".review-workbench",
      ".commit-summary-grid",
      ".reviewer-acks",
      ".reviewer-acks-row ~ .reviewer-acks-row",
      ".review-workbench h5",
    ],
  ],
  "review-files": [
    "/review/r1?tab=files",
    [
      ".card-header-tabs",
      ".review-commit-nav",
      ".review-files-pane > .card",
      ".diff-file-header",
    ],
  ],
  "review-discussion": [
    "/review/r1?tab=comments",
    [
      ".card-header-tabs",
      ".discussion-toolbar",
      ".discussion-group",
      ".review-comment-card ~ .review-comment-card",
    ],
  ],
  snippet: [
    "/snippet/s1",
    [".review-workbench", ".review-files-pane", ".diff-file-header"],
  ],
  "admin-domains": [
    "/admin?tab=domains",
    [".admin-tabs", ".card", ".col-12:nth-of-type(2) .card"],
  ],
  "admin-users": [
    "/admin?tab=users",
    [".admin-tabs", "table", "tbody tr ~ tr"],
  ],
  "admin-crons": ["/admin?tab=crons", [".admin-tabs", ".card", ".card-body"]],
};

const findChrome = () => {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), ".cache/ms-playwright");
  const dir = readdirSync(cache)
    .filter((name) => name.startsWith("chromium_headless_shell"))
    .sort()
    .pop();
  const sub = readdirSync(join(cache, dir)).find((name) =>
    name.startsWith("chrome-"),
  );
  return join(cache, dir, sub, "chrome-headless-shell");
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const setDelay = (ms) => fetch(`${app}/__delay?ms=${ms}`);

const chrome = spawn(
  findChrome(),
  [
    "--no-sandbox",
    "--hide-scrollbars",
    "--remote-debugging-port=9333",
    "--window-size=1366,900",
    "about:blank",
  ],
  { stdio: "ignore" },
);
let pages;
for (let tries = 0; !pages && tries < 50; tries += 1) {
  await sleep(100);
  pages = await fetch("http://127.0.0.1:9333/json/list")
    .then((r) => r.json())
    .catch(() => null);
}
const socket = new WebSocket(
  pages.find((page) => page.type === "page").webSocketDebuggerUrl,
);
await new Promise((resolve) => socket.addEventListener("open", resolve));
let nextId = 0;
const waiting = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  waiting.get(message.id)?.(message);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    waiting.set(id, (message) =>
      message.error
        ? reject(new Error(message.error.message))
        : resolve(message.result),
    );
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (
    await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
  ).result.value;
const screenshot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, "base64"));
};

// Layout shifts of the page, with a short description of what moved.
const observer = `
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.__shifts.push({
        value: entry.value,
        at: Math.round(entry.startTime),
        sources: entry.sources.map((source) => {
          const node = source.node;
          const name = node && node.nodeType === 1
            ? node.tagName.toLowerCase() + (node.className ? "." + String(node.className).trim().split(/\\s+/).slice(0, 3).join(".") : "")
            : node ? "#text" : "?";
          return name + " " + Math.round(source.previousRect.y) + "->" + Math.round(source.currentRect.y) + "px";
        }),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
`;

mkdirSync(outDir, { recursive: true });
await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: observer });

// A first visit stores the session, the branding and the review fields,
// as for a returning user.
await setDelay(0);
await fetch(`${app}/__role?role=USER`);
for (const path of ["/dashboard", "/review/r1"]) {
  await send("Page.navigate", { url: `${app}${path}` });
  await sleep(1500);
}

const report = [];
const boxes = (selectors) =>
  evaluate(`(${JSON.stringify(selectors)}).map((selector) => {
    const box = document.querySelector(selector)?.getBoundingClientRect();
    return box ? [Math.round(box.top * 10) / 10, Math.round(box.height * 10) / 10] : null;
  })`);

let role = "USER";
for (const [name, [path, landmarks]] of Object.entries(routes)) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(name)) continue;
  // Admin pages as an admin; the rest as a reviewer. A role change is
  // loaded once first, so the cached profile matches it.
  const routeRole = name.startsWith("admin") ? "ADMIN" : "USER";
  if (routeRole !== role) {
    role = routeRole;
    await fetch(`${app}/__role?role=${role}`);
    await setDelay(0);
    await send("Page.navigate", { url: `${app}${path}` });
    await sleep(1500);
  }
  const selectors = [...common, ...landmarks];
  await setDelay(20000);
  await send("Page.navigate", { url: `${app}${path}` });
  await sleep(1200);
  await screenshot(`${name}-skeleton`);
  const before = await boxes(selectors);

  await setDelay(700);
  await send("Page.navigate", { url: `${app}${path}` });
  await sleep(2000);
  await screenshot(`${name}-loaded`);
  const after = await boxes(selectors);
  const moves = selectors.map((selector, index) => {
    const [from, to] = [before[index], after[index]];
    if (!from || !to)
      return `${selector}: ${from ? "gone" : "missing in skeleton"}`;
    const delta = Math.round((to[0] - from[0]) * 10) / 10;
    return `${selector}: top ${from[0]}->${to[0]} (${delta >= 0 ? "+" : ""}${delta}), height ${from[1]}->${to[1]}`;
  });
  const shifts = await evaluate("window.__shifts");
  const cls = shifts.reduce((sum, shift) => sum + shift.value, 0);
  report.push({ name, cls: Number(cls.toFixed(4)), moves, shifts });
  console.log(`${name.padEnd(20)} CLS ${cls.toFixed(4)}`);
  for (const move of moves) console.log(`  ${move}`);
  for (const shift of shifts.filter((item) => item.value > 0.001)) {
    console.log(
      `  shift ${shift.value.toFixed(4)}: ${shift.sources.join(" | ")}`,
    );
  }
}
writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
await setDelay(0);
chrome.kill();
process.exit(0);
