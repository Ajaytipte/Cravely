import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  const token = localStorage.getItem('cravely_customer_token');
  if (!socket) {
    const url = import.meta.env.VITE_SOCKET_URL || '/';
    socket = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}

export function resetSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
