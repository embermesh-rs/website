import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEVICES, copySelected, planCopies, renderCommands } from "../scripts/lib/screens.mjs";
import { parseCli } from "../scripts/update-screens.mjs";

let tmp = "";
beforeEach(async () => {
  tmp = await mkdtemp(path.join(os.tmpdir(), "em-screens-test-"));
});
afterEach(async () => {
  await rm(tmp, { recursive: true, force: true });
});

const dirs = () => ({
  t1: path.join(tmp, "in", "t1"),
  techo: path.join(tmp, "in", "techo"),
  tdeck: path.join(tmp, "in", "tdeck"),
});

/** Writes every file the plan would read, plus noise the plan must ignore. */
async function fakeSimulatorOutput(): Promise<void> {
  const d = dirs();
  for (const [device, dir] of Object.entries(d)) {
    await mkdir(dir, { recursive: true });
    const spec = DEVICES[device as keyof typeof DEVICES];
    for (const p of spec.pick)
      await writeFile(path.join(dir, spec.file(p.source)), `${device}:${p.id}`);
    await writeFile(path.join(dir, "not-selected.png"), "x");
  }
}

describe("planCopies", () => {
  it("selects nine screens per device from the right files", () => {
    const plan = planCopies(dirs(), "/out");
    expect(plan).toHaveLength(27);
    const find = (device: string, id: string) =>
      plan.find((p) => p.to === path.join("/out", device, `${id}.png`));
    expect(find("t1", "recent")?.from).toBe(
      path.join(dirs().t1, "t1-companion-buzzer-02-recent.png"),
    );
    expect(find("techo", "recent")?.from).toBe(
      path.join(dirs().techo, "techo-companion-nobuzzer-02-recent.png"),
    );
    expect(find("techo", "messages")?.from).toBe(
      path.join(dirs().techo, "techo-state-messages-unread.png"),
    );
    expect(find("tdeck", "msgdetail-path")?.from).toBe(
      path.join(dirs().tdeck, "msgdetail-path@3x.png"),
    );
  });

  it("uses the 1x image for pixel-art devices and @3x for the T-Deck", () => {
    const plan = planCopies(dirs(), "/out");
    expect(plan.filter((p) => p.device !== "tdeck").some((p) => p.from.includes("@"))).toBe(false);
    expect(plan.filter((p) => p.device === "tdeck").every((p) => p.from.endsWith("@3x.png"))).toBe(
      true,
    );
  });

  it("gives every device unique destination names", () => {
    const plan = planCopies(dirs(), "/out");
    expect(new Set(plan.map((p) => p.to)).size).toBe(plan.length);
  });
});

describe("copySelected", () => {
  it("copies only the selected screens", async () => {
    await fakeSimulatorOutput();
    const out = path.join(tmp, "out");
    await copySelected(planCopies(dirs(), out));
    expect(await readFile(path.join(out, "t1", "gps.png"), "utf8")).toBe("t1:gps");
    expect(await readFile(path.join(out, "tdeck", "home.png"), "utf8")).toBe("tdeck:home");
    await expect(readFile(path.join(out, "t1", "not-selected.png"))).rejects.toThrow();
  });

  it("writes nothing and names the missing files when a source is absent", async () => {
    await fakeSimulatorOutput();
    await rm(path.join(dirs().techo, "techo-state-gps-fix.png"));
    const out = path.join(tmp, "out");
    await expect(copySelected(planCopies(dirs(), out))).rejects.toThrow(/techo-state-gps-fix\.png/);
    await expect(readFile(path.join(out, "t1", "splash.png"))).rejects.toThrow();
  });
});

describe("renderCommands", () => {
  const simDirs = { t1: "/sim/t1", techo: "/sim/techo", tdeck: "/sim/tdeck" };
  const cmds = renderCommands({ embermesh: "/e", tdeck: "/t" }, simDirs);
  it("runs the T1 and T-Echo simulators in the embermesh checkout, T-Echo with epd", () => {
    expect(cmds[0]?.cwd).toBe("/e");
    expect(cmds[0]?.args).not.toContain("epd");
    expect(cmds[1]?.args).toContain("--features");
    expect(cmds[1]?.args).toContain("epd");
    expect(cmds[0]?.args.slice(-2)).toEqual(["--", simDirs.t1]);
    expect(cmds[0]?.args).toContain("--locked");
  });
  it("runs the T-Deck simulator in the tdeck checkout", () => {
    expect(cmds[2]?.cwd).toBe("/t");
    expect(cmds[2]?.args.join(" ")).toBe(
      `run -p em-ui --features sim --example render_all -- ${simDirs.tdeck}`,
    );
  });
});

describe("parseCli", () => {
  it("resolves both checkouts", () => {
    expect(parseCli(["--embermesh", "/a", "--tdeck", "/b"])).toEqual({
      embermesh: "/a",
      tdeck: "/b",
    });
  });
  it("requires both flags", () => {
    expect(() => parseCli(["--embermesh", "/a"])).toThrow(/usage/);
    expect(() => parseCli([])).toThrow(/usage/);
  });
});
