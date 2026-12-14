import { WebSocket, WebSocketServer } from 'ws';
import { RealtimeNotifier } from '../../domain/ports/RealtimeNotifier.js';

/**
 * WebSocket adapter implementing RealtimeNotifier using ws over the HTTP server.
 */
export class WsRealtimeNotifier extends RealtimeNotifier {
  constructor({ server, path = '/ws' }) {
    super();
    this.wss = new WebSocketServer({ server, path });
  }

  broadcast(eventName, payload) {
    const message = JSON.stringify({ event: eventName, payload });
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  close() {
    for (const client of this.wss.clients) {
      client.terminate();
    }
    this.wss.close();
  }
}
