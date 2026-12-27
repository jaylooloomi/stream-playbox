import { afterEach, expect, it, vi } from "vitest";
import { makeLens } from "./lens.js";
import { Scene, Mesh } from "three";

afterEach(() => vi.unstubAllGlobals());

it.each(["hold", "slip"])(
  "keeps a rapid %s and its full bundle inside the crop",
  (kind) => {
    vi.stubGlobal("innerWidth", 1280);
    vi.stubGlobal("innerHeight", 720);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const main = { right: 9, top: 5 };
    const renderer = {
      shadowMap: { autoUpdate: true },
      autoClear: true,
      render: vi.fn(),
      setViewport: vi.fn(),
      setRenderTarget: vi.fn(),
    };
    const scene = new Scene();
    const mesh = new Mesh();
    const material = mesh.material;
    scene.add(mesh);
    const lens = makeLens(renderer, scene, main);
    renderer.render.mockImplementationOnce(() => {
      expect(mesh.material).not.toBe(material);
    });
    const offsets = [0, 0.27, 0.54, 0.81, 1.08];
    const items = offsets.map((offset) => ({
      body: { translation: () => ({ x: 2, y: -1 - offset }) },
    }));
    lens.focus(kind, { x: -2, y: 2 }, { items, offsets });
    lens.draw(1 / 30);
    expect(mesh.material).toBe(material);
    const close = renderer.render.mock.calls[0][1];
    for (const item of items) {
      const p = item.body.translation();
      expect(
        Math.hypot(close.position.x - p.x, close.position.y - p.y) + 0.16,
      ).toBeLessThan(close.right * 0.92);
    }
    expect(main).toEqual({ right: 9, top: 5 });
    expect(renderer.setViewport).toHaveBeenLastCalledWith(0, 0, 1280, 720);
    expect(renderer.shadowMap.autoUpdate).toBe(true);
    lens.clear();
    renderer.render.mockClear();
    lens.draw(0.1);
    expect(renderer.render).not.toHaveBeenCalled();
  },
);
