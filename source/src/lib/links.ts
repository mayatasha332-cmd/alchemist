/** The published Cloudflare Worker this build updates (Code tab → Cloudflare box, worker name "alchemist"). */
export const PERMANENT_LINK = "https://alchemist.wide-mortarboard.workers.dev/";
/** Hostname only, for display. */
export const PERMANENT_HOST = PERMANENT_LINK.replace(/^https?:\/\//, "").replace(/\/$/, "");
/** Bump when the engine rules change so a phone can tell which build it is running. */
export const BUILD_LABEL = "Build 2026.12g · Robot connects through your own MT5 Gateway";
