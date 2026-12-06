import { describe, expect, it } from "vitest";
import { boundFractionAt, simulateSpaghettification } from "@/lib/spaghettification-sim";

describe("спагеттификация: модель частиц", () => {
  it("разрывает звезду при глубоком сближении (β > 1)", () => {
    const run = simulateSpaghettification({ massRatio: 200, beta: 1.4, horizonFraction: 0.1 });
    expect(boundFractionAt(run, 0)).toBeCloseTo(1, 2);
    expect(boundFractionAt(run, 1)).toBeLessThan(0.7);
    expect(run.positions.every(Number.isFinite)).toBe(true);
  });

  it("оставляет звезду почти целой при далёком пролёте (β < 1)", () => {
    const run = simulateSpaghettification({ massRatio: 200, beta: 0.4, horizonFraction: 0.1 });
    expect(boundFractionAt(run, 1)).toBeGreaterThan(0.9);
  });

  it("поглощает звезду целиком, если горизонт шире радиуса разрушения", () => {
    const run = simulateSpaghettification({ massRatio: 500, beta: 1, horizonFraction: 1.2 });
    expect(boundFractionAt(run, 1)).toBe(0);
  });

  it("даёт один и тот же результат при одинаковых параметрах", () => {
    const a = simulateSpaghettification({ massRatio: 120, beta: 1.2, horizonFraction: 0.1, particleCount: 300, frames: 60 });
    const b = simulateSpaghettification({ massRatio: 120, beta: 1.2, horizonFraction: 0.1, particleCount: 300, frames: 60 });
    expect(Array.from(a.positions.slice(0, 50))).toEqual(Array.from(b.positions.slice(0, 50)));
  });
});
