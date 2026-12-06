const CHANNEL_NAME = 'janaseva-portal-updates';
let channel;

function getChannel() {
  if (typeof BroadcastChannel === 'undefined') return null;
  channel ??= new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function publishSchemeUpdate() {
  getChannel()?.postMessage({ type: 'schemes-updated' });
}

export function subscribeToSchemeUpdates(callback) {
  const updatesChannel = getChannel();
  if (!updatesChannel) return () => {};

  const handleMessage = (event) => {
    if (event.data?.type === 'schemes-updated') callback();
  };
  updatesChannel.addEventListener('message', handleMessage);
  return () => updatesChannel.removeEventListener('message', handleMessage);
}
