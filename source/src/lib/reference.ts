/** The real published charts the photo reader was tested on. Pictures load from TradingView. */
export interface Reference { id: string; market: string; frame: string; result: string; strategy: string }
const url = (id: string, size: string) => `https://s3.tradingview.com/${id[0].toLowerCase()}/${id}_${size}.png`;
export const picture = (r: Reference) => url(r.id, "mid");
export const fullPicture = (r: Reference) => url(r.id, "big");
export const REFERENCES: Reference[] = [
  { id: "3vzAwLUw", market: "XAUUSD", frame: "H1", result: "113 candles read. Sell level found, but price was still far away.", strategy: "Sell, Quasimodo" },
  { id: "6ARfKa51", market: "XAUUSD", frame: "M15", result: "70 candles read. Buy level found, but price was still far away.", strategy: "Buy, Quasimodo" },
  { id: "76VaBJgS", market: "XAUUSD", frame: "H8", result: "106 candles read, with a warning to check the outlines.", strategy: "Buy, Master institutional model" },
  { id: "70ib4Scy", market: "EURUSD", frame: "W1", result: "250 candles read on a logarithmic scale. Price was still far away.", strategy: "Sell, RBS / SBR retest" },
  { id: "Bpaj0dNE", market: "EURUSD", frame: "H1", result: "230 candles read. Liquidity had not been swept yet.", strategy: "Buy, RBS / SBR retest" },
  { id: "aucIcac6", market: "EURUSD", frame: "H1", result: "256 candles read. All three candidates broke a rule.", strategy: "No valid setup" },
  { id: "C03olCmR", market: "EURUSD", frame: "H1", result: "96 candles read. Both candidates broke a rule.", strategy: "No valid setup" },
  { id: "0wG76Hli", market: "XAUUSD", frame: "M30", result: "Refused. The candles are only 2 to 3 pixels wide.", strategy: "Too zoomed out" },
  { id: "ASH1a1gk", market: "XAUUSD", frame: "M30", result: "Refused. The candles are only 2 to 3 pixels wide.", strategy: "Too zoomed out" },
  { id: "96GbPQg2", market: "EURUSD", frame: "H4", result: "Refused. The candles are too small and the scale is unreadable.", strategy: "Too zoomed out" },
];

const EVENT = "alchemist-scan";
export const requestScan = (r: Reference) => { location.hash = "#photo"; window.dispatchEvent(new CustomEvent(EVENT, { detail: r })); };
export function onScanRequest(f: (r: Reference) => void) {
  const g = (e: Event) => f((e as CustomEvent<Reference>).detail);
  window.addEventListener(EVENT, g);
  return () => window.removeEventListener(EVENT, g);
}
