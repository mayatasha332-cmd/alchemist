import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "../components/AppShell";
import { CodePage } from "../components/CodePage";
import { LiveScanner } from "../components/LiveScanner";
import { PhotoScanner } from "../components/PhotoScanner";
import { RobotPage } from "../components/RobotPage";
import { RulesPage } from "../components/RulesPage";
import { SavedPage } from "../components/SavedPage";

// Capture the unmounted standalone HTML before React renders into #root,
// so "Save the whole app" and "Create my link" work even offline on Cloudflare/GitHub Pages.
if (typeof document !== "undefined" && !window.__ALCHEMIST_SINGLEFILE_HTML__) {
  window.__ALCHEMIST_SINGLEFILE_HTML__ = "<!doctype html>\n" + document.documentElement.outerHTML;
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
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
  </StrictMode>,
);
