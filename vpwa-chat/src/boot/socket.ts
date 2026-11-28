import { defineBoot } from '#q-app';
import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = () => socket;

export function connectSocket(token: string) {
  socket?.disconnect();
  socket = io(import.meta.env.VITE_API_URL ?? 'http://localhost:3333', {
    auth: { token },
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export default defineBoot(() => {});
