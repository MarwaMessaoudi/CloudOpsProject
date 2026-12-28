import { io, Socket } from "socket.io-client";
import { API_URL, getToken } from "./api";

let socket: Socket | null = null;

/** One shared WebSocket connection for the whole app. */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(`${API_URL}/realtime`, {
      // a function: the current token is read again on every (re)connection
      auth: (cb) => cb({ token: getToken() }),
      autoConnect: false,
    });
  }
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}