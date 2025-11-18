import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:8081';

export const createChatSocket = (token: string): Socket => {
  return io(SOCKET_URL, {
    transports: ['websocket'],
    auth: {
      token,
    },
    extraHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
};
