import { describe, expect, it } from "vitest";
import {
  DEFAULT_OVERLAY_VIEW,
  overlayQuery,
  parseOverlaySettings,
  parseOverlayView,
  serializeOverlaySettings,
} from "@/lib/overlay";

describe("overlay settings", () => {
  it("reads attempt and best, and treats anything else as unset", () => {
    expect(parseOverlaySettings('{"attempt":2,"best":3}')).toEqual({ attempt: 2, best: 3 });
    expect(parseOverlaySettings('{"attempt":-1,"best":"3"}')).toEqual({ attempt: null, best: null });
    expect(parseOverlaySettings("not json")).toEqual({ attempt: null, best: null });
    expect(parseOverlaySettings(null)).toEqual({ attempt: null, best: null });
  });

  it("round-trips", () => {
    const s = { attempt: 7, best: null };
    expect(parseOverlaySettings(serializeOverlaySettings(s))).toEqual(s);
  });
});

describe("overlay view", () => {
  it("defaults to every widget in a row", () => {
    expect(parseOverlayView({})).toEqual(DEFAULT_OVERLAY_VIEW);
    expect(overlayQuery(DEFAULT_OVERLAY_VIEW)).toBe("");
  });

  it("keeps known widgets, players and a bounded scale", () => {
    const view = parseOverlayView(new URLSearchParams("w=badges,nope,team,badges&layout=column&p=2,1,9&scale=150"));
    expect(view).toEqual({ widgets: ["badges", "team"], layout: "column", players: [1, 2], scale: 1.5 });
    expect(parseOverlayView(new URLSearchParams(overlayQuery(view)))).toEqual(view);
    expect(overlayQuery(view)).toBe("?w=badges,team&layout=column&p=1,2&scale=150");
  });

  it("ignores an out-of-range scale and an empty widget list", () => {
    expect(parseOverlayView({ scale: "1000", w: "x" })).toEqual(DEFAULT_OVERLAY_VIEW);
  });
});
