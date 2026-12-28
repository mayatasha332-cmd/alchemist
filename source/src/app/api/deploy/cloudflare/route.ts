import { NextResponse } from "next/server";
import { bundleReady, DEFAULT_SCRIPT, liveBuild, uploadWorker, waitForBuild } from "@/lib/cloudflare";
import { BUILD_LABEL, PERMANENT_LINK } from "@/lib/links";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

interface DeployBody {
  accountId?: string;
  apiToken?: string;
  scriptName?: string;
}

const envAccount = () => (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim();
const envToken = () => (process.env.CLOUDFLARE_API_TOKEN ?? "").trim();
const envScript = () => (process.env.CLOUDFLARE_WORKER_NAME ?? DEFAULT_SCRIPT).trim().toLowerCase();

/**
 * GET: status for the Code tab. Says whether this server holds Cloudflare secrets (one-tap update) and which
 * build the permanent link is serving right now. Never returns the secrets themselves.
 */
export async function GET(req: Request) {
  const wanted = new URL(req.url).searchParams.get("url") ?? "";
  const target = /^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(wanted) ? wanted : PERMANENT_LINK;
  const live = await liveBuild(target);
  return NextResponse.json({
    ok: true,
    permanentLink: target,
    buildLabel: BUILD_LABEL,
    bundleReady: bundleReady(),
    envReady: !!(envAccount() && envToken()),
    envScript: envScript(),
    live,
  });
}

/**
 * POST: update an existing Worker on the owner's own account. Credentials come from the request body, or from the
 * server's CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN secrets when the body leaves them out. Nothing is persisted.
 * The exact same engine that runs here is uploaded: the single-file app plus the worker, both regenerated on every build.
 */
export async function POST(req: Request) {
  try {
    const body = ((await req.json().catch(() => ({}))) ?? {}) as DeployBody;
    const accountId = (body.accountId || "").trim() || envAccount();
    const apiToken = (body.apiToken || "").trim() || envToken();
    const scriptName = ((body.scriptName || "").trim() || envScript() || DEFAULT_SCRIPT).toLowerCase();

    if (!/^[a-f0-9]{32}$/i.test(accountId)) {
      return NextResponse.json(
        {
          error: accountId
            ? "Cloudflare Account ID must be a 32-character hex ID (Cloudflare Dashboard → Workers & Pages → right-hand column)."
            : "No Cloudflare Account ID. Paste it here, or add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN as secrets of this app for a one-tap update.",
        },
        { status: 400 },
      );
    }
    if (!apiToken) {
      return NextResponse.json({ error: "Cloudflare API Token is required (template: Edit Cloudflare Workers)." }, { status: 400 });
    }
    if (!/^[a-z0-9-]{1,63}$/.test(scriptName)) {
      return NextResponse.json({ error: "Worker name must use lowercase letters, numbers, and dashes only." }, { status: 400 });
    }
    if (!bundleReady()) {
      return NextResponse.json({ error: "Standalone worker bundle is missing. Run node scripts/build-standalone.mjs first." }, { status: 500 });
    }

    const liveUrl = await uploadWorker(accountId, apiToken, scriptName);
    const verified = await waitForBuild(liveUrl, 5);
    return NextResponse.json({ ok: true, url: liveUrl, scriptName, verified, buildLabel: BUILD_LABEL });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Cloudflare deployment failed.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("Cloudflare upload failed") ? 400 : 500 });
  }
}
