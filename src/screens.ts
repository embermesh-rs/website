export type DeviceId = "t1" | "techo" | "tdeck";

export interface Screen {
  /** File name under /screens/<device>/ without extension (see scripts/lib/screens.mjs). */
  id: string;
  title: string;
  caption: string;
}

export interface Device {
  id: DeviceId;
  /** Tab label. */
  label: string;
  note: string;
  /** Pixel-art devices keep their 1x render and are scaled up without smoothing. */
  pixelated: boolean;
  /** Pixel size of the files, for layout before they load. */
  width: number;
  height: number;
  screens: readonly Screen[];
}

const pixelScreens: readonly Screen[] = [
  { id: "splash", title: "Boot", caption: "splash with the node name and version" },
  { id: "messages", title: "Messages", caption: "unread count and the app link" },
  { id: "recent", title: "Recent", caption: "nodes heard lately" },
  { id: "radio", title: "Radio", caption: "preset, TX power, noise floor and counters" },
  { id: "pairing", title: "Pairing", caption: "the Bluetooth PIN while the phone pairs" },
  { id: "advert", title: "Advert", caption: "send a zero-hop or flood advert" },
  { id: "gps", title: "GPS", caption: "fix, satellites and position" },
  { id: "confirm", title: "Confirm", caption: "a second press confirms off-grid mode" },
  { id: "status", title: "Repeater status", caption: "what a repeater shows" },
];

/** Tab order is display order; the first device is shown first. */
export const DEVICES: readonly Device[] = [
  {
    id: "t1",
    label: "Mesh Node T1",
    note: "Heltec Mesh Node T1 and T096 · 160 × 80 colour",
    pixelated: true,
    width: 160,
    height: 80,
    screens: pixelScreens,
  },
  {
    id: "techo",
    label: "T-Echo",
    note: "LilyGo T-Echo · 200 × 200 e-paper",
    pixelated: true,
    width: 200,
    height: 200,
    screens: pixelScreens,
  },
  {
    id: "tdeck",
    label: "T-Deck (in development)",
    note: "LilyGo T-Deck · 320 × 240 colour · in development",
    pixelated: false,
    width: 960,
    height: 720,
    screens: [
      {
        id: "home",
        title: "Home",
        caption: "unread chats, contacts and the radio preset at a glance",
      },
      {
        id: "chats",
        title: "Chats",
        caption: "DMs, channels and repeaters in one list, filtered as you type",
      },
      {
        id: "chat-dm",
        title: "Direct message",
        caption: "delivery state on every message you send",
      },
      {
        id: "msgdetail-path",
        title: "Message path",
        caption: "see the route a message took and trace it",
      },
      { id: "contacts", title: "Contacts", caption: "everyone your node has heard" },
      { id: "radio-packets", title: "Radio", caption: "live packet log with signal readings" },
      {
        id: "settings-radio",
        title: "Radio settings",
        caption: "presets and custom settings with checks",
      },
      {
        id: "shade-home",
        title: "Quick settings",
        caption: "brightness, Bluetooth, GPS and adverts in one pull-down",
      },
      { id: "splash", title: "Boot", caption: "the EmberMesh splash" },
    ],
  },
];

export function screenUrl(device: Device, screen: Screen): string {
  return `/screens/${device.id}/${screen.id}.png`;
}

export function screenAlt(device: Device, screen: Screen): string {
  return `${device.note}, ${screen.title} screen`;
}
