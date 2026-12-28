/** Entry point on GitHub. Prints no balances or account numbers, because run logs are public. */
import { readFile } from "node:fs/promises";
import { framesFor, profile } from "../engine/scan";
import type { RobotConfig, RobotLog } from "./config";
import { makeCandleFeed } from "./feed";
import { DEFAULT_GATEWAY, Gateway } from "./gateway";
import { runRobot } from "./robot";

const env = process.env, repo = env.GITHUB_REPOSITORY ?? "", LOG = `https://api.github.com/repos/${repo}/contents/log.json`;
const gh = (url: string, init: RequestInit = {}) => fetch(url, { ...init, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "alchemist-robot" } });

async function main() {
  if (!env.GATEWAY_TOKEN || !env.GATEWAY_ACCOUNT) throw new Error("The gateway secrets are missing. Start the robot again from the app.");
  const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8")) as RobotConfig;
  let previous: RobotLog | null = null, sha: string | undefined;
  const old = await gh(`${LOG}?ref=robot-log`);
  if (old.ok) {
    const f = (await old.json()) as { sha: string; content: string };
    sha = f.sha;
    try { previous = JSON.parse(Buffer.from(f.content, "base64").toString("utf8")); } catch { /* start a new log */ }
  } else if (old.status !== 404) throw new Error("The robot could not read its own log, so it stopped to be safe.");

  let log: RobotLog, failed = false;
  try {
    log = await runRobot(cfg, { api: new Gateway(env.GATEWAY_URL || DEFAULT_GATEWAY, env.GATEWAY_TOKEN, { proxy: false }), accountId: env.GATEWAY_ACCOUNT, candles: makeCandleFeed(framesFor(profile(cfg.profile))), now: () => new Date(), say: (s) => console.log(s), previous, manual: env.GITHUB_EVENT_NAME === "workflow_dispatch" });
  } catch (e) {
    failed = true;
    log = { checkedAt: new Date().toISOString(), mode: cfg.mode, state: e instanceof Error ? e.message : "Unknown error", markets: 0, entries: previous?.entries ?? [] };
    console.log(log.state);
  }
  const content = Buffer.from(JSON.stringify(log, null, 1)).toString("base64");
  const saved = await gh(LOG, { method: "PUT", body: JSON.stringify({ message: "robot check", content, sha, branch: "robot-log" }) });
  if (!saved.ok) console.log(`Log not saved (${saved.status}).`);
  // GitHub pauses schedules after 60 quiet days; switching it on again resets that
  await gh(`https://api.github.com/repos/${repo}/actions/workflows/robot.yml/enable`, { method: "PUT" }).catch(() => null);
  if (failed) process.exitCode = 1;
}
main().catch((e) => { console.log(e instanceof Error ? e.message : e); process.exitCode = 1; });
