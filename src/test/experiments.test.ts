import { describe, expect, it } from "vitest";
import { C, M_SUN, YEAR } from "@/lib/physics";
import {
  casimirForce,
  casimirPressure,
  circularOrbitSpeed,
  firstInterferenceMinimum,
  fringeSpacing,
  interferenceIntensity,
  newtonianForce,
  orbitalPeriod,
  relativityState,
  solveKepler,
  schwarzschildLightDeflection,
  schwarzschildPerihelionAdvance,
  circularBinaryInspiralTime,
  circularBinarySeparationAtProgress,
  circularBinaryWaveFrequency,
  tidalAccelerationAcrossStar,
  tidalDisruptionRadius,
  tidalToSelfGravityRatio,
  mainSequenceRadiusSolar,
  radialCollisionSpeed,
  radialCollisionKineticEnergy,
} from "@/lib/experiments";

describe("гравитационный опыт", () => {
  it("даёт силу 6,6743e21 Н для масс 1e20 и 1e30 кг на расстоянии 1e9 м", () => {
    expect(newtonianForce(1e20, 1e30, 1e9)).toBeCloseTo(6.6743e21, 6);
  });
  it("даёт земной круговой период около одного года", () => {
    expect(orbitalPeriod(1.495978707e11, 5.9722e24, M_SUN) / YEAR).toBeCloseTo(1, 2);
  });
  it("даёт круговую скорость Земли около 29,8 км/с", () => {
    expect(circularOrbitSpeed(5.9722e24, M_SUN, 1.495978707e11)).toBeCloseTo(29785, -2);
  });
  it("решает уравнение Кеплера при большом эксцентриситете", () => {
    const E = solveKepler(1.2, 0.8);
    expect(E - 0.8 * Math.sin(E)).toBeCloseTo(1.2, 10);
  });
  it("отклоняет нулевое расстояние", () => {
    expect(() => newtonianForce(1, 1, 0)).toThrow(RangeError);
  });
});

describe("эффект Казимира", () => {
  it("даёт давление -1,301e-3 Па на расстоянии 1 мкм", () => {
    expect(casimirPressure(1e-6)).toBeCloseTo(-1.301e-3, 5);
  });
  it("сила притяжения растёт по модулю как 1/a^4", () => {
    expect(Math.abs(casimirForce(1e-7, 1e-4) / casimirForce(1e-6, 1e-4))).toBeCloseTo(1e4, 8);
    expect(casimirForce(1e-7, 1e-4)).toBeLessThan(0);
  });
});

describe("специальная теория относительности", () => {
  it("при 0,6c даёт γ=1,25, 1,25 с координатного времени и длину 8 м из 10 м", () => {
    const result = relativityState(0.6, 10, 1000);
    expect(result.gamma).toBeCloseTo(1.25, 10);
    expect(result.coordinateTime).toBeCloseTo(1.25, 10);
    expect(result.movingLength).toBeCloseTo(8, 10);
  });
  it("кинетическая энергия равна (γ-1)mc²", () => {
    const result = relativityState(0.6, 10, 2);
    expect(result.kineticEnergy).toBeCloseTo(0.5 * C ** 2, 8);
  });
  it("запрещает скорость света и сверхсветовую скорость", () => {
    expect(() => relativityState(1, 10, 1)).toThrow(RangeError);
    expect(() => relativityState(1.01, 10, 1)).toThrow(RangeError);
  });
});

describe("двухщелевой опыт", () => {
  it("даёт ширину полосы 11 мм для λ=550 нм, L=1 м и d=50 мкм", () => {
    expect(fringeSpacing(550e-9, 50e-6, 1)).toBeCloseTo(0.011, 10);
  });
  it("интенсивность максимальна в центре и равна нулю на первой темной полосе", () => {
    expect(interferenceIntensity(0, 550e-9, 50e-6, 0, 1)).toBeCloseTo(1, 10);
    expect(interferenceIntensity(0.0055, 550e-9, 50e-6, 0, 1)).toBeCloseTo(0, 4);
  });
  it("первый минимум соответствует малому углу λ/d", () => {
    expect(firstInterferenceMinimum(550e-9, 50e-6)).toBeCloseTo(0.011, 3);
  });
});


describe("общая теория относительности", () => {
  it("даёт отклонение света 2rs/b в слабом поле", () => {
    const rs = (2 * 6.6743e-11 * M_SUN) / C ** 2;
    expect(schwarzschildLightDeflection(M_SUN, 8 * rs)).toBeCloseTo(0.25, 10);
  });
  it("отклоняет нулевой параметр удара", () => {
    expect(() => schwarzschildLightDeflection(M_SUN, 0)).toThrow(RangeError);
  });
});


describe("релятивистская прецессия орбиты", () => {
  it("даёт для Меркурия около 43 угловых секунд за столетие", () => {
    const au = 1.495978707e11;
    const a = 0.3871 * au;
    const eccentricity = 0.2056;
    const advance = schwarzschildPerihelionAdvance(M_SUN, a, eccentricity);
    const period = 2 * Math.PI * Math.sqrt(a ** 3 / (6.6743e-11 * M_SUN));
    const perCenturyArcsec = advance * 206264.806247 * (100 * 365.25 * 86400 / period);
    expect(perCenturyArcsec).toBeCloseTo(42.98, 1);
  });
  it("отклоняет эксцентриситет вне диапазона [0, 1)", () => {
    expect(() => schwarzschildPerihelionAdvance(M_SUN, 1e10, 1)).toThrow(RangeError);
    expect(() => schwarzschildPerihelionAdvance(M_SUN, 1e10, -0.1)).toThrow(RangeError);
  });
});


describe("двойная нейтронная звезда", () => {
  it("время вдохновения растёт как четвёртая степень расстояния", () => {
    const one = circularBinaryInspiralTime(1.4 * M_SUN, 1.4 * M_SUN, 1e5);
    const two = circularBinaryInspiralTime(1.4 * M_SUN, 1.4 * M_SUN, 2e5);
    expect(two / one).toBeCloseTo(16, 10);
  });
  it("частота гравитационных волн вдвое выше орбитальной и растёт при сближении", () => {
    const f1 = circularBinaryWaveFrequency(1.4 * M_SUN, 1.4 * M_SUN, 1e5);
    const f2 = circularBinaryWaveFrequency(1.4 * M_SUN, 1.4 * M_SUN, 5e4);
    expect(f2 / f1).toBeCloseTo(Math.sqrt(8), 10);
  });
  it("сближение по времени вдохновения достигает контакта", () => {
    expect(circularBinarySeparationAtProgress(500e3, 24e3, 0)).toBeCloseTo(500e3, 6);
    expect(circularBinarySeparationAtProgress(500e3, 24e3, 1)).toBeCloseTo(24e3, 6);
    expect(() => circularBinarySeparationAtProgress(24e3, 24e3, 0.5)).toThrow(RangeError);
  });
});


describe("приливное разрушение звезды", () => {
  it("радиус приливного разрушения масштабируется как кубический корень массы", () => {
    const rt = tidalDisruptionRadius(1e6 * M_SUN, M_SUN, 6.957e8);
    expect(tidalDisruptionRadius(8e6 * M_SUN, M_SUN, 6.957e8) / rt).toBeCloseTo(2, 10);
  });
  it("приливное ускорение растёт как обратный куб расстояния", () => {
    const a = tidalAccelerationAcrossStar(1e6 * M_SUN, 6.957e8, 1e11);
    const b = tidalAccelerationAcrossStar(1e6 * M_SUN, 6.957e8, 5e10);
    expect(b / a).toBeCloseTo(8, 10);
  });
  it("отношение приливного ускорения к самогравитации равно двум на оценочном радиусе", () => {
    const rt = tidalDisruptionRadius(1e6 * M_SUN, M_SUN, 6.957e8);
    expect(tidalToSelfGravityRatio(1e6 * M_SUN, M_SUN, 6.957e8, rt)).toBeCloseTo(2, 10);
  });
});

describe("столкновение обычных звёзд", () => {
  it("оценивает радиус звезды солнечной массы как один солнечный радиус", () => {
    expect(mainSequenceRadiusSolar(1)).toBeCloseTo(1, 12);
    expect(mainSequenceRadiusSolar(4)).toBeCloseTo(4 ** 0.8, 12);
  });
  it("скорость радиального падения растёт при уменьшении расстояния", () => {
    const m1 = M_SUN;
    const m2 = 0.8 * M_SUN;
    const v1 = radialCollisionSpeed(m1, m2, 20 * 6.957e8, 10 * 6.957e8);
    const v2 = radialCollisionSpeed(m1, m2, 20 * 6.957e8, 5 * 6.957e8);
    expect(v2).toBeGreaterThan(v1);
  });
  it("кинетическая энергия использует приведённую массу", () => {
    const energy = radialCollisionKineticEnergy(M_SUN, M_SUN, 1000);
    expect(energy).toBeCloseTo(0.25 * M_SUN * 1e6, -10);
  });
  it("не допускает расстояние больше начального", () => {
    expect(() => radialCollisionSpeed(M_SUN, M_SUN, 1e9, 2e9)).toThrow(RangeError);
  });
});
