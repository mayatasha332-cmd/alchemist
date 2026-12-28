"use client";
import { useEffect, useState, type ComponentType } from "react";
import { BUILD_LABEL, PERMANENT_HOST, PERMANENT_LINK } from "../lib/links";
import { cn } from "../utils/cn";

const TABS = [
  { id: "photo", label: "Photo", d: "M4 7h3l1.5-2h7L17 7h3v12H4zM12 16.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z" },
  { id: "live", label: "Live", d: "M7 4v3M7 15v4M5 7h4v8H5zM17 5v4M17 16v3M15 9h4v7h-4z" },
  { id: "saved", label: "Saved", d: "M6 4h12v16l-6-4.5L6 20z" },
  { id: "robot", label: "Robot", d: "M5 9h14v10H5zM12 9V5M9 13.5v1.5M15 13.5v1.5M2.5 13v3M21.5 13v3" },
  { id: "rules", label: "Rules", d: "M5 5h14M5 12h14M5 19h9" },
  { id: "code", label: "Code", d: "M9 7l-5 5 5 5M15 7l5 5-5 5" },
] as const;

type Tab = (typeof TABS)[number]["id"];
const fromHash = (): Tab =>
  typeof location === "undefined" ? "photo" : TABS.find((t) => "#" + t.id === location.hash)?.id ?? "photo";

export interface AppTabs {
  PhotoScanner: ComponentType;
  LiveScanner: ComponentType<{ dark?: boolean }>;
  SavedPage: ComponentType;
  RobotPage: ComponentType;
  RulesPage: ComponentType;
  CodePage: ComponentType;
}

export function AppShell({ tabs }: { tabs: AppTabs }) {
  const { PhotoScanner, LiveScanner, SavedPage, RobotPage, RulesPage, CodePage } = tabs;
  const [tab, setTab] = useState<Tab>("photo");
  const [liveOpened, setLiveOpened] = useState(false);
  const [robotOpened, setRobotOpened] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const initialTab = fromHash();
    setTab(initialTab);
    if (initialTab === "live") setLiveOpened(true);
    if (initialTab === "robot") setRobotOpened(true);
    try {
      if (localStorage.getItem("alchemist-theme") === "dark") setDark(true);
    } catch {
      /* ignore storage errors */
    }
    const f = () => {
      const t = fromHash();
      setTab(t);
      if (t === "live") setLiveOpened(true);
      if (t === "robot") setRobotOpened(true);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("alchemist-theme", dark ? "dark" : "light");
    } catch {
      /* ignore storage errors */
    }
  }, [dark]);

  return (
    <div className="min-h-dvh pb-28 sm:pb-16">
      <header className="z-20 border-b border-line bg-paper sm:sticky sm:top-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
          <a href="#photo" className="flex items-center gap-2.5 text-xl font-bold text-ink">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M4 18L20 6" stroke="currentColor" />
              <path d="M4 6l16 12" stroke="#c4175f" />
            </svg>
            Alchemist
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:border-ink"
            >
              {dark ? "Light" : "Dark"}
            </button>
            <nav
              aria-label="Main"
              className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0"
            >
              <ul className="grid grid-cols-6 sm:flex sm:gap-1">
                {TABS.map((t) => (
                  <li key={t.id}>
                    <a
                      href={"#" + t.id}
                      aria-current={tab === t.id ? "page" : undefined}
                      className={cn(
                        "flex min-h-15 flex-col items-center justify-center gap-0.5 text-sm font-semibold sm:min-h-11 sm:rounded-lg sm:px-4 sm:text-[15px]",
                        tab === t.id ? "text-pink sm:bg-blush" : "text-soft hover:text-ink",
                      )}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-6 sm:hidden"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d={t.d} />
                      </svg>
                      {t.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-7 sm:px-6 sm:pt-10">
        <div hidden={tab !== "photo"}>
          <PhotoScanner />
        </div>
        {liveOpened && (
          <div hidden={tab !== "live"}>
            <LiveScanner dark={dark} />
          </div>
        )}
        {tab === "saved" && <SavedPage />}
        {robotOpened && (
          <div hidden={tab !== "robot"}>
            <RobotPage />
          </div>
        )}
        {tab === "rules" && <RulesPage />}
        {tab === "code" && <CodePage />}
        <footer className="mt-16 border-t border-line pt-5 text-sm text-soft">
          <p>
            Alchemist checks charts against the verified Pages 1–154 rules. It is an analysis and planning platform — never financial advice or automatic trade execution.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="num rounded-md border border-line px-2 py-0.5 font-semibold text-ink">{BUILD_LABEL}</span>
            <a href={PERMANENT_LINK} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4 hover:text-ink">
              Permanent link: {PERMANENT_HOST}
            </a>
            <a href="#code" className="font-semibold underline underline-offset-4 hover:text-ink">
              Update that link with this build
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}
