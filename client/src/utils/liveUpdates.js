const CHANNEL_NAME = 'janaseva-portal-updates';
let channel;
let eventSource;
const listeners = new Set();
const statsListeners = new Set();

function getChannel() {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.addEventListener('message', (event) => {
      if (event.data?.type === 'schemes-updated') {
        listeners.forEach((callback) => callback());
      }
    });
  }
  return channel;
}

function startEventStream() {
  if (typeof EventSource === 'undefined' || eventSource) return;
  const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
  eventSource = new EventSource(`${apiBase}/api/schemes/updates`);
  eventSource.addEventListener('schemes-updated', () => {
    listeners.forEach((callback) => callback());
  });
  eventSource.addEventListener('stats-updated', () => {
    statsListeners.forEach((callback) => callback());
  });
}

function stopEventStreamIfUnused() {
  if (listeners.size === 0 && statsListeners.size === 0 && eventSource) {
    eventSource.close();
    eventSource = null;
  }
}

export function publishSchemeUpdate() {
  getChannel()?.postMessage({ type: 'schemes-updated' });
}

export function subscribeToSchemeUpdates(callback) {
  listeners.add(callback);
  getChannel();
  startEventStream();
  return () => {
    listeners.delete(callback);
    stopEventStreamIfUnused();
  };
}

export function subscribeToStatsUpdates(callback) {
  statsListeners.add(callback);
  startEventStream();
  return () => {
    statsListeners.delete(callback);
    stopEventStreamIfUnused();
  };
}
