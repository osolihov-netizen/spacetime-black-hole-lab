import { describe, expect, it } from "vitest";
import { M_SUN, schwarzschildRadius, iscoRadius, horizonRadius, lorentzFactor, hawkingTemperature, staticTimeDilation } from "@/lib/physics";

describe("physics", () => {
  it("Schwarzschild radius of the Sun is about 2.95 km", () => {
    expect(schwarzschildRadius(M_SUN)).toBeCloseTo(2953, -1);
  });
  it("ISCO is 6 r_g without spin and 1 r_g at maximal spin", () => {
    expect(iscoRadius(0)).toBeCloseTo(6, 6);
    expect(iscoRadius(1)).toBeCloseTo(1, 3);
  });
  it("horizon is 2 r_g without spin and 1 r_g at maximal spin", () => {
    expect(horizonRadius(0)).toBe(2);
    expect(horizonRadius(1)).toBe(1);
  });
  it("Lorentz factor at 0.6c is 1.25", () => {
    expect(lorentzFactor(0.6)).toBeCloseTo(1.25, 10);
  });
  it("Hawking temperature of a solar-mass hole is about 6.17e-8 K", () => {
    expect(hawkingTemperature(M_SUN)).toBeCloseTo(6.17e-8, 9);
  });
  it("clocks stop at the horizon and run at sqrt(1/2) at 2 r_s", () => {
    const rs = schwarzschildRadius(M_SUN);
    expect(staticTimeDilation(M_SUN, rs)).toBe(0);
    expect(staticTimeDilation(M_SUN, 2 * rs)).toBeCloseTo(Math.SQRT1_2, 10);
  });
});
