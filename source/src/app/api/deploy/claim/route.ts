import { NextResponse } from "next/server";
import { bundleReady, createClaimableDeployment, currentClaimable, DEFAULT_SCRIPT, toView } from "@/lib/cloudflare";
import { BUILD_LABEL } from "@/lib/links";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET: the claimable deployment that is currently waiting to be claimed, if its window is still open.
 * The claim URL is a bearer credential: it is only ever shown to whoever can open this private app.
 */
export async function GET() {
  const d = await currentClaimable().catch(() => null);
  return NextResponse.json({ ok: true, buildLabel: BUILD_LABEL, bundleReady: bundleReady(), claimable: d ? toView(d) : null });
}

/**
 * POST: deploy this build to a temporary Cloudflare account (no login needed) and return the claim link.
 * Opening the link and signing in makes the account, and the Worker in it, the owner's for good.
 * Creating the account accepts Cloudflare's Terms of Service and Privacy Policy, which the UI asks for first.
 */
export async function POST(req: Request) {
  try {
    const body = ((await req.json().catch(() => ({}))) ?? {}) as { accept?: boolean; scriptName?: string };
    if (body.accept !== true) {
      return NextResponse.json({ error: "Please accept Cloudflare's Terms of Service and Privacy Policy first." }, { status: 400 });
    }
    const scriptName = ((body.scriptName || "").trim() || DEFAULT_SCRIPT).toLowerCase();
    if (!/^[a-z0-9-]{1,63}$/.test(scriptName)) {
      return NextResponse.json({ error: "Worker name must use lowercase letters, numbers, and dashes only." }, { status: 400 });
    }
    if (!bundleReady()) {
      return NextResponse.json({ error: "Standalone worker bundle is missing. Run node scripts/build-standalone.mjs first." }, { status: 500 });
    }
    const d = await createClaimableDeployment(scriptName);
    return NextResponse.json({ ok: true, buildLabel: BUILD_LABEL, claimable: toView(d) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Temporary deployment failed." }, { status: 500 });
  }
}
