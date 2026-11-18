import type { Connector, ChannelKind } from "./types";
import { mockConnector } from "./mock";
import { instagramConnector } from "./instagram";
import { googleConnector } from "./google";
import { whatsappConnector } from "./whatsapp";

export * from "./types";

const map: Record<ChannelKind, Connector> = {
  MOCK: mockConnector,
  INSTAGRAM: instagramConnector,
  GOOGLE: googleConnector,
  WHATSAPP: whatsappConnector,
};

export function getConnector(type: ChannelKind): Connector {
  return map[type];
}
