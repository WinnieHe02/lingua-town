// Thin wrapper around the Socket.IO connection.
/* global io */
export const socket = io();

// Emit with an acknowledgement and get a Promise back. Rejects after `timeout` ms.
export function request(event, payload, timeout = 8000) {
  return new Promise((resolve, reject) => {
    socket.timeout(timeout).emit(event, payload, (err, res) => (err ? reject(err) : resolve(res)));
  });
}
