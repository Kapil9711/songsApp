import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeEffectiveEqualizer } from "../audioEffects.utils.ts";

describe("computeEffectiveEqualizer", () => {
  it("returns disabled when both EQ and smoothPercent are off", () => {
    const res = computeEffectiveEqualizer(false, [2, 1, 0, 1, 2], 0);
    assert.equal(res.enabled, false);
    assert.deepEqual(res.bands, [2, 1, 0, 1, 2]);
  });

  it("applies de-harshing curve when EQ is off and smoothPercent > 0", () => {
    const res = computeEffectiveEqualizer(false, [6, 4, 0, 1, 2], 100);
    assert.equal(res.enabled, true);
    assert.deepEqual(res.bands, [1.5, 1, -1.5, -6, -5]);
  });

  it("scales smoothPercent proportionally at 50%", () => {
    const res = computeEffectiveEqualizer(false, [0, 0, 0, 0, 0], 50);
    assert.equal(res.enabled, true);
    assert.deepEqual(res.bands, [0.8, 0.5, -0.7, -3, -2.5]);
  });

  it("combines active EQ bands with smooth curve and clamps to [-12, 12]", () => {
    const res = computeEffectiveEqualizer(true, [12, 0, 0, -10, 5], 100);
    assert.equal(res.enabled, true);
    assert.deepEqual(res.bands, [12, 1, -1.5, -12, 0]);
  });

  it("clamps out-of-range smoothPercent values", () => {
    const under = computeEffectiveEqualizer(false, [0, 0, 0, 0, 0], -20);
    assert.equal(under.enabled, false);

    const over = computeEffectiveEqualizer(false, [0, 0, 0, 0, 0], 150);
    assert.equal(over.enabled, true);
    assert.deepEqual(over.bands, [1.5, 1, -1.5, -6, -5]);
  });
});
