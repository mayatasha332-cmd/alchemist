"use client";
import { useState } from "react";
import { getAppHtml, save, SOURCE, zip } from "../lib/bundle";
import { ClaimBox, CloudflarePublishBox, PublishBox } from "./Publish";
import { Button, Select } from "./ui";

export function CodePage() {
  const [path, setPath] = useState("src/engine/engines.ts");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const file = SOURCE.find((f) => f.path === path) ?? SOURCE[0];
  const saveApp = async () => {
    const html = await getAppHtml();
    if (!html) return setMsg("Open the published version of this page to save the app.");
    save(new Blob([html], { type: "text/html" }), "index.html");
    setMsg("Saved as index.html. If nothing appeared, open this site directly in Chrome or Safari and try again.");
  };
  const saveZip = () => {
    save(zip(SOURCE), "alchemist-source.zip");
    setMsg("Saved as alchemist-source.zip. If nothing appeared, open this site directly in Chrome or Safari and try again.");
  };
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-bold">Your own permanent link</h1>
      <p className="mt-3 text-lg text-soft">
        Push this build to the permanent link on Cloudflare, or put the whole app and all of its code on your own free GitHub account. Either link is yours and keeps working without this site or a laptop.
      </p>
      <div className="mt-6 space-y-6">
        <ClaimBox />
        <CloudflarePublishBox />
      </div>

      <details className="mt-8 rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer font-semibold">Or publish a GitHub Pages link instead</summary>
        <div className="mt-4">
          <PublishBox />
        </div>
      </details>

      <h2 className="mt-12 text-2xl font-bold">Keep a copy on your phone</h2>
      <p className="mt-2 text-soft">The app is one file that opens in most phone browsers. The source is a zip.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={() => void saveApp()}>Save the whole app</Button>
        <Button onClick={saveZip}>Save the source code</Button>
      </div>
      {msg && (
        <p role="status" className="mt-3 text-[15px] font-medium">
          {msg}
        </p>
      )}

      <h2 className="mt-10 text-2xl font-bold">Read the source</h2>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <Select
          label="File"
          value={file.path}
          onChange={(v) => {
            setPath(v);
            setCopied(false);
          }}
          options={SOURCE.map((f) => ({ value: f.path, label: f.path }))}
        />
        <Button
          onClick={() => {
            navigator.clipboard?.writeText(file.text).then(
              () => setCopied(true),
              () => setMsg("Copying is blocked here. Press and hold the code to select it."),
            );
          }}
        >
          {copied ? "Copied" : "Copy file"}
        </Button>
      </div>
      <pre tabIndex={0} aria-label={file.path} className="mt-3 max-h-[60vh] overflow-auto rounded-xl border border-line bg-surface p-4 text-[13px] leading-relaxed">
        <code>{file.text}</code>
      </pre>
    </div>
  );
}
