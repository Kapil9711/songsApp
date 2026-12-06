import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type SoundQuality = "low" | "mid" | "high" | "hd";
export type SongLanguage = "hindi" | "english" | "punjabi" | "haryanvi";
export type LanguageFilterMode = "include" | "exclude";
export type EqPreset = "flat" | "bass" | "vocal" | "pop" | "rock" | "custom";

export const EQ_PRESET_BANDS: Record<Exclude<EqPreset, "custom">, number[]> = {
  flat: [0, 0, 0, 0, 0],
  bass: [6, 4, 0, 1, 2],
  vocal: [-2, 1, 5, 4, 1],
  pop: [2, 3, 1, 3, 4],
  rock: [5, 2, -1, 3, 5],
};

interface SettingsState {
  soundQuality: SoundQuality;
  downloadSongQuality: SoundQuality;
  selectedLanguages: SongLanguage[];
  languageFilterMode: LanguageFilterMode;
  likedSongIds: string[];

  equalizerEnabled: boolean;
  equalizerPreset: EqPreset;
  equalizerBands: number[];
  reverbPercent: number;
  smoothPercent: number;

  setSoundQuality: (quality: SoundQuality) => void;
  setDownloadSongQuality: (quality: SoundQuality) => void;

  toggleLanguage: (language: SongLanguage) => void;
  setLanguages: (languages: SongLanguage[]) => void;
  setLanguageFilterMode: (mode: LanguageFilterMode) => void;

  setEqualizerEnabled: (enabled: boolean) => void;
  setEqualizerPreset: (preset: EqPreset) => void;
  setEqualizerBand: (index: number, value: number) => void;
  setReverbPercent: (percent: number) => void;
  setSmoothPercent: (percent: number) => void;

  toggleLike: (songId: string) => void;
  isLiked: (songId: string) => boolean;
  clearLikes: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      soundQuality: "hd",
      downloadSongQuality: "hd",
      selectedLanguages: [],
      languageFilterMode: "include",
      likedSongIds: [],

      equalizerEnabled: false,
      equalizerPreset: "flat",
      equalizerBands: [0, 0, 0, 0, 0],
      reverbPercent: 20,
      smoothPercent: 0,

      setSoundQuality: (soundQuality) => set({ soundQuality }),

      setDownloadSongQuality: (downloadSongQuality) =>
        set({ downloadSongQuality }),

      toggleLanguage: (language) =>
        set((state) => ({
          selectedLanguages: state.selectedLanguages.includes(language)
            ? state.selectedLanguages.filter((item) => item !== language)
            : [...state.selectedLanguages, language],
        })),

      setLanguages: (selectedLanguages) => set({ selectedLanguages }),

      setLanguageFilterMode: (languageFilterMode) =>
        set({ languageFilterMode }),

      setEqualizerEnabled: (equalizerEnabled) => set({ equalizerEnabled }),

      setEqualizerPreset: (equalizerPreset) =>
        set((state) => ({
          equalizerPreset,
          equalizerEnabled: true,
          equalizerBands:
            equalizerPreset === "custom"
              ? state.equalizerBands
              : [...EQ_PRESET_BANDS[equalizerPreset]],
        })),

      setEqualizerBand: (index, value) =>
        set((state) => {
          const next = [...state.equalizerBands];
          next[index] = Math.max(-12, Math.min(12, Math.round(value)));
          return {
            equalizerEnabled: true,
            equalizerPreset: "custom",
            equalizerBands: next,
          };
        }),

      setReverbPercent: (percent) =>
        set({
          reverbPercent: Math.max(0, Math.min(100, Math.round(percent))),
        }),

      setSmoothPercent: (percent) =>
        set({
          smoothPercent: Math.max(0, Math.min(100, Math.round(percent))),
        }),

      toggleLike: (songId) =>
        set((state) => ({
          likedSongIds: state.likedSongIds.includes(songId)
            ? state.likedSongIds.filter((id) => id !== songId)
            : [...state.likedSongIds, songId],
        })),

      isLiked: (songId) => get().likedSongIds.includes(songId),

      clearLikes: () => set({ likedSongIds: [] }),
    }),
    {
      name: "riffly-settings",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        soundQuality: state.soundQuality,
        downloadSongQuality: state.downloadSongQuality,
        selectedLanguages: state.selectedLanguages,
        languageFilterMode: state.languageFilterMode,
        likedSongIds: state.likedSongIds,
        equalizerEnabled: state.equalizerEnabled,
        equalizerPreset: state.equalizerPreset,
        equalizerBands: state.equalizerBands,
        reverbPercent: state.reverbPercent,
        smoothPercent: state.smoothPercent,
      }),
    },
  ),
);
