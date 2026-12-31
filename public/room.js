// Stands in for Claude's live "room" on a self-hosted copy. Join a private group with ?room=name
(() => {
  const group = new URLSearchParams(location.search).get('room') || 'main';
  const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${encodeURIComponent(group)}`;
  let ws, mine = {}, listener, lost;
  const send = data => { if (ws?.readyState === 1) ws.send(JSON.stringify(data)); };
  const connect = () => {
    ws = new WebSocket(url);
    ws.onopen = () => send(mine);
    ws.onmessage = e => listener?.({ peers: JSON.parse(e.data) });
    ws.onclose = () => { listener?.({ peers: [] }); setTimeout(connect, 2000); };
  };
  const room = {
    presence: async patch => { Object.assign(mine, patch); send(patch); },
    onPeers: fn => { listener = fn; },
  };
  connect();
  window.claude = { use: async name => (name === 'room' ? room : null) };
})();
