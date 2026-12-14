export type BoardStatus = "released" | "development";

export interface Board {
  name: string;
  chip: string;
  radio: string;
  roles: string;
  status: BoardStatus;
  /** Shown after the status word, for example "newest port". */
  statusNote?: string;
}

/** From the firmware's dev branch. */
export const BOARDS: readonly Board[] = [
  {
    name: "Seeed XIAO nRF52840 + Wio-SX1262",
    chip: "nRF52840",
    radio: "SX1262",
    roles: "all five",
    status: "released",
  },
  {
    name: "Heltec Mesh Node T1",
    chip: "nRF52840",
    radio: "SX1262",
    roles: "all five",
    status: "released",
  },
  {
    name: "Heltec Mesh Node T096",
    chip: "nRF52840",
    radio: "SX1262 + KCT8103L PA/LNA",
    roles: "all five",
    status: "released",
  },
  {
    name: "LilyGo T-Echo",
    chip: "nRF52840",
    radio: "SX1262",
    roles: "all five",
    status: "released",
  },
  {
    name: "RAK3401 + RAK13302 1 W",
    chip: "nRF52840",
    radio: "SX1262",
    roles: "companion, repeater",
    status: "released",
  },
  {
    name: "Seeed XIAO nRF54L15 + Wio-SX1262",
    chip: "nRF54L15",
    radio: "SX1262",
    roles: "all five",
    status: "released",
    statusNote: "newest port",
  },
  {
    name: "Seeed XIAO ESP32-S3 + Wio-SX1262",
    chip: "ESP32-S3",
    radio: "SX1262",
    roles: "all five, observer, MQTT uplink",
    status: "released",
    statusNote: "newest port",
  },
  {
    name: "RAK4631 WisBlock core",
    chip: "nRF52840",
    radio: "SX1262",
    roles: "all five, RAK1901 and RAK1906 sensors",
    status: "development",
  },
  {
    name: "RAK3112 (RAK3312 core)",
    chip: "ESP32-S3",
    radio: "SX1262",
    roles: "repeater, room server, sensor, KISS, observer",
    status: "development",
  },
];

export function statusText(b: Board): string {
  const word = b.status === "released" ? "Released" : "Development and test only";
  return b.statusNote ? `${word} (${b.statusNote})` : word;
}
