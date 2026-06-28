"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Plus, LogIn, Copy, Check, Play, Pause, RefreshCw,
  LogOut, Send, Radio, Crown, AlertTriangle, MessageSquare,
  Video, Volume2, Maximize, SkipForward, Loader2, Circle, Wifi,
  RefreshCcw, AlertCircle, Info, CheckCircle2, XCircle,
} from "lucide-react";
import { io, Socket } from "socket.io-client";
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
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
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

/* server‑sent participant shape */
interface ServerParticipant {
  id: string;
  name: string;
}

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

/**
 * Validate a session code in real time.
 *
 * Session codes are generated as "XXXX-XX" (4 alphanumeric + dash + 2
 * alphanumeric = 6 code chars). We accept the code with or without the dash,
 * case-insensitively. Returns a reason string for the invalid cases so the
 * UI can show actionable feedback.
 */
function validateSessionCode(raw: string): { valid: boolean; reason: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { valid: false, reason: "" };
  // Allow letters, numbers, and dashes only.
  if (!/^[A-Za-z0-9-]+$/.test(trimmed)) {
    return { valid: false, reason: "Only letters and numbers" };
  }
  // Strip dashes to count the actual code characters.
  const stripped = trimmed.replace(/-/g, "");
  if (stripped.length !== 6) {
    return { valid: false, reason: "Code must be 6 characters" };
  }
  return { valid: true, reason: "Valid code format" };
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

/**
 * Build the socket.io URL.
 *
 * In the sandbox/dev environment the browser is served from the Next.js dev
 * server on port 3000. The Caddy gateway (port 81) is what actually routes
 * `XTransformPort` queries to the watchparty mini-service on port 3003.
 * socket.io-client emits requests to `/socket.io/?…` against its origin, so
 * if the origin is port 3000 the request 404s — Next.js doesn't handle that
 * path. We therefore explicitly point socket.io at the gateway origin when
 * the user is not already on the gateway.
 */
function getSocketUrl(): string {
  if (typeof window === "undefined") return "";
  const { protocol, hostname, port } = window.location;
  // Already on the gateway port (sandbox preview) or production (no port).
  if (port === "81" || port === "") return "";
  // Dev/sandbox: hit the gateway port explicitly.
  return `${protocol}//${hostname}:81`;
}

/** Common socket.io options shared by every connect attempt. */
function socketOptions() {
  return {
    path: "/socket.io",
    transports: ["polling" as const, "websocket" as const],
    forceNew: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    timeout: 10000,
    // Custom query — picked up by the Caddy gateway to route to port 3003.
    query: { XTransformPort: "3003" },
  };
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

  // Socket state
  const socketRef = React.useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = React.useState<boolean>(false);
  const [isConnecting, setIsConnecting] = React.useState<boolean>(false);
  const [connectError, setConnectError] = React.useState<string>("");
  const [mySocketId, setMySocketId] = React.useState<string>("");

  // Track the last session info so the retry button can re-join the same room.
  const sessionInfoRef = React.useRef<{ code: string; name: string; host: string } | null>(null);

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

  // Clean up socket on unmount
  React.useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  // Advance progress slowly while "playing" (kept from original)
  React.useEffect(() => {
    if (mode !== "session" || !isPlaying) return;
    const id = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : Math.min(100, p + 0.4)));
    }, 1500);
    return () => clearInterval(id);
  }, [mode, isPlaying]);

  /* ─── helper: convert server participants to UI participants ─── */
  const mapServerParticipants = React.useCallback(
    (serverList: ServerParticipant[], host: string, myId: string): Participant[] => {
      return serverList.map((p, i) => ({
        id: p.id,
        name: p.name,
        status: p.id === myId ? (isPlaying ? "synced" : "paused") : "synced",
        isHost: p.name === host,
        color: AVATAR_COLORS[i % AVATAR_COLORS.length],
      }));
    },
    [isPlaying]
  );

  /* ─── helper: connect socket and set up listeners ─── */
  const connectSocket = React.useCallback(
    (code: string, name: string, host: string) => {
      // Disconnect any existing socket
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      // Remember the session so the manual "retry" button can re-join.
      sessionInfoRef.current = { code, name, host };
      setIsConnecting(true);
      setConnectError("");

      const socketUrl = getSocketUrl();
      const socket = socketUrl
        ? io(socketUrl, socketOptions())
        : io(socketOptions());

      socketRef.current = socket;

      const joinRoom = () => {
        socket.emit("join-session", { sessionCode: code, name });
      };

      socket.on("connect", () => {
        const sid = socket.id ?? "";
        setMySocketId(sid);
        setIsConnected(true);
        setIsConnecting(false);
        setConnectError("");
        // Join the session once connected
        joinRoom();
      });

      socket.on("disconnect", (reason: string) => {
        setIsConnected(false);
        setIsConnecting(false);
        // Stale reasons (e.g. server restart) — keep error message actionable.
        if (reason === "io server disconnect" || reason === "transport close" || reason === "transport error") {
          setConnectError("Connection lost to sync server.");
        }
      });

      socket.on("connect_error", (err: { message?: string } & Error) => {
        setIsConnected(false);
        setIsConnecting(false);
        const msg = err?.message || "Unable to reach the sync gateway.";
        setConnectError(
          `Sync server unreachable — ${msg}. Use Retry to reconnect.`
        );
      });

      socket.on("reconnect_attempt", () => {
        setIsConnecting(true);
      });

      socket.on("reconnect_failed", () => {
        setIsConnecting(false);
        setConnectError(
          "Reconnect attempts exhausted. Click Retry to try again."
        );
      });

      socket.on("participant-joined", (data: { participants: ServerParticipant[]; joined: ServerParticipant }) => {
        const sid = socket.id ?? "";
        setMySocketId(sid);
        setParticipants(mapServerParticipants(data.participants, host, sid));
        if (data.joined.id !== sid) {
          toast.info(`${data.joined.name} joined the party`);
        }
      });

      socket.on("participant-left", (data: { participants: ServerParticipant[]; left: ServerParticipant }) => {
        const sid = socket.id ?? "";
        setMySocketId(sid);
        setParticipants(mapServerParticipants(data.participants, host, sid));
        toast.info(`${data.left.name} left the party`);
      });

      socket.on("chat-message", (msg: { id: string; author: string; text: string; at: number }) => {
        const mine = msg.author === name;
        // Find the author's color from participants
        const authorP = participants.find((p) => p.name === msg.author);
        setMessages((prev) => [
          ...prev,
          {
            id: msg.id,
            author: msg.author,
            text: msg.text,
            at: msg.at,
            mine,
            color: authorP?.color ?? AVATAR_COLORS[0],
          },
        ]);
      });

      socket.on("play", (data: { time: number }) => {
        setIsPlaying(true);
        setProgress(data.time);
        toast.success("Host pressed Play — syncing");
      });

      socket.on("pause", (data: { time: number }) => {
        setIsPlaying(false);
        setProgress(data.time);
        toast.info("Host paused playback");
      });

      socket.on("seek", (data: { time: number }) => {
        setProgress(data.time);
        toast.info(`Host seeked to ${Math.round(data.time)}%`);
      });

      socket.on("title-change", (data: { tmdbId: number; type: string; title: string }) => {
        // Find title from catalog by name (tmdbId matching would need API, so match by title string)
        const found = CATALOG.find((t) => t.title === data.title);
        if (found) {
          setNowPlaying(found);
          setProgress(0);
          setIsPlaying(true);
          toast.success(`Now playing: ${found.title}`);
        } else {
          toast.info(`Title changed to: ${data.title}`);
        }
      });
    },
    [mapServerParticipants, participants]
  );

  /* ─── retry: re-create the socket using the last session info ─── */
  const handleRetryConnect = React.useCallback(() => {
    const info = sessionInfoRef.current;
    if (!info) {
      toast.error("No active session to reconnect.");
      return;
    }
    toast.info("Reconnecting to sync server…");
    connectSocket(info.code, info.name, info.host);
  }, [connectSocket]);

  /* ─── create ─── */
  const handleCreate = () => {
    const name = (createName || displayName).trim();
    if (!name) {
      toast.error("Enter a host name");
      return;
    }
    setCreating(true);
    const code = makeSessionCode();
    const title = pickRandomTitle();

    setSessionCode(code);
    setHostName(name);
    setNowPlaying(title);
    setProgress(35);
    setIsPlaying(true);
    setMessages([]);
    setMode("session");
    setCreating(false);

    // Connect socket and join the room
    connectSocket(code, name, name);
    toast.success(`Session ${code} created`);
  };

  /* ─── join ─── */
  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    const name = (joinName || displayName).trim();
    const validation = validateSessionCode(code);
    if (!validation.valid) {
      toast.error(validation.reason || "Enter a valid session code");
      return;
    }
    if (!name) {
      toast.error("Enter your name");
      return;
    }
    setJoining(true);
    const title = pickRandomTitle();

    setSessionCode(code);
    setHostName(""); // We don't know the host yet — will be set from participants
    setNowPlaying(title);
    setProgress(20);
    setIsPlaying(true);
    setMessages([]);
    setMode("session");
    setJoining(false);

    // Connect socket and join the room — host will be determined from participant list
    connectSocket(code, name, "");
    toast.success(`Joining session ${code}…`);
  };

  /* ─── leave ─── */
  const handleLeave = () => {
    if (socketRef.current) {
      const myName = participants.find((p) => p.id === mySocketId)?.name ?? "";
      socketRef.current.emit("leave-session", { sessionCode, name: myName });
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
    setConnectError("");
    setMySocketId("");
    sessionInfoRef.current = null;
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
    if (!text || !socketRef.current) return;
    const me = participants.find((p) => p.id === mySocketId);
    socketRef.current.emit("chat-message", {
      sessionCode,
      name: me?.name ?? "You",
      text,
    });
    setChatInput("");
  };

  /* ─── sync controls ─── */
  const handleSync = () => {
    if (socketRef.current) {
      socketRef.current.emit("sync-seek", { sessionCode, time: progress });
    }
    setParticipants((ps) =>
      ps.map((p) => (p.id === mySocketId ? { ...p, status: "synced" } : p))
    );
    toast.success("Synced everyone to host position");
  };

  const handleSeekAll = () => {
    if (socketRef.current) {
      socketRef.current.emit("sync-seek", { sessionCode, time: progress });
    }
    toast.success(`Seek everyone to ${Math.round(progress)}%`);
  };

  const handlePlayPause = () => {
    if (!socketRef.current) return;
    const nextPlaying = !isPlaying;
    if (nextPlaying) {
      socketRef.current.emit("sync-play", { sessionCode, time: progress });
    } else {
      socketRef.current.emit("sync-pause", { sessionCode, time: progress });
    }
    setIsPlaying(nextPlaying);
    setParticipants((ps) =>
      ps.map((p) =>
        p.id === mySocketId ? { ...p, status: nextPlaying ? "synced" : "paused" } : p
      )
    );
  };

  const handleSkip = () => {
    const title = pickRandomTitle();
    setNowPlaying(title);
    setProgress(0);
    setIsPlaying(true);
    toast.success(`Now playing: ${title.title}`);
    // Notify others about title change
    if (socketRef.current) {
      socketRef.current.emit("sync-title", {
        sessionCode,
        tmdbId: title.id,
        type: title.type,
        title: title.title,
      });
    }
  };

  // Determine if current user is the host
  const amHost = participants.find((p) => p.id === mySocketId)?.isHost ?? false;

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
          <p className="font-semibold">Watch Party uses real-time sync via WebSocket.</p>
          <p className="mt-0.5 text-xs text-amber-200/80">
            Session data is not persisted — rooms disappear when all participants leave.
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
            className="space-y-6"
          >
            <div className="relative grid gap-6 lg:grid-cols-2 lg:gap-8">
              {/* ────────── Create Session (gold accent) ────────── */}
              <Card className="relative border-border/60 border-l-4 border-l-primary bg-primary/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary/15 text-primary ring-1 ring-primary/30">
                      <Plus className="h-4 w-4" />
                    </span>
                    Create Session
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
                      className="transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]"
                    />
                  </Field>
                  <Field label="Your name (host)">
                    <Input
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder={displayName}
                      maxLength={32}
                      className="transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]"
                    />
                    {createName.trim().length === 0 && (
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-400">
                        <Info className="h-3 w-3" />
                        Enter your display name to continue
                      </p>
                    )}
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
                    {/* Visual representation: person icons for current max */}
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {Array.from({ length: maxViewers }).map((_, i) => (
                        <Users
                          key={i}
                          className={cn(
                            "h-3.5 w-3.5 transition-colors",
                            i < maxViewers ? "text-primary/70" : "text-muted-foreground/30"
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Up to <span className="font-bold text-foreground">{maxViewers}</span> viewers can join this session
                    </p>
                  </Field>
                  <Button
                    onClick={handleCreate}
                    disabled={creating || createName.trim().length === 0}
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

              {/* ────────── OR divider (vertical on desktop, horizontal on mobile) ────────── */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="h-16 w-px bg-gradient-to-b from-transparent via-border/60 to-transparent" />
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card text-[10px] font-bold uppercase tracking-wider text-muted-foreground shadow-sm">
                    OR
                  </span>
                  <div className="h-16 w-px bg-gradient-to-b from-transparent via-border/60 to-transparent" />
                </div>
              </div>
              {/* Mobile OR divider (horizontal) */}
              <div
                aria-hidden="true"
                className="flex items-center gap-3 lg:hidden"
              >
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border/60 to-transparent" />
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-card text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  OR
                </span>
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border/60 to-transparent" />
              </div>

              {/* ────────── Join Session (cyan accent) ────────── */}
              <Card className="relative border-border/60 border-l-4 border-l-cyan-500/60 bg-cyan-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
                      <LogIn className="h-4 w-4" />
                    </span>
                    Join Session
                  </CardTitle>
                  <CardDescription>
                    Got a code from a friend? Drop it in and join the party.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(() => {
                    const validation = validateSessionCode(joinCode);
                    return (
                      <Field label="Session code">
                        <div className="relative">
                          <Input
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            placeholder="e.g. CRSR-7K"
                            className={cn(
                              "font-mono uppercase tracking-widest pr-10 transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]",
                              joinCode.length > 0 && validation.valid && "ring-1 ring-emerald-500/50",
                              joinCode.length > 0 && !validation.valid && "ring-1 ring-rose-500/50"
                            )}
                            maxLength={10}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && validation.valid) handleJoin();
                            }}
                          />
                          {/* Validation indicator icon */}
                          {joinCode.length > 0 && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2">
                              {validation.valid ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-rose-400" />
                              )}
                            </span>
                          )}
                        </div>
                        {/* Validation message — green when valid, red with reason when invalid */}
                        {joinCode.length > 0 && (
                          <div
                            className={cn(
                              "mt-1.5 flex items-center gap-1.5 text-[10px] font-medium",
                              validation.valid ? "text-emerald-400" : "text-rose-400"
                            )}
                          >
                            {validation.valid ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                {validation.reason}
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" />
                                {validation.reason}
                              </>
                            )}
                          </div>
                        )}
                        {/* Info tooltip below the field */}
                        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <TooltipProvider delayDuration={0}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="h-3 w-3 cursor-help text-primary/60 hover:text-primary" />
                              </TooltipTrigger>
                              <TooltipContent side="right" className="max-w-[220px] bg-popover text-popover-foreground border border-border/60 shadow-xl">
                                <p className="text-xs">Ask the host for their 6-character session code (e.g. CRSR-7K). It&apos;s shown at the top of their session screen.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <span>Ask the host for their 6-character session code</span>
                        </div>
                      </Field>
                    );
                  })()}
                  <Field label="Your name">
                    <Input
                      value={joinName}
                      onChange={(e) => setJoinName(e.target.value)}
                      placeholder={displayName}
                      maxLength={32}
                      className="transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && validateSessionCode(joinCode).valid) handleJoin();
                      }}
                    />
                    {joinName.trim().length === 0 && (
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-400">
                        <Info className="h-3 w-3" />
                        Enter your display name to continue
                      </p>
                    )}
                  </Field>
                  <div className="rounded-md border border-border/40 bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
                    Enter the session code shared by the host. Real-time sync is
                    powered by WebSocket — all participants must join the same code.
                  </div>
                  <Button
                    onClick={handleJoin}
                    disabled={joining || !validateSessionCode(joinCode).valid}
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
            </div>

            {/* ────────── Live Preview card ────────── */}
            <SessionPreview
              hostName={createName.trim() || displayName}
              maxViewers={maxViewers}
              sessionLabel={sessionLabel.trim()}
            />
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
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Session code
                    </div>
                    {/* Connection indicator */}
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          isConnecting
                            ? "bg-amber-500 animate-pulse"
                            : isConnected
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                        )}
                      />
                      <span
                        className={
                          isConnecting
                            ? "text-amber-500"
                            : isConnected
                              ? "text-emerald-500"
                              : "text-rose-500"
                        }
                      >
                        {isConnecting
                          ? "Connecting…"
                          : isConnected
                            ? "Connected"
                            : "Disconnected"}
                      </span>
                    </span>
                    {/* Manual retry button — always visible while in a session */}
                    <Button
                      onClick={handleRetryConnect}
                      variant="ghost"
                      size="sm"
                      className="h-6 gap-1 px-2 text-[10px] font-semibold"
                      aria-label="Retry sync connection"
                      disabled={isConnecting}
                    >
                      {isConnecting ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCcw className="h-3 w-3" />
                      )}
                      Retry
                    </Button>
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

            {/* Connection error banner — only shown when something went wrong */}
            {connectError && !isConnected && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Sync connection issue</p>
                  <p className="mt-0.5 text-xs text-rose-200/80">
                    {connectError}
                  </p>
                </div>
                <Button
                  onClick={handleRetryConnect}
                  variant="outline"
                  size="sm"
                  className="shrink-0 border-rose-500/40 text-rose-100 hover:bg-rose-500/20"
                  disabled={isConnecting}
                >
                  {isConnecting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCcw className="h-3.5 w-3.5" />
                  )}
                  Retry
                </Button>
              </div>
            )}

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
                      Keep everyone on the same beat. Changes sync via WebSocket.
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
                        Sync:{" "}
                        <span
                          className={cn(
                            "font-semibold",
                            isConnecting
                              ? "text-amber-500"
                              : isConnected
                                ? "text-emerald-500"
                                : "text-rose-500"
                          )}
                        >
                          {isConnecting
                            ? "Connecting…"
                            : isConnected
                              ? "Live"
                              : "Disconnected"}
                        </span>{" "}
                        ·
                        Participants: <span className="font-mono text-foreground">{participants.length}</span> / {maxViewers}
                        {amHost && <span className="ml-1 text-primary font-semibold">(Host)</span>}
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
                    {participants.length === 0 ? (
                      <div className="py-4 text-center text-xs text-muted-foreground">
                        Waiting for participants to connect…
                      </div>
                    ) : (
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
                                    {p.id === mySocketId && (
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
                    )}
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
                        className="transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                      />
                      <Button onClick={handleSend} size="icon" disabled={!chatInput.trim() || !isConnected}>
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
        {/* Player controls */}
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

function formatTime(pct: number): string {
  const totalMin = (pct / 100) * 120;
  const h = Math.floor(totalMin / 60);
  const m = Math.floor(totalMin % 60);
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m`;
  return `${m}m`;
}

/* ───────────────────────── Session Preview ───────────────────────── */

/**
 * Live preview card shown below the lobby form. Reflects the current Create
 * Session form state so the user can see what their session will look like
 * before they hit "Create Session". Updates in real time as they type.
 */
function SessionPreview({
  hostName,
  maxViewers,
  sessionLabel,
}: {
  hostName: string;
  maxViewers: number;
  sessionLabel: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-primary/5 via-card/40 to-card/40 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
        <Radio className="h-3 w-3" />
        Live Preview
        <span className="ml-1 text-[9px] font-normal normal-case tracking-normal text-muted-foreground">
          — what your session will look like
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="font-semibold text-muted-foreground/70">Session Code:</span>
          <span className="font-mono font-bold tracking-wider text-foreground">AUTO-GEN</span>
        </span>
        <span aria-hidden="true" className="text-muted-foreground/30">•</span>
        <span className="inline-flex items-center gap-1">
          <span className="font-semibold text-muted-foreground/70">Host:</span>
          <span className="font-bold text-foreground">{hostName || "—"}</span>
        </span>
        <span aria-hidden="true" className="text-muted-foreground/30">•</span>
        <span className="inline-flex items-center gap-1">
          <span className="font-semibold text-muted-foreground/70">Max Viewers:</span>
          <span className="font-bold text-foreground">{maxViewers}</span>
        </span>
        <span aria-hidden="true" className="text-muted-foreground/30">•</span>
        <span className="inline-flex items-center gap-1">
          <span className="font-semibold text-muted-foreground/70">Auto-sync:</span>
          <span className="inline-flex items-center gap-0.5 font-bold text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            On
          </span>
        </span>
        {sessionLabel && (
          <>
            <span aria-hidden="true" className="text-muted-foreground/30">•</span>
            <span className="inline-flex items-center gap-1">
              <span className="font-semibold text-muted-foreground/70">Label:</span>
              <span className="font-medium text-foreground/90">{sessionLabel}</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
