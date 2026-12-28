/**
 * Small client for the owner's own MT5 Gateway (MetaApi-style REST, `auth-token` header).
 * Works in the browser and in Node.
 *
 * In the browser every call goes through this app's own /api/gateway relay, because the
 * gateway does not send CORS headers. In Node (the robot on GitHub) calls go direct.
 * The token is never stored by the relay; it is forwarded once and forgotten.
 */
export const DEFAULT_GATEWAY = "https://mt5-gateway-live.netlify.app";

export interface MtAccount { _id: string; name: string; login: string; server: string; region: string; state: string; connectionStatus: string; type: string; version: number }
export interface AccountInfo { equity: number; balance: number; currency: string; tradeAllowed?: boolean; type?: string }
export interface Position { id: string; symbol: string; type: string; volume?: number; profit: number; openPrice?: number; stopLoss?: number; takeProfit?: number }
export interface Ticker { symbol: string; bid?: number; ask?: number; time?: string }
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

interface RawAccount { id?: string | number; _id?: string; name?: string; login?: string | number; server?: string; state?: string; connectionStatus?: string; type?: string; tradeMode?: number; region?: string }
interface RawInfo { equity?: number; balance?: number; currency?: string; tradeAllowed?: boolean; type?: string; tradeMode?: number; demo?: boolean; account?: RawInfo }

const modeName = (a: { type?: string; tradeMode?: number; demo?: boolean }): string => {
  if (typeof a.type === "string" && a.type.startsWith("ACCOUNT_TRADE_MODE")) return a.type;
  if (a.demo === true) return "ACCOUNT_TRADE_MODE_DEMO";
  if (a.tradeMode === 0) return "ACCOUNT_TRADE_MODE_DEMO";
  if (a.tradeMode === 1) return "ACCOUNT_TRADE_MODE_CONTEST";
  if (a.tradeMode === 2) return "ACCOUNT_TRADE_MODE_REAL";
  return a.type ?? "";
};

const normAccount = (a: RawAccount): MtAccount => {
  const state = a.state ?? "DEPLOYED";
  return {
    _id: String(a.id ?? a._id ?? ""),
    name: a.name ?? "",
    login: String(a.login ?? ""),
    server: a.server ?? "",
    region: a.region ?? "",
    state,
    connectionStatus: a.connectionStatus ?? (state === "DEPLOYED" ? "CONNECTED" : "DISCONNECTED"),
    type: modeName(a),
    version: 5,
  };
};

export class Gateway {
  readonly base: string;
  private token: string;
  private proxy: boolean;
  private doFetch: Fetch;
  private wait: (ms: number) => Promise<void>;
  private accountId = "";

  constructor(base: string, token: string, opts: { proxy?: boolean; fetch?: Fetch; wait?: (ms: number) => Promise<void> } = {}) {
    const b = (base || DEFAULT_GATEWAY).trim().replace(/\/+$/, "");
    if (!/^https?:\/\/[^\s]+$/i.test(b)) throw new Error("The gateway address must start with https://");
    this.base = b;
    this.token = token.trim();
    this.proxy = opts.proxy ?? (typeof window !== "undefined");
    this.doFetch = opts.fetch ?? ((u, i) => fetch(u, i));
    this.wait = opts.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  /** Reads are retried when busy. Writes never are: a repeat could send an order twice. */
  private async call<T>(path: string, body?: unknown): Promise<T> {
    for (let n = 0; ; n++) {
      let ok: boolean, status: number, data: unknown;
      try {
        if (this.proxy) {
          const res = await this.doFetch("/api/gateway", {
            method: "POST",
            signal: AbortSignal.timeout(60000),
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ url: this.base, path, method: body ? "POST" : "GET", token: this.token, body }),
          });
          const env = (await res.json()) as { ok?: boolean; status?: number; data?: unknown; error?: string };
          ok = !!env.ok; status = env.status ?? 0; data = env.data;
          if (!status && env.error) throw new Error(env.error);
        } else {
          const res = await this.doFetch(this.base + path, {
            method: body ? "POST" : "GET",
            signal: AbortSignal.timeout(body ? 60000 : 45000),
            headers: { "auth-token": this.token, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
          ok = res.ok; status = res.status;
          const text = await res.text();
          try { data = JSON.parse(text); } catch { data = text; }
        }
      } catch (e) {
        if (body || n >= 2) throw new Error(e instanceof Error && e.message && !/fetch|network|abort|timeout/i.test(e.message) ? e.message : "The gateway did not answer. Check the address and try again.");
        await this.wait(2000 * (n + 1));
        continue;
      }
      if (ok) return data as T;
      if (!body && n < 2 && (status === 429 || status >= 500)) { await this.wait(5000 * (n + 1)); continue; }
      if (status === 401) throw new Error("The gateway did not accept the token. Open its dashboard, create a fresh bot token and paste it here.");
      if (status === 403) throw new Error("This gateway token is not allowed to do that. Create one with trading access.");
      if (status === 404) throw new Error("The gateway cannot find this account or symbol. Check that the account is switched on.");
      if (status === 429) throw new Error("The gateway says there were too many requests.");
      const msg = typeof data === "object" && data !== null ? ((data as { error?: string; message?: string }).error ?? (data as { message?: string }).message ?? "") : String(data ?? "");
      throw new Error(`Gateway error ${status}${msg ? `: ${String(msg).slice(0, 160)}` : ""}`);
    }
  }

  private rpc<T>(method: string, payload?: unknown): Promise<T> {
    if (!this.accountId) throw new Error("Account is not open.");
    return this.call<T>(`/api/v1/accounts/${encodeURIComponent(this.accountId)}/rpc/${method}`, payload);
  }

  async accounts(): Promise<MtAccount[]> {
    const data = await this.call<{ accounts?: RawAccount[] } | RawAccount[]>("/api/v1/accounts");
    const list = Array.isArray(data) ? data : (data.accounts ?? []);
    return list.map(normAccount);
  }

  async open(id: string): Promise<MtAccount> {
    const list = await this.accounts();
    const a = list.find((x) => x._id === id);
    if (!a) throw new Error("The gateway cannot find this account. Refresh the list and choose it again.");
    this.accountId = a._id;
    return a;
  }

  async info(): Promise<AccountInfo> {
    const raw0 = await this.rpc<RawInfo>("getAccountInformation");
    const raw = raw0.account ?? raw0;
    return {
      equity: Number(raw.equity ?? raw.balance ?? 0),
      balance: Number(raw.balance ?? raw.equity ?? 0),
      currency: raw.currency ?? "USD",
      tradeAllowed: raw.tradeAllowed !== false,
      type: modeName(raw),
    };
  }

  async tickers(): Promise<Ticker[]> {
    const data = await this.rpc<Ticker[] | { tickers?: Ticker[] }>("getTickers");
    return Array.isArray(data) ? data : (data.tickers ?? []);
  }

  async symbols(): Promise<string[]> {
    const t = await this.tickers();
    return [...new Set(t.map((x) => x.symbol).filter((s): s is string => typeof s === "string" && s.length > 0))];
  }

  positions() { return this.rpc<Position[]>("getPositions"); }
}
