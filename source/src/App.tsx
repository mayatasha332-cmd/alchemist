"use client";
import dynamic from "next/dynamic";
import { AppShell } from "./components/AppShell";
import { PhotoScanner } from "./components/PhotoScanner";

const TabLoading = () => (
  <div role="status" className="rounded-xl border border-line bg-surface p-5">
    <p className="font-semibold">Loading module</p>
    <div className="progress mt-3 h-1.5 overflow-hidden rounded-full bg-blush">
      <i />
    </div>
  </div>
);

const LiveScanner = dynamic(() => import("./components/LiveScanner").then((m) => m.LiveScanner), { loading: TabLoading });
const SavedPage = dynamic(() => import("./components/SavedPage").then((m) => m.SavedPage), { loading: TabLoading });
const RobotPage = dynamic(() => import("./components/RobotPage").then((m) => m.RobotPage), { loading: TabLoading });
const RulesPage = dynamic(() => import("./components/RulesPage").then((m) => m.RulesPage), { loading: TabLoading });
const CodePage = dynamic(() => import("./components/CodePage").then((m) => m.CodePage), { loading: TabLoading });

export default function App() {
  return (
    <AppShell
      tabs={{
        PhotoScanner,
        LiveScanner,
        SavedPage,
        RobotPage,
        RulesPage,
        CodePage,
      }}
    />
  );
}
