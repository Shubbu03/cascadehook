import { expect, test } from "bun:test";
import { isChristmasSeason } from "./season";

test("the season runs from December 15 through January 1", () => {
  expect(isChristmasSeason(new Date(2026, 11, 14, 23, 59))).toBe(false);
  expect(isChristmasSeason(new Date(2026, 11, 15))).toBe(true);
  expect(isChristmasSeason(new Date(2026, 11, 25))).toBe(true);
  expect(isChristmasSeason(new Date(2027, 0, 1, 23, 59))).toBe(true);
  expect(isChristmasSeason(new Date(2027, 0, 2))).toBe(false);
  expect(isChristmasSeason(new Date(2027, 6, 15))).toBe(false);
});
