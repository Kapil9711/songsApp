import { Container } from "@/components/container";
import KeyboardViewWithScroll from "@/components/keyboardView/keyboardViewWithScroll";
import { Logo } from "@/components/logo";
import { useTheme } from "@/themes/theme.context";

import { LinearGradient } from "expo-linear-gradient";
import { Disc3, Headphones, Radio } from "lucide-react-native";
import { ReactNode } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { ResponsiveAPI, useResponsiveStyles } from "react-native-fluid-styles";

export const LARGE_SCREEN_BREAKPOINT = 768;

/**
 * Converts a 3- or 6-digit hex color string into an rgba() string with the given opacity.
 */
export const withOpacity = (color: string, opacity: number) => {
  if (color.startsWith("#")) {
    let hex = color.slice(1);

    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("");
    }

    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);

      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }

  return color;
};

const HIGHLIGHTS = [
  {
    icon: Headphones,
    title: "Seamless playback",
    description: "Crisp audio with instant queue and offline controls.",
  },
  {
    icon: Disc3,
    title: "Your library, curated",
    description: "Favorites, playlists, and recently played in one place.",
  },
  {
    icon: Radio,
    title: "Synced everywhere",
    description: "Pick up right where you left off across any screen.",
  },
];

interface AuthShellProps {
  title: string;
  subtitle: string;
  showcaseTitle?: string;
  showcaseSubtitle?: string;
  children: ReactNode;
}

/**
 * Shared responsive authentication layout for mobile and large-screen viewports.
 */
export const AuthShell = ({
  title,
  subtitle,
  showcaseTitle = "Your sound, everywhere",
  showcaseSubtitle = "Stream, discover, and organize the tracks you love with a player built for every screen.",
  children,
}: AuthShellProps) => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= LARGE_SCREEN_BREAKPOINT;
  const styles = useAuthShellStyles(isLargeScreen);

  return (
    <View style={styles.screen}>
      {/* Theme-based ambient glow */}
      <LinearGradient
        colors={[
          withOpacity(Theme.colors.primary, 0.22),
          withOpacity(Theme.colors.primary, 0.06),
          "transparent",
        ]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.75 }}
        style={styles.topGlow}
        pointerEvents="none"
      />

      <LinearGradient
        colors={[
          "transparent",
          withOpacity(Theme.colors.primary, 0.05),
          withOpacity(Theme.colors.primary, 0.14),
        ]}
        start={{ x: 0.8, y: 0.2 }}
        end={{ x: 0, y: 1 }}
        style={styles.bottomGlow}
        pointerEvents="none"
      />

      <KeyboardViewWithScroll>
        <Container
          style={isLargeScreen ? styles.largeContainer : styles.mobileContainer}
        >
          <View style={styles.layout}>
            {isLargeScreen ? (
              <LinearGradient
                colors={[
                  withOpacity(Theme.colors.primary, 0.16),
                  withOpacity(Theme.colors.primary, 0.04),
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.showcasePanel}
              >
                <View style={styles.brandRow}>
                  <View style={styles.logoBadge}>
                    <Logo />
                  </View>
                  <View style={styles.brandPill}>
                    <Text style={styles.brandPillText}>RIFFLY</Text>
                  </View>
                </View>

                <View style={styles.showcaseCopy}>
                  <Text style={styles.showcaseTitle}>
                    {showcaseTitle}
                    <Text style={styles.dot}>.</Text>
                  </Text>
                  <Text style={styles.showcaseSubtitle}>
                    {showcaseSubtitle}
                  </Text>
                </View>

                <View style={styles.highlightsList}>
                  {HIGHLIGHTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <View key={item.title} style={styles.highlightRow}>
                        <View style={styles.highlightIconWrap}>
                          <Icon size={18} color={Theme.colors.primary} />
                        </View>
                        <View style={styles.highlightTextWrap}>
                          <Text style={styles.highlightTitle}>
                            {item.title}
                          </Text>
                          <Text style={styles.highlightDescription}>
                            {item.description}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </LinearGradient>
            ) : null}

            <View style={styles.formCard}>
              {!isLargeScreen ? (
                <View style={styles.mobileBrandRow}>
                  <View style={styles.logoBadge}>
                    <Logo />
                  </View>
                </View>
              ) : null}

              <View style={styles.header}>
                <Text style={styles.title}>
                  {title}
                  <Text style={styles.dot}>.</Text>
                </Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>

              {children}
            </View>
          </View>
        </Container>
      </KeyboardViewWithScroll>
    </View>
  );
};

/**
 * Shared styles for auth form fields, buttons, dividers, and footer links.
 */
export const useAuthFormStyles = () => {
  const { Theme } = useTheme();

  return useResponsiveStyles((_r: ResponsiveAPI) => ({
    form: {
      gap: 18,
    },

    field: {
      gap: 8,
    },

    label: {
      fontSize: 13,
      fontWeight: "600",
      color: withOpacity(Theme.colors.text, 0.9),
    },

    inputContainer: {
      marginBottom: 0,
    },

    inputBox: {
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: withOpacity(Theme.colors.text, 0.05),
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.text, 0.12),
      paddingHorizontal: 16,
      paddingTop: 0,
      paddingBottom: 0,
      alignItems: "center",
    },

    inputText: {
      flex: 1,
      fontSize: 15,
      color: Theme.colors.text,
      paddingVertical: 14,
    },

    eyeButton: {
      paddingLeft: 10,
      paddingVertical: 6,
      justifyContent: "center",
      alignItems: "center",
    },

    submitButton: {
      minHeight: 54,
      borderRadius: 16,
      backgroundColor: Theme.colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 6,
      shadowColor: Theme.colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 4,
    },

    submitButtonDisabled: {
      backgroundColor: Theme.colors.secondary,
      shadowOpacity: 0,
      elevation: 0,
    },

    buttonPressed: {
      opacity: 0.88,
      transform: [{ scale: 0.99 }],
    },

    submitButtonContent: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    submitButtonText: {
      fontSize: 15,
      fontWeight: "700",
      color: Theme.colors.background,
    },

    dividerContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginVertical: 24,
    },

    divider: {
      flex: 1,
      height: 1,
      backgroundColor: withOpacity(Theme.colors.text, 0.12),
    },

    orText: {
      fontSize: 13,
      color: withOpacity(Theme.colors.text, 0.55),
      marginHorizontal: 14,
    },

    footerContainer: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },

    footerText: {
      fontSize: 14,
      color: withOpacity(Theme.colors.text, 0.78),
    },

    footerLink: {
      fontSize: 14,
      fontWeight: "700",
      color: Theme.colors.primary,
    },
  }));
};

const useAuthShellStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useResponsiveStyles((_r: ResponsiveAPI) => ({
    screen: {
      flex: 1,
      backgroundColor: Theme.colors.background,
    },

    topGlow: {
      position: "absolute",
      top: 0,
      right: 0,
      width: "100%",
      height: "55%",
    },

    bottomGlow: {
      position: "absolute",
      bottom: 0,
      left: 0,
      width: "85%",
      height: "45%",
    },

    mobileContainer: {
      maxWidth: 520,
      paddingHorizontal: 20,
      paddingVertical: 24,
      justifyContent: "center",
    },

    largeContainer: {
      maxWidth: 1080,
      paddingHorizontal: 36,
      paddingVertical: 40,
      justifyContent: "center",
    },

    layout: {
      flex: 1,
      flexDirection: isLargeScreen ? "row" : "column",
      alignItems: "center",
      justifyContent: "center",
      gap: isLargeScreen ? 36 : 0,
    },

    showcasePanel: {
      flex: 1.05,
      alignSelf: "stretch",
      justifyContent: "space-between",
      padding: 36,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.primary, 0.22),
      gap: 28,
    },

    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },

    mobileBrandRow: {
      marginBottom: 20,
    },

    logoBadge: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: withOpacity(Theme.colors.primary, 0.14),
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.primary, 0.25),
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },

    brandPill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: withOpacity(Theme.colors.primary, 0.14),
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.primary, 0.28),
    },

    brandPillText: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 1.4,
      color: Theme.colors.primary,
    },

    showcaseCopy: {
      gap: 12,
    },

    showcaseTitle: {
      fontSize: 38,
      lineHeight: 44,
      fontWeight: "800",
      color: Theme.colors.text,
      letterSpacing: -0.5,
    },

    showcaseSubtitle: {
      fontSize: 16,
      lineHeight: 24,
      color: withOpacity(Theme.colors.text, 0.72),
    },

    highlightsList: {
      gap: 16,
    },

    highlightRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 14,
      borderRadius: 18,
      backgroundColor: withOpacity(Theme.colors.background, 0.55),
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.text, 0.08),
    },

    highlightIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: withOpacity(Theme.colors.primary, 0.14),
      alignItems: "center",
      justifyContent: "center",
    },

    highlightTextWrap: {
      flex: 1,
      gap: 2,
    },

    highlightTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: Theme.colors.text,
    },

    highlightDescription: {
      fontSize: 13,
      lineHeight: 18,
      color: withOpacity(Theme.colors.text, 0.68),
    },

    formCard: {
      width: "100%",
      maxWidth: isLargeScreen ? 460 : 480,
      padding: isLargeScreen ? 32 : 24,
      borderRadius: isLargeScreen ? 28 : 24,
      backgroundColor: withOpacity(Theme.colors.text, 0.04),
      borderWidth: 1,
      borderColor: withOpacity(Theme.colors.text, 0.1),
    },

    header: {
      marginBottom: 26,
    },

    title: {
      fontSize: isLargeScreen ? 32 : 30,
      fontWeight: "800",
      color: Theme.colors.text,
      letterSpacing: -0.4,
      marginBottom: 8,
    },

    dot: {
      color: Theme.colors.primary,
    },

    subtitle: {
      fontSize: 15,
      lineHeight: 22,
      color: withOpacity(Theme.colors.text, 0.7),
    },
  }));
};
