import { describe, it, expect } from "vitest";
import { fitWithin, isDataURL, dataURLsLength } from "./imageCompression";

describe("fitWithin", () => {
  it("keeps images that already fit", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("scales landscape images down to the max width", () => {
    expect(fitWithin(4000, 2000)).toEqual({ width: 1920, height: 960 });
  });

  it("scales portrait images down to the max height", () => {
    expect(fitWithin(3000, 4000)).toEqual({ width: 810, height: 1080 });
  });
});

describe("isDataURL", () => {
  it("tells data URLs from regular URLs", () => {
    expect(isDataURL("data:image/jpeg;base64,abc")).toBe(true);
    expect(isDataURL("https://ameba.cat/api/media/a.jpg")).toBe(false);
    expect(isDataURL(undefined)).toBe(false);
  });
});

describe("dataURLsLength", () => {
  it("only counts data URLs", () => {
    const values = ["data:image/jpeg;base64,abcd", "https://ameba.cat/a.jpg", "data:x"];
    expect(dataURLsLength(values)).toBe(27 + 6);
  });
});
