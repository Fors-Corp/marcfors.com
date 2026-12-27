import { describe, expect, it } from "vitest";
import { WORD_ATLAS } from "@/data/wordAtlas";
import { settledAtlasLayout } from "@/lib/atlasLayout";
import { seedRing, settle } from "@/lib/atlasSim";

describe("settledAtlasLayout", () => {
  it("is the canvas's own settled layout, rounded to 4 decimals", () => {
    const pts = seedRing(WORD_ATLAS.nodes.length);
    settle(pts, WORD_ATLAS.edges);
    const layout = settledAtlasLayout();
    expect(layout).toHaveLength(WORD_ATLAS.nodes.length);
    layout.forEach((p, i) => {
      expect(p.x).toBeCloseTo(pts[i].x, 4);
      expect(p.y).toBeCloseTo(pts[i].y, 4);
      expect(Math.round(p.x * 1e4) / 1e4).toBe(p.x);
      expect(Math.round(p.y * 1e4) / 1e4).toBe(p.y);
    });
  });

  it("spreads the words out instead of piling them on the walls", () => {
    const layout = settledAtlasLayout();
    const onWall = layout.filter((p) => p.x <= 0.04 || p.x >= 0.97 || p.y <= 0.13 || p.y >= 0.94);
    expect(onWall).toHaveLength(0);
    layout.forEach((a, i) =>
      layout.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.02)),
    );
  });

  it("stays inside the sim's clamp box and is computed once", () => {
    const layout = settledAtlasLayout();
    for (const p of layout) {
      expect(p.x).toBeGreaterThanOrEqual(0.04);
      expect(p.x).toBeLessThanOrEqual(0.97);
      expect(p.y).toBeGreaterThanOrEqual(0.13);
      expect(p.y).toBeLessThanOrEqual(0.94);
    }
    expect(settledAtlasLayout()).toBe(layout);
  });
});
