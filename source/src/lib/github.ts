"use client";
import { blake2b } from "blakejs";
import nacl from "tweetnacl";
import robotCode from "../robot/robot.bundle";
import type { RobotConfig, RobotLog } from "../robot/config";
import { getAppHtml, SOURCE } from "./bundle";

export interface Home { owner: string; repo: string }
export const appLink = (h: Home) => (h.repo.toLowerCase() === `${h.owner.toLowerCase()}.github.io` ? `https://${h.repo}/` : `https://${h.owner.toLowerCase()}.github.io/${h.repo}/`);
export const codeLink = (h: Home) => `https://github.com/${h.owner}/${h.repo}`;
export const TOKEN_LINK = "https://github.com/settings/tokens/new?scopes=repo,workflow&description=Alchemist";

const API = "https://api.github.com";
class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function gh<T>(token: string, path: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(API + path, {
      method, cache: "no-store", body: body ? JSON.stringify(body) : undefined,
      headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token.trim()}` } : {}) },
    });
  } catch {
    throw new GitHubError(0, "GitHub could not be reached. Check your internet and try again.");
  }
  if (r.ok) return (r.status === 204 || r.status === 201 && r.headers.get("content-length") === "0" ? undefined : await r.json().catch(() => undefined)) as T;
  const m = ((await r.json().catch(() => ({}))) as { message?: string }).message ?? "";
  if (r.status === 401) throw new GitHubError(401, "GitHub did not accept the key. Copy it again, it starts with ghp_.");
  if (r.status === 403 && /rate limit/i.test(m)) throw new GitHubError(403, "GitHub is asking to slow down. Try again in a few minutes.");
  if (r.status === 403 || (r.status === 404 && method !== "GET")) throw new GitHubError(r.status, "The key is missing a permission. Make a new one with both boxes, repo and workflow, ticked.");
  throw new GitHubError(r.status, `GitHub error ${r.status}: ${m}`);
}

/** libsodium "sealed box", the format GitHub requires for secrets. Only GitHub can open it. */
export function seal(text: string, publicKey: string): string {
  const pk = Uint8Array.from(atob(publicKey), (c) => c.charCodeAt(0)), one = nacl.box.keyPair();
  const both = new Uint8Array(64);
  both.set(one.publicKey);
  both.set(pk, 32);
  const box = nacl.box(new TextEncoder().encode(text), blake2b(both, undefined, 24), pk, one.secretKey);
  const out = new Uint8Array(32 + box.length);
  out.set(one.publicKey);
  out.set(box, 32);
  return btoa(String.fromCharCode(...out));
}

/** Runs only around the kill zones (New York time, both summer and winter), at quiet minutes. */
export const workflow = (weekends: boolean) => `name: Alchemist robot
on:
  schedule:
    - cron: "7,17,27,37,47,57 6-10,11-15,17-21 * * ${weekends ? "*" : "1-5"}"
  workflow_dispatch: {}
permissions:
  contents: write
  actions: write
concurrency:
  group: robot
  cancel-in-progress: false
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 8
    steps:
      - uses: actions/checkout@v7
      - run: node robot/robot.mjs
        env:
          GATEWAY_URL: \${{ secrets.GATEWAY_URL }}
          GATEWAY_TOKEN: \${{ secrets.GATEWAY_TOKEN }}
          GATEWAY_ACCOUNT: \${{ secrets.GATEWAY_ACCOUNT }}
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
`;

const readme = (h: Home) => `# Alchemist\n\nChart scanner and trading robot.\n\n- App: ${appLink(h)}\n- Full source: the \`source\` folder. The finished app is \`index.html\`.\n- Robot: \`robot/robot.mjs\`, settings in \`robot/config.json\`, results on the \`robot-log\` branch.\n\nNot financial advice. A qualified setup can still lose.\n`;

type Step = (s: string) => void;
type Files = { path: string; content: string }[];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function commit(token: string, h: Home, files: Files, message: string) {
  const base = `/repos/${h.owner}/${h.repo}`;
  for (let n = 0; ; n++) {
    try {
      const ref = await gh<{ object: { sha: string } }>(token, `${base}/git/ref/heads/main`);
      const parent = await gh<{ tree: { sha: string } }>(token, `${base}/git/commits/${ref.object.sha}`);
      const tree = await gh<{ sha: string }>(token, `${base}/git/trees`, "POST", { base_tree: parent.tree.sha, tree: files.map((f) => ({ path: f.path, mode: "100644", type: "blob", content: f.content })) });
      if (tree.sha === parent.tree.sha) return;
      const made = await gh<{ sha: string }>(token, `${base}/git/commits`, "POST", { message, tree: tree.sha, parents: [ref.object.sha] });
      await gh(token, `${base}/git/refs/heads/main`, "PATCH", { sha: made.sha });
      return;
    } catch (e) {
      // a brand-new repository needs a moment before it can be written to
      if (n >= 4 || !(e instanceof GitHubError) || ![404, 409, 422].includes(e.status)) throw e;
      await wait(1500 * (n + 1));
    }
  }
}

/** Creates (or updates) the user's own repository and switches on its public web address. */
export async function publish(token: string, repo: string, step: Step): Promise<Home> {
  const html = await getAppHtml();
  if (!html) throw new Error("Standalone app bundle could not be loaded. Rebuild and try again.");
  step("Signing in to GitHub");
  const h: Home = { owner: (await gh<{ login: string }>(token, "/user")).login, repo };
  const base = `/repos/${h.owner}/${h.repo}`;
  step("Preparing your space");
  const found = await gh<{ private: boolean; default_branch: string; description: string | null }>(token, base).catch((e) => { if (e instanceof GitHubError && e.status === 404) return null; throw e; });
  if (!found) {
    await gh(token, "/user/repos", "POST", { name: repo, description: "Alchemist chart scanner and robot", auto_init: true, private: false, has_wiki: false, has_projects: false });
    const made = await gh<{ default_branch: string }>(token, base);
    if (made.default_branch !== "main") await gh(token, `${base}/branches/${made.default_branch}/rename`, "POST", { new_name: "main" });
  } else if (!/^Alchemist/.test(found.description ?? "")) {
    throw new Error(`You already have a different project called ${repo}. Choose another name.`);
  } else if (found.private) throw new Error(`${repo} is private. The free web address needs a public project.`);
  step("Uploading the app and its code");
  await commit(token, h, [
    { path: "index.html", content: html }, { path: ".nojekyll", content: "" }, { path: "README.md", content: readme(h) },
    { path: "robot/robot.mjs", content: robotCode }, ...SOURCE.map((f) => ({ path: `source/${f.path}`, content: f.text })),
  ], "Publish Alchemist");
  step("Switching on your link");
  await gh(token, `${base}/pages`, "POST", { source: { branch: "main", path: "/" } }).catch((e) => { if (!(e instanceof GitHubError) || e.status !== 409) throw e; });
  for (let n = 0; n < 30; n++) {
    const p = await gh<{ status: string | null }>(token, `${base}/pages`).catch(() => null);
    if (p?.status === "built") break;
    if (p?.status === "errored") throw new Error("GitHub could not build the page. Try again in a minute.");
    await wait(4000);
  }
  return h;
}

export async function startRobot(token: string, h: Home, cfg: RobotConfig, meta: { gateway: string; token: string; account: string }, step: Step) {
  const base = `/repos/${h.owner}/${h.repo}`;
  step("Locking your gateway key away");
  const key = await gh<{ key: string; key_id: string }>(token, `${base}/actions/secrets/public-key`);
  for (const [name, value] of [["GATEWAY_URL", meta.gateway.trim()], ["GATEWAY_TOKEN", meta.token.trim()], ["GATEWAY_ACCOUNT", meta.account]])
    await gh(token, `${base}/actions/secrets/${name}`, "PUT", { encrypted_value: seal(value, key.key), key_id: key.key_id });
  step("Saving the settings");
  const main = await gh<{ object: { sha: string } }>(token, `${base}/git/ref/heads/main`);
  await gh(token, `${base}/git/refs`, "POST", { ref: "refs/heads/robot-log", sha: main.object.sha }).catch((e) => { if (!(e instanceof GitHubError) || e.status !== 422) throw e; });
  const { isCrypto } = await import("../engine/markets");
  await commit(token, h, [
    { path: "robot/robot.mjs", content: robotCode }, { path: "robot/config.json", content: JSON.stringify(cfg, null, 2) + "\n" },
    { path: ".github/workflows/robot.yml", content: workflow(cfg.markets.some(isCrypto)) },
  ], `Robot settings: ${cfg.mode}`);
  step("Starting the first check");
  for (let n = 0; ; n++) {
    try {
      await gh(token, `${base}/actions/workflows/robot.yml/enable`, "PUT");
      await gh(token, `${base}/actions/workflows/robot.yml/dispatches`, "POST", { ref: "main" });
      return;
    } catch (e) {
      if (n >= 7) throw e;
      await wait(3000);
    }
  }
}

export const stopRobot = (token: string, h: Home) => gh(token, `/repos/${h.owner}/${h.repo}/actions/workflows/robot.yml/disable`, "PUT");

/** Public, needs no key. Returns null when no robot has run yet. */
export async function readLog(h: Home): Promise<RobotLog | null> {
  const r = await fetch(`${API}/repos/${h.owner}/${h.repo}/contents/log.json?ref=robot-log`, { cache: "no-store", headers: { Accept: "application/vnd.github.raw+json" } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(r.status === 403 ? "GitHub allows about 60 looks an hour. Try again later." : "The robot’s log could not be loaded.");
  return (await r.json()) as RobotLog;
}

const KEY = "alchemist-home";
export function loadHome(): Home | null {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  if (m) return { owner: m[1], repo: location.pathname.split("/")[1] || `${m[1]}.github.io` };
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Home | null; } catch { return null; }
}
export function saveHome(h: Home) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* private browsing */ } }
