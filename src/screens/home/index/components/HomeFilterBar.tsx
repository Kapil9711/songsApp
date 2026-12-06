import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { memo, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { HOME_LARGE_BREAKPOINT } from "./HomeHeroSection";

export type PlaylistSectionVariant = "featured" | "grid" | "poster" | "vinyl";

export interface HomeCategoryOption {
  id: string;
  label: string;
  query?: string;
  title?: string;
  subTitle?: string;
  variant?: PlaylistSectionVariant;
}

export const HOME_CATEGORIES: HomeCategoryOption[] = [
  { id: "all", label: "All" },
  {
    id: "artist-favorites",
    label: "Artist Picks",
    query: "favourites",
    title: "Artist Favorites",
    subTitle: "Playlists curated by singers & music directors",
    variant: "featured",
  },
  {
    id: "chart",
    label: "Chartbusters",
    query: "chart",
    title: "Chartbusters",
    subTitle: "Chartbusters of the year",
    variant: "featured",
  },
  {
    id: "romance",
    label: "Romance",
    query: "romance",
    title: "Romance",
    subTitle: "Romantic Songs",
    variant: "grid",
  },
  {
    id: "party",
    label: "Party",
    query: "party",
    title: "Party",
    subTitle: "Party Songs",
    variant: "poster",
  },
  {
    id: "chill",
    label: "Chill",
    query: "chill",
    title: "Chill",
    subTitle: "Chill Songs",
    variant: "grid",
  },
  {
    id: "sad",
    label: "Sad",
    query: "sad",
    title: "Sad",
    subTitle: "Sad Songs",
    variant: "poster",
  },
  {
    id: "1960s",
    label: "60s",
    query: "1960s",
    title: "1960s",
    subTitle: "Golden Oldies",
    variant: "vinyl",
  },
  {
    id: "1970s",
    label: "70s",
    query: "1970s",
    title: "1970s",
    subTitle: "Classic Oldies",
    variant: "vinyl",
  },
  {
    id: "1980s",
    label: "80s",
    query: "1980s",
    title: "1980s",
    subTitle: "Retro Favorites",
    variant: "vinyl",
  },
  {
    id: "1990s",
    label: "90s",
    query: "1990s",
    title: "1990s",
    subTitle: "90s Nostalgia",
    variant: "vinyl",
  },
  {
    id: "2000s",
    label: "2000s",
    query: "2000s",
    title: "2000s",
    subTitle: "2000s Hits",
    variant: "vinyl",
  },
];

interface HomeFilterBarProps {
  selectedId: string;
  onSelect: (id: string) => void;
}

const HomeFilterBar = ({ selectedId, onSelect }: HomeFilterBarProps) => {
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen);

  return (
    <View style={styles.wrap}>
      {HOME_CATEGORIES.map((category) => {
        const isActive = category.id === selectedId;
        return (
          <Pressable
            key={category.id}
            onPress={() => onSelect(category.id)}
            style={({ pressed }) => [
              styles.pill,
              isActive && styles.pillActive,
              pressed && styles.pressed,
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
              {category.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

export const MemoizedHomeFilterBar = memo(HomeFilterBar);

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        pill: {
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        pillActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        pillText: {
          fontSize: 12,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.8),
        },

        pillTextActive: {
          color: Theme.colors.background,
          fontWeight: "700",
        },

        pressed: {
          opacity: 0.82,
        },
      }),
    [Theme, isLargeScreen],
  );
};
