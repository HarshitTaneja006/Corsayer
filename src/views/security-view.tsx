"use client";

import * as React from "react";
import {
  ShieldCheck, ShieldAlert, Loader2, RefreshCw, CheckCircle2,
  AlertTriangle, XCircle, KeyRound, Eye, FileLock, RefreshCcw, Globe,
} from "lucide-react";
import type { SecurityAudit } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SecurityView() {
  const [data, setData] = React.useState<{ score: number; checks: SecurityAudit[]; summary: any } | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/security/audit")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <ShieldCheck className="h-6 w-6 text-primary" /> Security Audit
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live posture snapshot of your Corsayer install.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      {/* Score gauge */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-card p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Overall Score</div>
          {loading ? (
            <Loader2 className="mt-3 h-8 w-8 animate-spin text-primary" />
          ) : (
            <div className="mt-1 flex items-end gap-2">
              <span className="text-5xl font-extrabold text-primary">{data?.score ?? "—"}</span>
              <span className="mb-1 text-lg font-bold text-muted-foreground">/100</span>
            </div>
          )}
          {/* Olive-gold progress bar (was pure yellow) */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${data?.score ?? 0}%` }} />
          </div>
        </div>
        <StatCard icon={CheckCircle2} label="Passing" value={data?.summary.pass ?? 0} tone="pass" />
        <StatCard icon={AlertTriangle} label="Warnings" value={data?.summary.warn ?? 0} tone="warn" />
      </div>

      {/* Checks */}
      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-border/60 bg-card/40" />
          ))
        ) : (
          data?.checks.map((c) => <CheckRow key={c.area} check={c} />)
        )}
      </div>

      {/* Hardening checklist */}
      <div className="mt-8 rounded-2xl border border-border/60 bg-card/40 p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck className="h-4 w-4 text-primary" /> Hardening Checklist
        </h3>
        <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Set <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">CORSAYER_SECRET</code> to a 32+ char random string in production.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Set <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">CORSAYER_TMDB_KEY</code> to enable live metadata (key stays server-side).</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Disable Prisma query logging in production (<code className="rounded bg-muted px-1.5 py-0.5 text-foreground">log: []</code> in <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">lib/db.ts</code>).</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Put Corsayer behind a reverse proxy with HTTPS and rate limiting at the edge.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Rotate debrid API keys periodically; never commit <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">.env</code>.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>Use only content you have the legal right to stream in your jurisdiction.</span>
          </li>
        </ul>
      </div>

      {/* Security Tips */}
      <div className="mt-8">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" /> Security Tips
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <TipCard
            icon={RefreshCcw}
            title="Rotate your CORSAYER_SECRET periodically"
            desc="Generate a fresh secret every few months. Re-encryption happens automatically on next start; old keys become unreadable."
          />
          <TipCard
            icon={KeyRound}
            title="Use a dedicated debrid API key"
            desc="Create a separate API token for Corsayer rather than reusing your main account key — easy to revoke without disrupting other apps."
          />
          <TipCard
            icon={FileLock}
            title="Don't share your config export"
            desc="The Settings → Export Data file contains your watchlist and preferences. It doesn't include debrid keys (those live server-side), but treat it as personal data."
          />
          <TipCard
            icon={Eye}
            title="Keep your browser updated"
            desc="Sandboxed iframes + CSP rely on modern browser security features. Auto-update your browser to get the latest patches."
          />
          <TipCard
            icon={Globe}
            title="Stream over HTTPS only"
            desc="If you expose Corsayer remotely, terminate TLS at your reverse proxy. Mixed-content warnings mean streams won't play on secure pages."
          />
          <TipCard
            icon={ShieldAlert}
            title="Audit your sources monthly"
            desc="Embed providers come and go. Run Test All Sources in the Sources panel periodically and disable dead providers."
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: any; label: string; value: number; tone: "pass" | "warn" | "fail" }) {
  const colors = {
    pass: "text-emerald-400 bg-emerald-500/10",
    warn: "text-amber-400 bg-amber-500/10",
    fail: "text-destructive bg-destructive/10",
  };
  return (
    <div className="rounded-2xl border border-border/60 bg-card/40 p-6 transition-colors duration-200 hover:border-primary/30">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", colors[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-2 text-4xl font-extrabold text-foreground">{value}</div>
    </div>
  );
}

function CheckRow({ check }: { check: SecurityAudit }) {
  const config = {
    pass: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/8 border-emerald-500/20" },
    warn: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/8 border-amber-500/20" },
    fail: { icon: XCircle, color: "text-destructive", bg: "bg-destructive/8 border-destructive/20" },
  }[check.status];
  const Icon = config.icon;
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-4", config.bg)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", config.color)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-foreground">{check.area}</span>
          <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase", config.color, "bg-transparent ring-1 ring-current/30")}>
            {check.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{check.detail}</p>
      </div>
    </div>
  );
}

function TipCard({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card/40 p-4 transition-colors hover:border-primary/30 hover:bg-accent/30">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-foreground">{title}</div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
