"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Globe } from "lucide-react";

function normalizeBaseUrl(value: string) {
  const v = value.trim();
  if (!v) return "";
  try {
    const url = v.includes("://") ? new URL(v) : new URL(`https://${v}`);
    return url.origin;
  } catch {
    return "";
  }
}

function isValidBaseUrl(value: string) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function EmbedCodeCard({
  vendorId,
  widgetUrl,
}: {
  vendorId: string;
  widgetUrl: string;
}) {
  const storageKey = `chatbot_embed_domain_${vendorId}`;
  const [domainInput, setDomainInput] = useState("");
  const [savedDomain, setSavedDomain] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem(storageKey) || "";
      if (v) {
        setDomainInput(v);
        setSavedDomain(v);
      }
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  const normalized = useMemo(() => normalizeBaseUrl(domainInput), [domainInput]);
  const domainValid = !!normalized && isValidBaseUrl(normalized);

  const embedCode = useMemo(() => {
    if (!savedDomain) return "";
    return `<script src="${savedDomain}/embed.js" data-vendor-id="${vendorId}" defer></script>`;
  }, [savedDomain, vendorId]);

  function handleSaveDomain() {
    const d = normalizeBaseUrl(domainInput);
    if (!domainInput.trim()) {
      setError("Please enter your domain.");
      return;
    }
    if (!d || !isValidBaseUrl(d)) {
      setError("Please enter a valid domain (e.g. example.com or https://example.com).");
      return;
    }
    setError(null);
    setSavedDomain(d);
    setDomainInput(d);
    try {
      localStorage.setItem(storageKey, d);
    } catch {
      /* ignore */
    }
  }

  async function handleCopy() {
    if (!embedCode) return;
    await navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <Globe className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-pioneer-heading">Website domain</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your domain. It will replace the script URL domain in the embed code.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-foreground">Domain</span>
            <input
              value={domainInput}
              onChange={(e) => {
                setDomainInput(e.target.value);
                setError(null);
                setCopied(false);
              }}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
            />
          </label>

          {domainInput.trim() && (
            <p className={`text-xs ${domainValid ? "text-muted-foreground" : "text-red-600"}`}>
              {domainValid ? `Script domain: ${normalized}` : "Enter a valid domain like example.com"}
            </p>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveDomain}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95"
            >
              Save domain
            </button>
            {!savedDomain && widgetUrl && (
              <button
                type="button"
                onClick={() => { setDomainInput(widgetUrl); setError(null); }}
                className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Use default domain
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <h2 className="font-semibold text-pioneer-heading">Embed script</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste this before <code className="rounded bg-muted px-1 py-0.5 text-xs">&lt;/body&gt;</code> on every page of your website.
        </p>

        {!savedDomain ? (
          <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
            Add and save your domain first to generate the embed script.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-gray-900 p-4 text-sm text-green-400">
              {embedCode}
            </pre>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!embedCode}
              className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied!" : "Copy code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
