export const SMOOTH_MAX_CURVE_DB = [1.5, 1.0, -1.5, -6.0, -5.0] as const;

/**
 * Computes the effective 5-band EQ curve (60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz)
 * by combining the user's EQ bands with the Smooth de-harshing percentage (0-100%).
 * Smoothness gently warms low-mids while attenuating harsh upper-mids (3.6kHz) and highs (14kHz).
 */
export function computeEffectiveEqualizer(
  equalizerEnabled: boolean,
  equalizerBands: number[],
  smoothPercent: number,
): { enabled: boolean; bands: number[] } {
  const clampedSmooth = Math.max(0, Math.min(100, smoothPercent));
  const smoothFactor = clampedSmooth / 100;
  const isSmoothActive = smoothFactor > 0;

  if (!equalizerEnabled && !isSmoothActive) {
    return {
      enabled: false,
      bands: equalizerBands.length === 5 ? [...equalizerBands] : [0, 0, 0, 0, 0],
    };
  }

  const bands = SMOOTH_MAX_CURVE_DB.map((smoothMaxDb, index) => {
    const baseDb = equalizerEnabled ? (equalizerBands[index] ?? 0) : 0;
    const smoothOffset = smoothMaxDb * smoothFactor;
    const combined = baseDb + smoothOffset;
    return Math.max(-12, Math.min(12, Math.round(combined * 10) / 10));
  });

  return {
    enabled: true,
    bands,
  };
}
