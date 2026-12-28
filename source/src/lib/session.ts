"use client";
import { useSyncExternalStore } from "react";
import { loadHome, saveHome, type Home } from "./github";

/** Keys live in memory only. They are gone when the page is closed. */
interface Session { github: string; home: Home | null }
const SERVER_STATE: Session = { github: "", home: null };
let state: Session = typeof window === "undefined" ? SERVER_STATE : { github: "", home: loadHome() };
const subs = new Set<() => void>();
export function setSession(p: Partial<Session>) {
  state = { ...state, ...p };
  if (p.home) saveHome(p.home);
  subs.forEach((f) => f());
}
export const useSession = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => SERVER_STATE,
  );
