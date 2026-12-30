/** Een client zoals de UniFi Network-API hem geeft (alleen verbonden apparaten). */
export interface UnifiClient {
  id: string;
  type: string;
  name?: string;
  ipAddress?: string;
  /** Ontbreekt bij VPN- en Teleport-clients. */
  macAddress?: string;
  uplinkDeviceId?: string;
  connectedAt?: string;
}

/** Eigen UniFi-apparatuur: gateway, switches en accesspoints. */
export interface UnifiDevice {
  id: string;
  name: string;
  model: string;
  state: string;
  ipAddress?: string;
  firmwareVersion?: string;
  firmwareUpdatable?: boolean;
}

export interface NetDevice {
  mac: string;
  name: string;
  /** Eigen naam, gaat voor de naam uit UniFi. */
  alias: string | null;
  ip: string | null;
  wired: boolean;
  uplinkId: string | null;
  firstSeen: string;
  lastSeen: string;
  online: boolean;
  /** Aantal metingen op rij waarin het apparaat ontbrak. */
  misses: number;
  known: boolean;
  watched: boolean;
  offlineAlerted: boolean;
  /** Vast IP-adres dat het apparaat hoort te hebben; null = niet controleren. */
  expectedIp: string | null;
  /** Afwijkend adres waarvoor al gewaarschuwd is. */
  ipAlertedFor: string | null;
}

export interface InfraDevice extends UnifiDevice {
  offlineSince: string | null;
  alerted: boolean;
}

export interface NetState {
  baselineDone: boolean;
  updatedAt: string | null;
  devices: Record<string, NetDevice>;
  infra: Record<string, InfraDevice>;
  /** IP-adres → sinds wanneer twee apparaten het tegelijk gebruiken. */
  conflicts: Record<string, { since: string; alerted: boolean }>;
  /** Storing in het ophalen zelf (internet thuis weg, sleutel geweigerd). */
  failure: { since: string; message: string; alerted: boolean } | null;
}

export type NetEventKind =
  | "nieuw"
  | "weg"
  | "terug"
  | "ip"
  | "conflict"
  | "storing"
  | "hersteld";

export interface NetEvent {
  kind: NetEventKind;
  title: string;
  body: string;
  at: string;
}

export interface NetLogEntry extends NetEvent {
  id: string;
}

export interface NetStatus {
  configured: boolean;
  updatedAt: string | null;
  failure: { since: string; message: string } | null;
  devices: NetDevice[];
  infra: InfraDevice[];
  conflicts: string[];
}

export type InternetRange = "24h" | "7d" | "30d";

export interface InternetPoint {
  at: string;
  avgLatency: number | null;
  maxLatency: number | null;
  packetLoss: number | null;
  uptime: number | null;
}

export interface InternetHistory {
  range: InternetRange;
  isp: string | null;
  points: InternetPoint[];
  avgLatency: number | null;
  packetLoss: number | null;
  /** Geschatte uitval in minuten, afgeleid van het uptime-percentage. */
  downMinutes: number;
}

export const emptyNetState: NetState = {
  baselineDone: false,
  updatedAt: null,
  devices: {},
  infra: {},
  conflicts: {},
  failure: null,
};
