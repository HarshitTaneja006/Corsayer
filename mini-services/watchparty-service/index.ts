import { createServer } from "http";
import { Server, Socket } from "socket.io";

const httpServer = createServer();

// CORS: restrict Socket.IO connections to configured origins (comma-separated
// WATCHPARTY_ALLOWED_ORIGINS env, defaulting to the local dev app). Was origin:"*",
// which let any website open a socket and join/disrupt watch parties.
const ALLOWED_ORIGINS = (process.env.WATCHPARTY_ALLOWED_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Input length caps — payloads arrive from arbitrary clients.
const MAX_CODE_LEN = 12;
const MAX_NAME_LEN = 40;
const MAX_MSG_LEN = 500;

const io = new Server(httpServer, {
  path: "/",
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

/* ──────────────── room state ──────────────── */

interface RoomParticipant {
  id: string;
  name: string;
}

// sessionCode → Set of participants
const rooms = new Map<string, Set<RoomParticipant>>();

function getRoom(code: string): Set<RoomParticipant> {
  if (!rooms.has(code)) {
    rooms.set(code, new Set());
  }
  return rooms.get(code)!;
}

function removeFromAllRooms(socketId: string): { code: string; name: string }[] {
  const left: { code: string; name: string }[] = [];
  for (const [code, participants] of rooms) {
    for (const p of participants) {
      if (p.id === socketId) {
        participants.delete(p);
        left.push({ code, name: p.name });
        break;
      }
    }
    // Clean up empty rooms
    if (participants.size === 0) {
      rooms.delete(code);
    }
  }
  return left;
}

function findParticipantName(socketId: string): string {
  for (const [, participants] of rooms) {
    for (const p of participants) {
      if (p.id === socketId) return p.name;
    }
  }
  return "Unknown";
}

/* ──────────────── connection handler ──────────────── */

io.on("connection", (socket: Socket) => {
  console.log(`[watchparty] Connected: ${socket.id}`);

  /* ─── join-session ─── */
  socket.on(
    "join-session",
    (payload: { sessionCode: string; name: string }) => {
      const { sessionCode, name } = payload;
      if (!sessionCode || !name) return;
      if (sessionCode.length > MAX_CODE_LEN || name.length > MAX_NAME_LEN) return;

      const room = getRoom(sessionCode);

      // Remove previous entry for this socket if rejoining
      for (const p of room) {
        if (p.id === socket.id) {
          room.delete(p);
          break;
        }
      }

      room.add({ id: socket.id, name });
      socket.join(sessionCode);

      // Notify everyone in the room (including sender) about the new participant list
      const participantList = Array.from(room).map((p) => ({
        id: p.id,
        name: p.name,
      }));

      io.to(sessionCode).emit("participant-joined", {
        participants: participantList,
        joined: { id: socket.id, name },
      });

      console.log(
        `[watchparty] ${name} joined room ${sessionCode} (${room.size} participants)`
      );
    }
  );

  /* ─── leave-session ─── */
  socket.on(
    "leave-session",
    (payload: { sessionCode: string; name: string }) => {
      const { sessionCode, name } = payload;
      if (!sessionCode) return;

      const room = rooms.get(sessionCode);
      if (!room) return;

      for (const p of room) {
        if (p.id === socket.id) {
          room.delete(p);
          break;
        }
      }

      socket.leave(sessionCode);

      // Clean up empty rooms
      if (room.size === 0) {
        rooms.delete(sessionCode);
      } else {
        const participantList = Array.from(room).map((p) => ({
          id: p.id,
          name: p.name,
        }));
        io.to(sessionCode).emit("participant-left", {
          participants: participantList,
          left: { id: socket.id, name },
        });
      }

      console.log(
        `[watchparty] ${name} left room ${sessionCode} (${room?.size ?? 0} remaining)`
      );
    }
  );

  /* ─── sync-play ─── */
  socket.on(
    "sync-play",
    (payload: { sessionCode: string; time: number }) => {
      const { sessionCode, time } = payload;
      socket.to(sessionCode).emit("play", { time });
      console.log(`[watchparty] sync-play in ${sessionCode} at ${time}`);
    }
  );

  /* ─── sync-pause ─── */
  socket.on(
    "sync-pause",
    (payload: { sessionCode: string; time: number }) => {
      const { sessionCode, time } = payload;
      socket.to(sessionCode).emit("pause", { time });
      console.log(`[watchparty] sync-pause in ${sessionCode} at ${time}`);
    }
  );

  /* ─── sync-seek ─── */
  socket.on(
    "sync-seek",
    (payload: { sessionCode: string; time: number }) => {
      const { sessionCode, time } = payload;
      socket.to(sessionCode).emit("seek", { time });
      console.log(`[watchparty] sync-seek in ${sessionCode} to ${time}`);
    }
  );

  /* ─── sync-title ─── */
  socket.on(
    "sync-title",
    (payload: {
      sessionCode: string;
      tmdbId: number;
      type: string;
      title: string;
    }) => {
      const { sessionCode, ...rest } = payload;
      socket.to(sessionCode).emit("title-change", rest);
      console.log(
        `[watchparty] sync-title in ${sessionCode}: ${rest.title}`
      );
    }
  );

  /* ─── chat-message ─── */
  socket.on(
    "chat-message",
    (payload: { sessionCode: string; name: string; text: string }) => {
      const { sessionCode, name, text } = payload;
      if (!sessionCode || !name || !text) return;
      if (
        sessionCode.length > MAX_CODE_LEN ||
        name.length > MAX_NAME_LEN ||
        text.length > MAX_MSG_LEN
      )
        return;

      const msg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: name,
        text,
        at: Date.now(),
      };

      // Broadcast to ALL in the room (including sender)
      io.to(sessionCode).emit("chat-message", msg);
      console.log(
        `[watchparty] chat in ${sessionCode}: ${name}: ${text.slice(0, 40)}`
      );
    }
  );

  /* ─── get-participants ─── */
  socket.on(
    "get-participants",
    (payload: { sessionCode: string }, callback?: (data: unknown) => void) => {
      const { sessionCode } = payload;
      const room = rooms.get(sessionCode);
      const participantList = room
        ? Array.from(room).map((p) => ({ id: p.id, name: p.name }))
        : [];
      if (callback) {
        callback(participantList);
      } else {
        socket.emit("participants-list", participantList);
      }
    }
  );

  /* ─── disconnect ─── */
  socket.on("disconnect", () => {
    const leftRooms = removeFromAllRooms(socket.id);
    for (const { code, name } of leftRooms) {
      const room = rooms.get(code);
      if (room && room.size > 0) {
        const participantList = Array.from(room).map((p) => ({
          id: p.id,
          name: p.name,
        }));
        io.to(code).emit("participant-left", {
          participants: participantList,
          left: { id: socket.id, name },
        });
      }
    }
    console.log(
      `[watchparty] Disconnected: ${socket.id} (left ${leftRooms.length} room(s))`
    );
  });

  socket.on("error", (error: Error) => {
    console.error(`[watchparty] Socket error (${socket.id}):`, error);
  });
});

/* ──────────────── start server ──────────────── */

const PORT = 3003;
httpServer.listen(PORT, () => {
  console.log(`[watchparty] Watch Party service running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("[watchparty] Received SIGTERM, shutting down...");
  io.close();
  httpServer.close(() => {
    console.log("[watchparty] Server closed");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("[watchparty] Received SIGINT, shutting down...");
  io.close();
  httpServer.close(() => {
    console.log("[watchparty] Server closed");
    process.exit(0);
  });
});
