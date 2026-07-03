import { describe, expect, it } from "vitest";
import { SIX_HUE_NAMES, TWELVE_HUE_NAMES } from "./index";

describe("hue name tables", () => {
  it("has six entries for 6-color separation", () => {
    expect(SIX_HUE_NAMES).toHaveLength(6);
  });

  it("has twelve entries for 12-color separation", () => {
    expect(TWELVE_HUE_NAMES).toHaveLength(12);
  });

  it("starts both tables at Red", () => {
    expect(SIX_HUE_NAMES[0]).toBe("Red");
    expect(TWELVE_HUE_NAMES[0]).toBe("Red");
  });
});
