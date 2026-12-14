// Which simulator screens the site shows, where they come from and where they are copied to.
// This file is the only place that knows the simulators' file names; src/screens.ts holds the
// captions and refers to the destination ids below (test/site-data.test.ts keeps the two in step).
import { copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";

/**
 * @typedef {{ id: string, source: string }} Pick  id: file name on the site; source: simulator name
 * @typedef {{ pick: Pick[], file: (source: string) => string }} DeviceSpec
 */

/** @param {[string, string][]} pairs [id, source] */
const picks = (pairs) => pairs.map(([id, source]) => ({ id, source }));

// The two pixel-art devices keep the 1x image (the page scales it with image-rendering: pixelated);
// the T-Deck uses the @3x render.
/** @type {Record<"t1" | "techo" | "tdeck", DeviceSpec>} */
export const DEVICES = {
  t1: {
    file: (s) => `t1-${s}.png`,
    pick: picks([
      ["splash", "splash"],
      ["messages", "state-messages-unread"],
      ["recent", "companion-buzzer-02-recent"],
      ["radio", "companion-buzzer-03-radio"],
      ["pairing", "state-pairing-pin"],
      ["advert", "companion-buzzer-06-advert"],
      ["gps", "state-gps-fix"],
      ["confirm", "state-confirm-offgrid"],
      ["status", "server-01-status"],
    ]),
  },
  techo: {
    file: (s) => `techo-${s}.png`,
    pick: picks([
      ["splash", "splash"],
      ["messages", "state-messages-unread"],
      ["recent", "companion-nobuzzer-02-recent"],
      ["radio", "companion-nobuzzer-03-radio"],
      ["pairing", "state-pairing-pin"],
      ["advert", "companion-nobuzzer-06-advert"],
      ["gps", "state-gps-fix"],
      ["confirm", "state-confirm-offgrid"],
      ["status", "server-01-status"],
    ]),
  },
  tdeck: {
    file: (s) => `${s}@3x.png`,
    pick: picks([
      ["home", "home"],
      ["chats", "chats"],
      ["chat-dm", "chat-dm"],
      ["msgdetail-path", "msgdetail-path"],
      ["contacts", "contacts"],
      ["radio-packets", "radio-packets"],
      ["settings-radio", "settings-radio"],
      ["shade-home", "shade-home"],
      ["splash", "splash"],
    ]),
  },
};

/**
 * The copies to make: simulator output directories in, public/screens layout out.
 * @param {Record<keyof typeof DEVICES, string>} srcDirs directory each simulator wrote into
 * @param {string} outDir normally public/screens
 * @returns {{ device: string, from: string, to: string }[]}
 */
export function planCopies(srcDirs, outDir) {
  return Object.entries(DEVICES).flatMap(([device, spec]) =>
    spec.pick.map((p) => ({
      device,
      from: path.join(srcDirs[/** @type {keyof typeof DEVICES} */ (device)], spec.file(p.source)),
      to: path.join(outDir, device, `${p.id}.png`),
    })),
  );
}

/**
 * Copies every planned file. Nothing is written unless all sources exist, so a half-failed
 * simulator run cannot leave a mixed set of old and new screens.
 * @param {{ from: string, to: string }[]} plan
 * @returns {Promise<void>}
 */
export async function copySelected(plan) {
  const missing = [];
  for (const { from } of plan) {
    const ok = await stat(from).then(
      (s) => s.isFile(),
      () => false,
    );
    if (!ok) missing.push(from);
  }
  if (missing.length > 0) {
    throw new Error(
      `simulator output is missing ${String(missing.length)} file(s):\n${missing.join("\n")}`,
    );
  }
  for (const { from, to } of plan) {
    await mkdir(path.dirname(to), { recursive: true });
    await copyFile(from, to);
  }
}

/**
 * The cargo invocations that render each device's screens into `dirs`.
 * @param {{ embermesh: string, tdeck: string }} checkouts absolute paths
 * @param {Record<keyof typeof DEVICES, string>} dirs
 * @returns {{ device: string, cwd: string, command: string, args: string[] }[]}
 */
export function renderCommands(checkouts, dirs) {
  const t1 = [
    "run",
    "--locked",
    "--manifest-path",
    "fw-nrf/host-tests/Cargo.toml",
    "--target",
    "x86_64-unknown-linux-gnu",
  ];
  return [
    {
      device: "t1",
      cwd: checkouts.embermesh,
      command: "cargo",
      args: [...t1, "--example", "render_screens", "--", dirs.t1],
    },
    {
      device: "techo",
      cwd: checkouts.embermesh,
      command: "cargo",
      args: [...t1, "--features", "epd", "--example", "render_screens", "--", dirs.techo],
    },
    {
      device: "tdeck",
      cwd: checkouts.tdeck,
      command: "cargo",
      args: [
        "run",
        "-p",
        "em-ui",
        "--features",
        "sim",
        "--example",
        "render_all",
        "--",
        dirs.tdeck,
      ],
    },
  ];
}
