"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Plus, LogIn, Copy, Check, Play, Pause, RefreshCw,
  LogOut, Send, Radio, Crown, AlertTriangle, MessageSquare,
  Video, Volume2, Maximize, SkipForward, Loader2, Circle, Wifi,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { CATALOG, posterUrl, backdropUrl } from "@/lib/catalog";
import type { Title } from "@/lib/types";
import { SmartImage } from "@/components/smart-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ─────────────────────────────── types ─────────────────────────────── */

type ParticipantStatus = "synced" | "buffering" | "paused";
interface Participant {
  id: string;
  name: string;
  status: ParticipantStatus;
  isHost: boolean;
  color: string;
}
interface ChatMessage {
  id: string;
  author: string;
  text: string;
  at: number;
  mine: boolean;
  color: string;
}
type Mode = "lobby" | "session";

/* ───────────────────────────── helpers ────────────────────────────── */

const AVATAR_COLORS = [
  "from-rose-500 to-pink-500",
  "from-amber-500 to-orange-500",
  "from-emerald-500 to-teal-500",
  "from-violet-500 to-purple-500",
  "from-sky-500 to-cyan-500",
  "from-lime-500 to-green-500",
];

function makeSessionCode(): string {
  // e.g. "CRSR-7K" — 4 chars + dash + 2 chars.
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${pick(4)}-${pick(2)}`;
}

function pickRandomTitle(): Title {
  return CATALOG[Math.floor(Math.random() * CATALOG.length)];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function statusPill(status: ParticipantStatus) {
  switch (status) {
    case "synced":
      return { label: "Synced", className: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30", dot: "bg-emerald-500" };
    case "buffering":
      return { label: "Buffering", className: "bg-amber-500/15 text-amber-500 border-amber-500/30", dot: "bg-amber-500 animate-pulse" };
    case "paused":
      return { label: "Paused", className: "bg-rose-500/15 text-rose-500 border-rose-500/30", dot: "bg-rose-500" };
  }
}

/* ─────────────────────────────── view ─────────────────────────────── */

export function WatchPartyView() {
  const displayName = useApp((s) => s.displayName);
  const [mode, setMode] = React.useState<Mode>("lobby");

  // Session state
  const [sessionCode, setSessionCode] = React.useState<string>("");
  const [hostName, setHostName] = React.useState<string>("");
  const [participants, setParticipants] = React.useState<Participant[]>([]);
  const [nowPlaying, setNowPlaying] = React.useState<Title | null>(null);
  const [progress, setProgress] = React.useState<number>(35);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(true);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);

  // Lobby form state
  const [createName, setCreateName] = React.useState<string>(displayName);
  const [sessionLabel, setSessionLabel] = React.useState<string>("");
  const [maxViewers, setMaxViewers] = React.useState<number>(8);
  const [joinCode, setJoinCode] = React.useState<string>("");
  const [joinName, setJoinName] = React.useState<string>(displayName);
  const [copied, setCopied] = React.useState<boolean>(false);
  const [creating, setCreating] = React.useState<boolean>(false);
  const [joining, setJoining] = React.useState<boolean>(false);

  // Chat input
  const [chatInput, setChatInput] = React.useState<string>("");
  const chatScrollRef = React.useRef<HTMLDivElement | null>(null);

  // Keep create/join name in sync if displayName changes externally
  React.useEffect(() => {
    setCreateName((cur) => (cur === "" ? displayName : cur));
    setJoinName((cur) => (cur === "" ? displayName : cur));
  }, [displayName]);

  // Auto-scroll chat to bottom when a new message arrives
  React.useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  // Mock: advance progress slowly while "playing"
  React.useEffect(() => {
    if (mode !== "session" || !isPlaying) return;
    const id = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : Math.min(100, p + 0.4)));
    }, 1500);
    return () => clearInterval(id);
  }, [mode, isPlaying]);

  /* ─── create ─── */
  const handleCreate = () => {
    const name = (createName || displayName).trim();
    if (!name) {
      toast.error("Enter a host name");
      return;
    }
    setCreating(true);
    // Simulate a tiny bit of latency for realism
    setTimeout(() => {
      const code = makeSessionCode();
      const title = pickRandomTitle();
      const me: Participant = {
        id: "me",
        name,
        status: "synced",
        isHost: true,
        color: AVATAR_COLORS[0],
      };
      const others: Participant[] = [
        { id: "p2", name: "Riley", status: "synced", isHost: false, color: AVATAR_COLORS[1] },
        { id: "p3", name: "Sam", status: "buffering", isHost: false, color: AVATAR_COLORS[2] },
        { id: "p4", name: "Quinn", status: "paused", isHost: false, color: AVATAR_COLORS[3] },
      ];
      setSessionCode(code);
      setHostName(name);
      setParticipants([me, ...others]);
      setNowPlaying(title);
      setProgress(35);
      setIsPlaying(true);
      setMessages(seedMessages(name));
      setMode("session");
      setCreating(false);
      toast.success(`Session ${code} created`);
    }, 350);
  };

  /* ─── join ─── */
  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    const name = (joinName || displayName).trim();
    if (code.length < 4) {
      toast.error("Enter a valid session code (4+ chars)");
      return;
    }
    if (!name) {
      toast.error("Enter your name");
      return;
    }
    setJoining(true);
    setTimeout(() => {
      const title = pickRandomTitle();
      const me: Participant = {
        id: "me",
        name,
        status: "buffering",
        isHost: false,
        color: AVATAR_COLORS[0],
      };
      const others: Participant[] = [
        { id: "p2", name: "Alex", status: "synced", isHost: true, color: AVATAR_COLORS[1] },
        { id: "p3", name: "Jordan", status: "synced", isHost: false, color: AVATAR_COLORS[2] },
        { id: "p4", name: "Casey", status: "paused", isHost: false, color: AVATAR_COLORS[3] },
      ];
      setSessionCode(code);
      setHostName("Alex");
      setParticipants([others[0], me, others[1], others[2]]);
      setNowPlaying(title);
      setProgress(20);
      setIsPlaying(true);
      setMessages(seedMessages(name));
      setMode("session");
      setJoining(false);
      toast.success(`Joined session ${code}`);
    }, 350);
  };

  /* ─── leave ─── */
  const handleLeave = () => {
    setMode("lobby");
    setSessionCode("");
    setHostName("");
    setParticipants([]);
    setNowPlaying(null);
    setMessages([]);
    setChatInput("");
    setJoinCode("");
    toast.info("Left session");
  };

  /* ─── copy code ─── */
  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionCode);
      setCopied(true);
      toast.success("Session code copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed — select the code manually");
    }
  };

  /* ─── chat ─── */
  const handleSend = () => {
    const text = chatInput.trim();
    if (!text) return;
    const me = participants.find((p) => p.id === "me");
    setMessages((m) => [
      ...m,
      {
        id: `m-${Date.now()}`,
        author: me?.name ?? "You",
        text,
        at: Date.now(),
        mine: true,
        color: me?.color ?? AVATAR_COLORS[0],
      },
    ]);
    setChatInput("");
  };

  /* ─── sync controls ─── */
  const handleSync = () => {
    setParticipants((ps) =>
      ps.map((p) => (p.id === "me" ? { ...p, status: "synced" } : p))
    );
    toast.success("Synced everyone to host position");
  };
  const handleSeekAll = () => {
    toast.success(`Seek everyone to ${Math.round(progress)}%`);
  };
  const handlePlayPause = () => {
    setIsPlaying((p) => {
      const next = !p;
      setParticipants((ps) =>
        ps.map((p2) => (p2.id === "me" ? { ...p2, status: next ? "synced" : "paused" } : p2))
      );
      return next;
    });
  };
  const handleSkip = () => {
    const title = pickRandomTitle();
    setNowPlaying(title);
    setProgress(0);
    setIsPlaying(true);
    toast.success(`Now playing: ${title.title}`);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
            <Users className="h-5 w-5" />
          </span>
          Watch Party
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sync playback with friends in real time
        </p>
      </div>

      {/* Info banner */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div>
          <p className="font-semibold">Watch Party is a preview feature.</p>
          <p className="mt-0.5 text-xs text-amber-200/80">
            Real-time sync requires a websocket service (planned). Currently, sessions
            are simulated in your browser only — no data leaves this device.
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === "lobby" ? (
          <motion.div
            key="lobby"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid gap-6 lg:grid-cols-2"
          >
            {/* Create Session */}
            <Card className="border-border/60 bg-card/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Plus className="h-4 w-4 text-primary" /> Create Session
                </CardTitle>
                <CardDescription>
                  Start a new watch party and invite friends with the session code.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field label="Session name (optional)">
                  <Input
                    value={sessionLabel}
                    onChange={(e) => setSessionLabel(e.target.value)}
                    placeholder="e.g. Friday Movie Night"
                    maxLength={60}
                  />
                </Field>
                <Field label="Your name (host)">
                  <Input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder={displayName}
                    maxLength={32}
                  />
                </Field>
                <Field label="Max viewers">
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={2}
                      max={16}
                      step={1}
                      value={maxViewers}
                      onChange={(e) => setMaxViewers(Number(e.target.value))}
                      className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                    />
                    <span className="w-10 text-right text-sm font-bold tabular-nums text-foreground">
                      {maxViewers}
                    </span>
                  </div>
                </Field>
                <Button
                  onClick={handleCreate}
                  disabled={creating}
                  className="w-full"
                  size="lg"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Session
                </Button>
              </CardContent>
            </Card>

            {/* Join Session */}
            <Card className="border-border/60 bg-card/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <LogIn className="h-4 w-4 text-primary" /> Join Session
                </CardTitle>
                <CardDescription>
                  Got a code from a friend? Drop it in and join the party.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field label="Session code">
                  <Input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g. CRSR-7K"
                    className="font-mono uppercase tracking-widest"
                    maxLength={10}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleJoin();
                    }}
                  />
                </Field>
                <Field label="Your name">
                  <Input
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder={displayName}
                    maxLength={32}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleJoin();
                    }}
                  />
                </Field>
                <div className="rounded-md border border-border/40 bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
                  Any code of 4+ characters is accepted in this preview. The session
                  will be populated with simulated participants.
                </div>
                <Button
                  onClick={handleJoin}
                  disabled={joining}
                  variant="secondary"
                  className="w-full"
                  size="lg"
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  Join Session
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="session"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Session code bar */}
            <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                  <Radio className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Session code
                  </div>
                  <div className="font-mono text-lg font-extrabold tracking-widest text-foreground">
                    {sessionCode}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleCopyCode} variant="outline" size="sm">
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Copied" : "Copy code"}
                </Button>
                <Button onClick={handleLeave} variant="destructive" size="sm">
                  <LogOut className="h-4 w-4" />
                  Leave Session
                </Button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Left: Now playing + Sync controls (2/3 width on lg) */}
              <div className="space-y-6 lg:col-span-2">
                {/* Now playing */}
                {nowPlaying && (
                  <NowPlaying
                    title={nowPlaying}
                    progress={progress}
                    isPlaying={isPlaying}
                    onPlayPause={handlePlayPause}
                    onSkip={handleSkip}
                  />
                )}

                {/* Sync controls */}
                <Card className="border-border/60 bg-card/40">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <RefreshCw className="h-4 w-4 text-primary" /> Sync Controls
                    </CardTitle>
                    <CardDescription>
                      Keep everyone on the same beat. Mock controls — toasts only.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Button onClick={handlePlayPause} variant="outline" className="w-full">
                        {isPlaying ? (
                          <>
                            <Pause className="h-4 w-4" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" /> Play
                          </>
                        )}
                      </Button>
                      <Button onClick={handleSync} className="w-full">
                        <RefreshCw className="h-4 w-4" /> Sync All
                      </Button>
                      <Button onClick={handleSeekAll} variant="outline" className="w-full">
                        <SkipForward className="h-4 w-4" /> Seek to Me
                      </Button>
                      <Button onClick={handleSkip} variant="secondary" className="w-full">
                        <SkipForward className="h-4 w-4" /> Next Title
                      </Button>
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-md bg-primary/5 px-3 py-2 text-[11px] text-muted-foreground">
                      <Wifi className="h-3.5 w-3.5 text-primary" />
                      <span>
                        Sync latency: <span className="font-mono text-foreground">~42ms</span> ·
                        Participants: <span className="font-mono text-foreground">{participants.length}</span> / {maxViewers}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right: Participants + Chat (1/3 width on lg, stacked on mobile) */}
              <div className="space-y-6">
                {/* Participants */}
                <Card className="border-border/60 bg-card/40">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Users className="h-4 w-4 text-primary" /> Participants
                      <Badge variant="secondary" className="ml-auto">
                        {participants.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {participants.map((p) => {
                        const pill = statusPill(p.status);
                        return (
                          <li
                            key={p.id}
                            className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/40 px-3 py-2"
                          >
                            <div
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow-md",
                                p.color
                              )}
                            >
                              {initials(p.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-semibold text-foreground">
                                  {p.name}
                                  {p.id === "me" && (
                                    <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                      you
                                    </span>
                                  )}
                                </span>
                                {p.isHost && (
                                  <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                )}
                              </div>
                              <div className="mt-1">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
                                    pill.className
                                  )}
                                >
                                  <span className={cn("h-1.5 w-1.5 rounded-full", pill.dot)} />
                                  {pill.label}
                                </span>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>

                {/* Chat */}
                <Card className="flex h-[420px] flex-col border-border/60 bg-card/40">
                  <CardHeader className="border-b border-border/40 py-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <MessageSquare className="h-4 w-4 text-primary" /> Party Chat
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex min-h-0 flex-1 flex-col gap-3 py-3">
                    <div
                      ref={chatScrollRef}
                      className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1"
                    >
                      {messages.map((m) => (
                        <div
                          key={m.id}
                          className={cn(
                            "flex flex-col gap-0.5",
                            m.mine ? "items-end" : "items-start"
                          )}
                        >
                          <div className="px-1 text-[10px] font-semibold text-muted-foreground">
                            {m.mine ? "You" : m.author}
                          </div>
                          <div
                            className={cn(
                              "max-w-[85%] rounded-2xl px-3 py-1.5 text-sm",
                              m.mine
                                ? "rounded-br-sm bg-primary text-primary-foreground"
                                : "rounded-bl-sm bg-background/70 text-foreground border border-border/40"
                            )}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}
                      {messages.length === 0 && (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                          No messages yet — say hi!
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 border-t border-border/40 pt-3">
                      <Input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type a message…"
                        maxLength={280}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                      />
                      <Button onClick={handleSend} size="icon" disabled={!chatInput.trim()}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── sub-components ─────────────────────────── */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function NowPlaying({
  title,
  progress,
  isPlaying,
  onPlayPause,
  onSkip,
}: {
  title: Title;
  progress: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSkip: () => void;
}) {
  return (
    <Card className="overflow-hidden border-border/60 bg-card/40">
      <div className="relative h-44 w-full sm:h-56">
        <SmartImage
          src={backdropUrl(title.backdropPath, "w1280")}
          alt={title.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4">
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-md shadow-lg ring-1 ring-white/10">
            <SmartImage
              src={posterUrl(title.posterPath, "w200")}
              alt={title.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              Now Playing
            </div>
            <div className="truncate text-lg font-extrabold text-foreground">
              {title.title}
            </div>
            <div className="text-xs text-muted-foreground">
              {title.year} · {title.type === "movie" ? "Movie" : "TV Series"} ·{" "}
              {title.genres.slice(0, 2).join(" · ")}
            </div>
          </div>
        </div>
      </div>
      <CardContent className="space-y-3 pt-4">
        {/* Progress bar */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-mono">
              {formatTime(progress)} / {formatTime(100)}
            </span>
            <span className="font-mono">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              style={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
        {/* Player controls (mock) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={onPlayPause}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={onSkip}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Next title"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground">
            <Volume2 className="h-4 w-4" />
            <Video className="h-4 w-4" />
            <Maximize className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-md bg-primary/5 px-3 py-2 text-[11px] text-muted-foreground">
          <Circle className="h-2 w-2 fill-primary text-primary" />
          <span>
            Live sync active — host controls playback. You can also use{" "}
            <span className="font-semibold text-foreground">Sync All</span> to re-sync.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─────────────────────────── seed data ────────────────────────────── */

function seedMessages(myName: string): ChatMessage[] {
  return [
    {
      id: "s1",
      author: "Riley",
      text: "Heyy ready for movie night?? 🍿",
      at: Date.now() - 1000 * 60 * 4,
      mine: false,
      color: AVATAR_COLORS[1],
    },
    {
      id: "s2",
      author: "Sam",
      text: "Wait what are we watching",
      at: Date.now() - 1000 * 60 * 3,
      mine: false,
      color: AVATAR_COLORS[2],
    },
    {
      id: "s3",
      author: "Riley",
      text: "Whatever the host picks lol",
      at: Date.now() - 1000 * 60 * 2 - 30_000,
      mine: false,
      color: AVATAR_COLORS[1],
    },
    {
      id: "s4",
      author: "Quinn",
      text: "/audio sync is kinda laggy on my end but the quality is 🔥",
      at: Date.now() - 1000 * 60 * 1,
      mine: false,
      color: AVATAR_COLORS[3],
    },
    {
      id: "s5",
      author: myName,
      text: "joining now, give me a sec",
      at: Date.now() - 1000 * 30,
      mine: true,
      color: AVATAR_COLORS[0],
    },
  ];
}

function formatTime(pct: number): string {
  // Mock: 100% = 120 minutes
  const totalMin = (pct / 100) * 120;
  const h = Math.floor(totalMin / 60);
  const m = Math.floor(totalMin % 60);
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m`;
  return `${m}m`;
}
