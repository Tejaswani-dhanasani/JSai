const clients = new Set();

export function subscribeToSchemeUpdates(response) {
  clients.add(response);
  return () => clients.delete(response);
}

export function publishSchemeUpdate(scheme) {
  publishEvent('schemes-updated', { name: scheme.name });
}

export function publishStatsUpdate() {
  publishEvent('stats-updated', {});
}

function publishEvent(type, payload) {
  const data = JSON.stringify(payload);
  for (const client of clients) {
    if (client.destroyed || client.writableEnded) {
      clients.delete(client);
      continue;
    }
    client.write(`event: ${type}\ndata: ${data}\n\n`);
  }
}
