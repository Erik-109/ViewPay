/**
 * Port for broadcasting realtime domain/application events to connected clients.
 */
export class RealtimeNotifier {
  broadcast(_eventName, _payload) {
    throw new Error('RealtimeNotifier.broadcast() no implementado');
  }
}
