"use client";
import { useEffect, useState } from "react";
import { appLink, codeLink, publish, TOKEN_LINK } from "../lib/github";
import { setSession, useSession } from "../lib/session";
import { Button } from "./ui";
import { cn } from "../utils/cn";
import { BUILD_LABEL, PERMANENT_HOST, PERMANENT_LINK } from "../lib/links";

export const LINK = "font-semibold text-pink underline underline-offset-4";
export const FIELD = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-[16px]";

export function Working({ step }: { step: string }) {
  return <div role="status" className="rounded-xl border border-line bg-surface p-4"><p className="font-semibold">{step}</p><div className="progress mt-3 h-1.5 overflow-hidden rounded-full bg-blush"><i /></div></div>;
}

export function KeyField() {
  const { github } = useSession();
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-pink">
        <li>Make a free account at <a className={LINK} href="https://github.com/signup" target="_blank" rel="noreferrer">github.com</a>, or sign in.</li>
        <li>Open <a className={LINK} href={TOKEN_LINK} target="_blank" rel="noreferrer">this key page</a>. The right boxes are already ticked. Scroll down, tap <strong>Generate token</strong> and copy it.</li>
        <li>Paste the key here.</li>
      </ol>
      <label className="block"><span className="mb-1 block text-sm text-soft">GitHub key</span>
        <input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="ghp_" value={github} onChange={(e) => setSession({ github: e.target.value.trim() })} className={FIELD} /></label>
      <p className="text-sm text-soft">The key can change all your GitHub projects, so treat it like a password. It goes only to GitHub, is never saved, and is forgotten when you close this page.</p>
    </div>
  );
}

/** One tap: the user's own project, code and web address. */
export function PublishBox() {
  const { github, home } = useSession();
  const [name, setName] = useState(home?.repo ?? "alchemist");
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const go = async () => {
    setError("");
    setDone(false);
    if (!/^[A-Za-z0-9._-]{1,60}$/.test(name)) return setError("Use only letters, numbers and dashes in the name.");
    try {
      const h = await publish(github, name, setStep);
      setSession({ home: h });
      setDone(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again."); }
    finally { setStep(""); }
  };
  return (
    <div className="space-y-5">
      {home && (
        <div className="rounded-xl border-2 border-pink bg-surface p-4">
          <p className="font-semibold">{done ? "Your link is ready" : "Your permanent link"}</p>
          <a href={appLink(home)} target="_blank" rel="noreferrer" className="mt-1 block text-xl font-bold break-all text-pink underline underline-offset-4">{appLink(home).replace("https://", "")}</a>
          <p className="mt-2 text-[15px] text-soft">Your code: <a className={`${LINK} break-all`} href={codeLink(home)} target="_blank" rel="noreferrer">{codeLink(home).replace("https://", "")}</a></p>
          <Button className="mt-3" onClick={() => { navigator.clipboard?.writeText(appLink(home)).then(() => setCopied(true), () => setCopied(false)); }}>{copied ? "Copied" : "Copy link"}</Button>
          {done && <p className="mt-3 text-[15px] text-soft">If it shows “not found”, wait two minutes and open it again.</p>}
        </div>
      )}
      <KeyField />
      <label className="block max-w-xs"><span className="mb-1 block text-sm text-soft">Name in your link</span>
        <input value={name} autoCapitalize="none" spellCheck={false} onChange={(e) => setName(e.target.value.trim())} className={FIELD} /></label>
      {error && <p role="alert" className="font-medium text-sell">{error}</p>}
      {step ? <Working step={step} /> : <Button tone="solid" className="bg-pink hover:bg-[#a10f4c]" disabled={!github} onClick={() => void go()}>{home ? "Update my link" : "Create my link"}</Button>}
    </div>
  );
}

interface DeployStatus {
  envReady: boolean;
  envScript: string;
  bundleReady: boolean;
  live: { reachable: boolean; current: boolean; label: string | null; status: number | null };
}

export const CF_TOKEN_LINK = "https://dash.cloudflare.com/profile/api-tokens";
export const CF_DASH_LINK = "https://dash.cloudflare.com/?to=/:account/workers-and-pages";

/**
 * Updates the Cloudflare Worker behind the permanent link with this exact build (same engine, same rules),
 * or publishes to another Cloudflare account. Credentials go to Cloudflare once and are never stored.
 */
export function CloudflarePublishBox() {
  const [accountId, setAccountId] = useState("");
  const [apiToken, setApiToken] = useState("");
  const [scriptName, setScriptName] = useState("alchemist");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ url: string; verified: boolean } | null>(null);
  const [status, setStatus] = useState<DeployStatus | null | "noserver">(null);
  const [manual, setManual] = useState(false);
  const [checkUrl, setCheckUrl] = useState(PERMANENT_LINK);
  const checkHost = checkUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

  const check = async (url = checkUrl) => {
    try {
      const r = await fetch(`/api/deploy/cloudflare?url=${encodeURIComponent(url)}`, { cache: "no-store" });
      const ct = r.headers.get("content-type") ?? "";
      if (r.status === 404 || !ct.includes("application/json")) return setStatus("noserver");
      const d = (await r.json()) as DeployStatus & { ok?: boolean };
      setStatus(d.ok ? d : "noserver");
      if (d.ok && d.envScript) setScriptName(d.envScript);
    } catch {
      setStatus("noserver");
    }
  };
  useEffect(() => {
    void check(PERMANENT_LINK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deploy = async (useEnv: boolean) => {
    setError("");
    setDone(null);
    setBusy(true);
    try {
      const r = await fetch("/api/deploy/cloudflare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useEnv ? { scriptName } : { accountId, apiToken, scriptName }),
      });
      const ct = r.headers.get("content-type") ?? "";
      if (r.status === 404 || !ct.includes("application/json")) {
        throw new Error("This published copy cannot update itself. Open the Alchemist app on its server (where this build was made) and tap the update there.");
      }
      const d = (await r.json()) as { ok?: boolean; url?: string; error?: string; verified?: boolean };
      if (!r.ok || !d.ok || !d.url) throw new Error(d.error || "Deployment failed.");
      setDone({ url: d.url, verified: !!d.verified });
      void check();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cloudflare deployment failed.");
    } finally {
      setBusy(false);
    }
  };

  const live = status && status !== "noserver" ? status.live : null;
  const envReady = status !== null && status !== "noserver" && status.envReady;
  const showForm = !envReady || manual;

  return (
    <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
      <div>
        <h2 className="text-xl font-bold">Permanent link: {PERMANENT_HOST}</h2>
        <p className="mt-1 text-sm text-soft">
          Pushes this exact build (<span className="num font-semibold text-ink">{BUILD_LABEL}</span>) to the Worker named{" "}
          <span className="font-mono">{scriptName}</span> on your Cloudflare account. Everything else about the app and its engine stays as it is; only the files behind the link are replaced.
        </p>
      </div>

      <label className="block text-sm text-soft">
        Link to check (any workers.dev address you own)
        <span className="mt-1 flex flex-wrap gap-2">
          <input value={checkUrl} autoCapitalize="none" spellCheck={false} onChange={(e) => setCheckUrl(e.target.value.trim())} className={cn(FIELD, "max-w-md flex-1")} />
          <Button onClick={() => void check()}>Check</Button>
        </span>
      </label>
      <div role="status" className="rounded-lg border border-line bg-paper p-3 text-[15px]">
        {status === null && <p className="text-soft">Checking what {checkHost} is running…</p>}
        {status === "noserver" && (
          <p className="text-soft">This copy has no server behind it, so it cannot check or update the link. Open the Alchemist app on its server to push an update.</p>
        )}
        {live && !live.reachable && <p className="font-medium text-sell">The permanent link could not be reached just now (HTTP {live.status ?? "—"}). Try again in a minute.</p>}
        {live && live.reachable && live.current && (
          <p className="font-semibold text-buy">{checkHost} is already running this build. Nothing to do.</p>
        )}
        {live && live.reachable && !live.current && (
          <p>
            <span className="font-semibold text-sell">{checkHost} is still running the {live.label ?? "older build"}.</span>{" "}
            <span className="text-soft">Update it below with the Account ID and token of the account that owns it (worker name alchemist).</span>
          </p>
        )}
      </div>

      {done && (
        <div className="rounded-lg border-2 border-pink bg-paper p-3">
          <p className="text-sm font-semibold">{done.verified ? "Updated and verified: the link now serves this build." : "Uploaded. Cloudflare's edge can take a minute to switch; reload the link shortly."}</p>
          <a href={done.url} target="_blank" rel="noreferrer" className="mt-1 block break-all text-lg font-bold text-pink underline underline-offset-4">
            {done.url}
          </a>
        </div>
      )}

      {envReady && !manual && (
        <div className="space-y-2">
          <p className="text-sm text-soft">Cloudflare secrets are set on this server, so no typing is needed.</p>
          {busy ? (
            <Working step={`Uploading to ${scriptName} and verifying the link`} />
          ) : (
            <Button tone="solid" className="bg-pink hover:bg-[#a10f4c]" onClick={() => void deploy(true)}>
              Update {PERMANENT_HOST} now
            </Button>
          )}
          <button type="button" onClick={() => setManual(true)} className="block text-sm font-semibold underline underline-offset-4">
            Use a different Cloudflare account instead
          </button>
        </div>
      )}

      {showForm && status !== "noserver" && (
        <div className="space-y-4">
          <ol className="list-decimal space-y-2 pl-6 text-[15px] marker:font-bold marker:text-pink">
            <li>
              Open <a className={LINK} href={CF_DASH_LINK} target="_blank" rel="noreferrer">Workers &amp; Pages</a> in your Cloudflare dashboard and copy the <strong>Account ID</strong> from the right-hand column.
            </li>
            <li>
              Open <a className={LINK} href={CF_TOKEN_LINK} target="_blank" rel="noreferrer">API Tokens</a>, tap <strong>Create Token</strong>, pick the <strong>Edit Cloudflare Workers</strong> template, create it and copy it.
            </li>
            <li>Paste both here and tap update. They go to Cloudflare once and are forgotten when you leave the page.</li>
          </ol>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">
              <span className="mb-1 block text-soft">Cloudflare Account ID</span>
              <input value={accountId} autoCapitalize="none" spellCheck={false} onChange={(e) => setAccountId(e.target.value.trim())} placeholder="32-character ID" className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-soft">Cloudflare API Token</span>
              <input type="password" autoComplete="off" value={apiToken} onChange={(e) => setApiToken(e.target.value.trim())} placeholder="Edit Workers token" className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-soft">Worker name</span>
              <input value={scriptName} autoCapitalize="none" spellCheck={false} onChange={(e) => setScriptName(e.target.value.trim())} placeholder="alchemist" className={FIELD} />
            </label>
          </div>
          <p className="text-sm text-soft">
            Prefer not to type them each time? Add <span className="font-mono">CLOUDFLARE_ACCOUNT_ID</span> and <span className="font-mono">CLOUDFLARE_API_TOKEN</span> as secrets of this app and the update becomes one tap.
          </p>
          {busy ? (
            <Working step={`Uploading to ${scriptName} and verifying the link`} />
          ) : (
            <Button tone="solid" className="bg-pink hover:bg-[#a10f4c]" disabled={!accountId || !apiToken} onClick={() => void deploy(false)}>
              Update {scriptName === "alchemist" ? PERMANENT_HOST : `${scriptName} on Cloudflare`}
            </Button>
          )}
        </div>
      )}

      {error && <p role="alert" className="text-sm font-medium text-sell">{error}</p>}
    </div>
  );
}

interface ClaimableView {
  accountName: string;
  claimUrl: string;
  claimExpiresAt: string;
  accountExpiresAt: string;
  scriptName: string;
  previewUrl: string;
  deployedAt: string;
  verified: boolean;
  minutesLeft: number;
}

/**
 * Publish first, sign in afterwards: this build is deployed to a temporary Cloudflare account and Cloudflare hands back
 * a claim link. Opening it and signing in makes the account, and the Worker in it, yours for good.
 */
export function ClaimBox() {
  const [status, setStatus] = useState<"loading" | "ready" | "noserver">("loading");
  const [claim, setClaim] = useState<ClaimableView | null>(null);
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  const load = async () => {
    try {
      const r = await fetch("/api/deploy/claim", { cache: "no-store" });
      const ct = r.headers.get("content-type") ?? "";
      if (r.status === 404 || !ct.includes("application/json")) return setStatus("noserver");
      const d = (await r.json()) as { ok?: boolean; claimable?: ClaimableView | null };
      if (!d.ok) return setStatus("noserver");
      setClaim(d.claimable ?? null);
      setStatus("ready");
    } catch {
      setStatus("noserver");
    }
  };
  useEffect(() => {
    void load();
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const minutesLeft = claim ? Math.max(0, Math.floor((Date.parse(claim.claimExpiresAt) - Date.now()) / 60000)) : 0;
  void tick;
  const open = !!claim && minutesLeft > 0;

  const publish = async () => {
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/deploy/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept: true, scriptName: "alchemist" }),
      });
      const ct = r.headers.get("content-type") ?? "";
      if (r.status === 404 || !ct.includes("application/json")) {
        throw new Error("This published copy cannot publish itself. Open the Alchemist app on its server (where this build was made).");
      }
      const d = (await r.json()) as { ok?: boolean; error?: string; claimable?: ClaimableView };
      if (!r.ok || !d.ok || !d.claimable) throw new Error(d.error || "Publishing failed.");
      setClaim(d.claimable);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publishing failed.");
    } finally {
      setBusy(false);
    }
  };

  if (status === "noserver") return null;

  return (
    <div className="space-y-4 rounded-xl border-2 border-pink bg-surface p-4">
      <div>
        <h2 className="text-xl font-bold">Publish now, claim it by signing in</h2>
        <p className="mt-1 text-sm text-soft">
          No keys needed. This build (<span className="num font-semibold text-ink">{BUILD_LABEL}</span>) is put live on a temporary Cloudflare account, and Cloudflare gives you a
          claim link. Open it, sign in to Cloudflare, and the Worker is yours for good. The claim link works for 60 minutes; if it runs out, publish again for a fresh one.
        </p>
      </div>

      {status === "loading" && <p className="text-sm text-soft">Checking for a waiting claim link…</p>}

      {open && claim && (
        <div className="space-y-3 rounded-lg border border-line bg-paper p-3">
          <p className="text-sm">
            <span className="font-semibold text-buy">Live now:</span>{" "}
            <a href={claim.previewUrl} target="_blank" rel="noreferrer" className="break-all font-semibold underline underline-offset-4">
              {claim.previewUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
            <span className="text-soft">{claim.verified ? " · serving this build" : " · switching on at the edge, reload in a moment"}</span>
          </p>
          <a
            href={claim.claimUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-pink px-4 text-center text-[16px] font-bold text-white hover:bg-[#a10f4c]"
          >
            Claim it: sign in to Cloudflare
          </a>
          <p className="num text-sm text-soft">
            Claim within <strong className="text-ink">{minutesLeft} min</strong> (until {new Date(claim.claimExpiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}). Account name on Cloudflare:{" "}
            <span className="font-mono">{claim.accountName}</span>. Anyone with the claim link can claim it, so keep it to yourself.
          </p>
        </div>
      )}

      {claim && !open && <p className="text-sm font-medium text-sell">The last claim link has expired and Cloudflare removed that temporary copy. Publish again for a new one.</p>}

      {status === "ready" && (
        <div className="space-y-3">
          <label className="flex items-start gap-3 text-[15px]">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-1 size-5 accent-[#c4175f]" />
            <span>
              Creating the temporary account means accepting Cloudflare&rsquo;s{" "}
              <a className={LINK} href="https://www.cloudflare.com/terms/" target="_blank" rel="noreferrer">Terms of Service</a> and{" "}
              <a className={LINK} href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">Privacy Policy</a>.
            </span>
          </label>
          {busy ? (
            <Working step={open ? "Re-publishing to the same temporary account" : "Solving Cloudflare's puzzle, creating the account and uploading (about a minute)"} />
          ) : (
            <Button tone="solid" className="bg-pink hover:bg-[#a10f4c]" disabled={!accept} onClick={() => void publish()}>
              {open ? "Publish again to the same claim link" : "Publish to Cloudflare now"}
            </Button>
          )}
        </div>
      )}

      {error && <p role="alert" className="text-sm font-medium text-sell">{error}</p>}

      <details className="text-sm text-soft">
        <summary className="cursor-pointer font-semibold text-ink">What happens after I claim?</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-pink">
          <li>The claimed account appears in your Cloudflare dashboard next to your existing one, and the Worker keeps the address shown above as its permanent link.</li>
          <li>Your old address keeps serving the old build until you either update it with a token in the next box, or move the <span className="font-mono">wide-mortarboard</span> name: in the old account open Workers &amp; Pages → your subdomain → Change (rename it), then set <span className="font-mono">wide-mortarboard</span> as the subdomain of the claimed account.</li>
          <li>Nothing from the claimed account is kept here: no keys, no access. Further updates go through this page again.</li>
        </ul>
      </details>
    </div>
  );
}
