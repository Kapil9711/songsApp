import { requireOptionalNativeModule } from "expo-modules-core";

interface AudioEffectsNativeModule {
  setEqualizer(enabled: boolean, bandsDb: number[]): Promise<boolean>;
  setReverb(percent: number): Promise<boolean>;
}

const nativeModule =
  requireOptionalNativeModule<AudioEffectsNativeModule>("AudioEffects");

export const AudioEffects = {
  isAvailable: Boolean(nativeModule),

  async setEqualizer(enabled: boolean, bandsDb: number[]): Promise<boolean> {
    if (!nativeModule) return false;
    try {
      return await nativeModule.setEqualizer(enabled, bandsDb);
    } catch {
      return false;
    }
  },

  async setReverb(percent: number): Promise<boolean> {
    if (!nativeModule) return false;
    try {
      return await nativeModule.setReverb(percent);
    } catch {
      return false;
    }
  },
};
