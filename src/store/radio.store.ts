import { create } from "zustand";

interface RadioState {
  stations: Record<string, any[]>;
  activeStationId: string | null;
  loadingStationId: string | null;

  setStationSongs: (stationId: string, songs: any[]) => void;
  setActiveStationId: (stationId: string | null) => void;
  setLoadingStationId: (stationId: string | null) => void;
}

/**
 * Caches fetched songs per radio station so stations don't need to be refetched.
 */
export const useRadioStore = create<RadioState>((set) => ({
  stations: {},
  activeStationId: null,
  loadingStationId: null,

  setStationSongs: (stationId, songs) =>
    set((state) => ({
      stations: {
        ...state.stations,
        [stationId]: songs,
      },
    })),

  setActiveStationId: (activeStationId) => set({ activeStationId }),

  setLoadingStationId: (loadingStationId) => set({ loadingStationId }),
}));
