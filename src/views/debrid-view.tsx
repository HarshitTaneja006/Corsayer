"use client";

import * as React from "react";
import {
  Anchor, Plus, Trash2, Loader2, CheckCircle2, AlertCircle, Zap,
  KeyRound, Eye, EyeOff, Shield, ExternalLink, Activity, Cpu,
  Check, X, Crown, BookOpen, ChevronRight,
} from "lucide-react";
import { DEBRID_META } from "@/lib/debrid-meta";
import type { DebridProviderKey, DebridProvider } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const PROVIDER_KEYS: DebridProviderKey[] = ["real-debrid", "premiumize", "alldebrid"];

const COMPARISON_ROWS: { key: string; label: string; type: "text" | "boolean" }[] = [
  { key: "price", label: "Monthly Price", type: "text" },
  { key: "cacheSize", label: "Torrent Cache Size", type: "text" },
  { key: "maxSpeed", label: "Max Download Speed", type: "text" },
  { key: "maxDownloads", label: "Simultaneous Downloads", type: "text" },
  { key: "usenet", label: "Usenet Support", type: "boolean" },
  { key: "cloudStorage", label: "Cloud Storage", type: "text" },
  { key: "rateLimit", label: "API Rate Limit", type: "text" },
];

function ComparisonTable() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/40">
      <div className="border-b border-border/60 bg-grid px-5 py-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Cpu className="h-4 w-4 text-primary" /> Provider Comparison
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] text-sm">
          <thead>
            <tr className="border-b border-border/60">
              <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Feature
              </th>
              {PROVIDER_KEYS.map((k) => {
                const meta = DEBRID_META[k];
                return (
                  <th key={k} className="px-4 py-4 text-center align-top">
                    <div className="relative flex flex-col items-center gap-2">
                      {/* Recommended ribbon — prominent, top of header cell */}
                      {k === "real-debrid" && (
                        <span className="absolute -top-1 right-0 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-md shadow-primary/30">
                          <Crown className="h-3 w-3" /> Recommended
                        </span>
                      )}
                      <div className={cn("inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br px-3 py-1.5", meta.color)}>
                        <Anchor className="h-3.5 w-3.5 text-foreground" />
                        <span className="text-xs font-bold text-foreground">{meta.label}</span>
                      </div>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row, i) => (
              <tr
                key={row.key}
                className={cn(
                  "border-b border-border/30 transition-colors hover:bg-accent/30",
                  i % 2 === 0 ? "bg-transparent" : "bg-card/30"
                )}
              >
                <td className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                  {row.label}
                </td>
                {PROVIDER_KEYS.map((k) => {
                  const val = DEBRID_META[k].features[row.key as keyof typeof DEBRID_META[typeof k]["features"]];
                  return (
                    <td key={k} className="px-4 py-3 text-center">
                      {row.type === "boolean" ? (
                        val ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-400" />
                        ) : (
                          <X className="mx-auto h-4 w-4 text-muted-foreground/40" />
                        )
                      ) : (
                        <span className="font-mono text-xs text-foreground/80">{val}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SetupGuide() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/40">
      <div className="border-b border-border/60 bg-grid px-5 py-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <BookOpen className="h-4 w-4 text-primary" /> Setup Guide
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          New to debrid? Follow these three steps to unlock direct, ad-free streams.
        </p>
      </div>
      <Accordion type="single" collapsible defaultValue="step-1" className="px-5">
        <AccordionItem value="step-1" className="border-border/40">
          <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline">
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">1</span>
              Choose a provider
            </span>
          </AccordionTrigger>
          <AccordionContent className="text-xs text-muted-foreground">
            <p className="leading-relaxed">
              Compare the providers above. <strong className="text-foreground">Real-Debrid</strong> is the
              most popular with the largest torrent cache. Premiumize adds cloud storage + usenet. AllDebrid
              is great in Europe. All three cost about the same ($3–5/month).
            </p>
            <a
              href="https://real-debrid.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
            >
              Learn more <ExternalLink className="h-3 w-3" />
            </a>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="step-2" className="border-border/40">
          <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline">
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">2</span>
              Get your API key
            </span>
          </AccordionTrigger>
          <AccordionContent className="text-xs text-muted-foreground">
            <p className="leading-relaxed">
              Sign up at the provider&apos;s site, then find your API token in the account settings.
              Each provider calls it slightly differently — Real-Debrid: <em>Account → API Token</em>;
              Premiumize: <em>Account → API Key</em>; AllDebrid: <em>Settings → API Key</em>.
            </p>
            <a
              href="https://real-debrid.com/apiportal"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
            >
              Learn more <ExternalLink className="h-3 w-3" />
            </a>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="step-3" className="border-b-0">
          <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline">
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">3</span>
              Add it below
            </span>
          </AccordionTrigger>
          <AccordionContent className="text-xs text-muted-foreground">
            <p className="leading-relaxed">
              Open the <strong className="text-foreground">Add Provider</strong> form, paste your API key,
              and click <em>Test Connection</em> to verify. If it succeeds, save it — your key is encrypted
              at rest (AES-256-GCM) and never sent to the browser again. Set the provider as <em>Active</em>
              to start resolving direct streams.
            </p>
            <a
              href="https://github.com/real-debrid/real-debrid-api"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
            >
              Learn more <ExternalLink className="h-3 w-3" />
            </a>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

export function DebridView() {
  const [providers, setProviders] = React.useState<DebridProvider[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showAdd, setShowAdd] = React.useState(false);

  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/debrid")
      .then((r) => r.json())
      .then((d) => setProviders(d.providers || []))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const isEmpty = !loading && providers.length === 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <Anchor className="h-6 w-6 text-primary" /> Debrid Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your own Real-Debrid, Premiumize, or AllDebrid account. Keys are encrypted at rest (AES-256-GCM).
          </p>
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-lg transition-all",
            showAdd
              ? "border border-border/60 bg-card text-foreground hover:bg-accent"
              : "bg-primary text-primary-foreground shadow-primary/30 hover:scale-[1.03]"
          )}
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? "Close" : "Add Provider"}
        </button>
      </div>

      {/* Provider Comparison Table */}
      <div className="mb-6">
        <ComparisonTable />
      </div>

      {/* Setup Guide */}
      <div className="mb-6">
        <SetupGuide />
      </div>

      {/* Architecture banner */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-border/60 bg-card/40">
        <div className="border-b border-border/60 bg-grid px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Cpu className="h-4 w-4 text-primary" /> Debrid Resolution Flow
          </h3>
        </div>
        <div className="flex flex-col items-stretch gap-2 p-5 text-xs sm:flex-row sm:items-center">
          <FlowStep label="Your App" sub="TMDB id" />
          <FlowArrow />
          <FlowStep label="Debrid API" sub="hash → cached?" highlight />
          <FlowArrow />
          <FlowStep label="Direct Stream" sub="m3u8 / mp4" />
          <FlowArrow />
          <FlowStep label="Native Player" sub="ad-free" />
        </div>
      </div>

      {/* Add form — collapsed by default, especially when no providers configured */}
      {showAdd && (
        <AddProviderForm
          onDone={() => { setShowAdd(false); load(); }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {/* Provider list / empty state */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border/60 bg-card/40" />
          ))
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/30">
              <Anchor className="h-8 w-8 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">No debrid provider configured</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Add a provider above to unlock direct, ad-free streams resolved from your debrid account.
                Use the comparison table to choose, then follow the 3-step setup guide.
              </p>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
            >
              <Plus className="h-4 w-4" /> Add your first provider
            </button>
            <button
              onClick={() => setView_scrollToComparison()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Revisit the comparison table <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        ) : (
          providers.map((p) => (
            <ProviderCard key={p.id} provider={p} onChanged={load} />
          ))
        )}
      </div>

      {/* Resolver demo */}
      <ResolveDemo providers={providers} />
    </div>
  );
}

/** Helper so the empty-state link scrolls back to the comparison table. */
function setView_scrollToComparison() {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function FlowStep({ label, sub, highlight }: { label: string; sub: string; highlight?: boolean }) {
  return (
    <div className={cn(
      "flex-1 rounded-lg border px-3 py-2.5 text-center",
      highlight ? "border-primary/40 bg-primary/10" : "border-border/60 bg-background"
    )}>
      <div className={cn("text-sm font-bold", highlight ? "text-primary" : "text-foreground")}>{label}</div>
      <div className="text-[10px] text-muted-foreground">{sub}</div>
    </div>
  );
}
function FlowArrow() {
  return <div className="hidden text-muted-foreground sm:block">→</div>;
}

function AddProviderForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [provider, setProvider] = React.useState<DebridProviderKey>("real-debrid");
  const [apiKey, setApiKey] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [makeActive, setMakeActive] = React.useState(true);
  const [testing, setTesting] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [show, setShow] = React.useState(false);

  const test = async () => {
    if (!apiKey.trim()) return toast.error("Enter an API key first");
    setTesting(true);
    try {
      const r = await fetch("/api/debrid/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey }),
      });
      const j = await r.json();
      if (j.ok) {
        toast.success(`Connected! ${j.info.premium ? "Premium" : "Free"} account${j.info.expiration ? ` · expires ${new Date(j.info.expiration).toLocaleDateString()}` : ""}`);
      } else {
        toast.error(j.error || "Connection failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    if (!apiKey.trim()) return toast.error("Enter an API key");
    setSaving(true);
    try {
      const r = await fetch("/api/debrid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey, label, makeActive }),
      });
      const j = await r.json();
      if (j.id) { toast.success("Provider saved (encrypted)"); onDone(); }
      else toast.error(j.error || "Save failed");
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-primary/30 bg-card/60 p-5 shadow-lg shadow-primary/5">
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <KeyRound className="h-4 w-4 text-primary" /> Add Debrid Provider
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Provider</label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(Object.keys(DEBRID_META) as DebridProviderKey[]).map((k) => (
              <button
                key={k}
                onClick={() => setProvider(k)}
                className={cn(
                  "rounded-lg border px-2 py-2 text-xs font-bold transition-colors",
                  provider === k ? "border-primary bg-primary/12 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {DEBRID_META[k].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Label (optional)</label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={`My ${DEBRID_META[provider].label}`}
            className="mt-1.5 w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:outline-none"
          />
        </div>
      </div>
      <div className="mt-4">
        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">API Key</label>
        <div className="relative mt-1.5">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type={show ? "text" : "password"}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your debrid API key / token"
            className="h-11 w-full rounded-lg border border-border/60 bg-background pl-10 pr-10 text-sm text-foreground focus:border-primary/50 focus:outline-none"
          />
          <button onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Shield className="h-3 w-3 text-emerald-400" />
          {DEBRID_META[provider].keyHelp}. Encrypted with AES-256-GCM before storage.
        </p>
      </div>
      <label className="mt-4 flex cursor-pointer items-center gap-2">
        <input type="checkbox" checked={makeActive} onChange={(e) => setMakeActive(e.target.checked)} className="h-4 w-4 accent-primary" />
        <span className="text-sm text-foreground">Set as active provider</span>
      </label>
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={test} disabled={testing} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-50">
          {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4 text-primary" />} Test Connection
        </button>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Save Provider
        </button>
        <button onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">Cancel</button>
      </div>
    </div>
  );
}

function ProviderCard({ provider, onChanged }: { provider: DebridProvider; onChanged: () => void }) {
  const meta = DEBRID_META[provider.provider];
  const [testing, setTesting] = React.useState(false);
  const [info, setInfo] = React.useState(provider.accountInfo);

  const test = async () => {
    setTesting(true);
    try {
      const r = await fetch("/api/debrid/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: provider.id }),
      });
      const j = await r.json();
      if (j.ok) { setInfo(j.info); toast.success("Connection OK"); }
      else toast.error(j.error || "Test failed");
    } catch {
      toast.error("Network error");
    } finally {
      setTesting(false);
    }
  };

  const setActive = async () => {
    await fetch("/api/debrid", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: provider.id }) });
    toast.success("Set as active");
    onChanged();
  };

  const remove = async () => {
    if (!confirm(`Remove ${provider.label}?`)) return;
    await fetch(`/api/debrid?id=${provider.id}`, { method: "DELETE" });
    toast.success("Provider removed");
    onChanged();
  };

  return (
    <div className={cn(
      "rounded-2xl border bg-card/40 p-4 transition-colors duration-200 hover:border-primary/30",
      provider.isActive ? "border-primary/40 ring-1 ring-primary/20" : "border-border/60"
    )}>
      <div className="flex items-start gap-3">
        <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br", meta.color)}>
          <Anchor className="h-6 w-6 text-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-base font-bold text-foreground">{provider.label}</span>
            {provider.isActive && (
              <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">Active</span>
            )}
          </div>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">{meta.label}</span>
            <span className="text-muted-foreground/40">·</span>
            <code className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground/80">{provider.apiKeyMasked}</code>
          </div>
          {info && (
            <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
              <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold", info.premium ? "bg-emerald-500/12 text-emerald-400" : "bg-muted text-muted-foreground")}>
                <Activity className="h-3 w-3" /> {info.premium ? "Premium" : "Free"}
              </span>
              {info.expiration && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">
                  Expires {new Date(info.expiration).toLocaleDateString()}
                </span>
              )}
              {typeof info.points === "number" && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">{info.points} pts</span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <button onClick={test} disabled={testing} className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background px-2.5 py-1.5 text-xs font-semibold hover:bg-accent disabled:opacity-50">
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 text-primary" />} Test
          </button>
          {!provider.isActive && (
            <button onClick={setActive} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20">
              <CheckCircle2 className="h-3.5 w-3.5" /> Activate
            </button>
          )}
          <button onClick={remove} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-background px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ResolveDemo({ providers }: { providers: DebridProvider[] }) {
  const [hash, setHash] = React.useState("");
  const [resolving, setResolving] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  const active = providers.find((p) => p.isActive);

  const resolve = async () => {
    if (!hash.trim()) return toast.error("Enter a magnet hash or link");
    if (!active) return toast.error("Activate a debrid provider first");
    setResolving(true); setResult(null);
    try {
      const r = await fetch("/api/debrid/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: active.id, magnetOrHash: hash.trim() }),
      });
      const j = await r.json();
      setResult(j);
      if (j.ok) toast.success("Stream resolved!");
      else toast.error(j.error || "Resolve failed");
    } catch {
      toast.error("Network error");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-border/60 bg-card/40 p-5">
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <Zap className="h-4 w-4 text-primary" /> Resolve a Magnet / Hash
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        {active ? <>Active provider: <strong className="text-foreground">{active.label}</strong></> : "No active provider — add and activate one above."}
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={hash}
          onChange={(e) => setHash(e.target.value)}
          placeholder="magnet:?xt=urn:btih:...  or  info hash"
          className="h-11 flex-1 rounded-lg border border-border/60 bg-background px-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none"
        />
        <button onClick={resolve} disabled={resolving || !active} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          {resolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Resolve
        </button>
      </div>
      {result && (
        <div className="mt-3 rounded-lg border border-border/60 bg-background p-3 text-xs">
          {result.ok ? (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-400"><CheckCircle2 className="h-4 w-4" /> Resolved direct stream</div>
              <div className="break-all font-mono text-muted-foreground">{result.stream.url}</div>
              <div className="text-muted-foreground">Kind: {result.stream.kind} · Source: {result.stream.source}</div>
              {result.stream.fileName && <div className="text-muted-foreground">File: {result.stream.fileName}</div>}
            </div>
          ) : (
            <div className="flex items-start gap-1.5 text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{result.error}</span>
            </div>
          )}
        </div>
      )}
      <div className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
        <span>This calls the debrid API server-side (SSRF-guarded, rate-limited). If the torrent is cached on their servers, you get an instant direct stream.</span>
      </div>
    </div>
  );
}
