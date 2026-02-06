// Manages tmi.js connections per channel (anonymous read-only)
import tmi from "tmi.js";
import { addTwitchMessage } from "./twitch-chat";

const clients = new Map<string, tmi.Client>();

function getOrCreateClient(channel: string): tmi.Client {
  const normalized = channel.toLowerCase().replace(/^#/, "");
  const chan = `#${normalized}`;
  let client = clients.get(chan);
  if (client) return client;
  client = new tmi.Client({
    options: { debug: false },
    connection: { reconnect: true, secure: true },
    channels: [chan],
  });
  client.on("message", (_chan, userstate, message) => {
    addTwitchMessage(_chan, userstate, message);
  });
  client.connect().catch(() => {});
  clients.set(chan, client);
  return client;
}

export function ensureTwitchChannel(channel: string): void {
  if (!channel?.trim()) return;
  getOrCreateClient(channel);
}

export function disconnectTwitchChannel(channel: string): void {
  const normalized = channel.toLowerCase().replace(/^#/, "");
  const chan = `#${normalized}`;
  const client = clients.get(chan);
  if (client) {
    client.disconnect();
    clients.delete(chan);
  }
}
