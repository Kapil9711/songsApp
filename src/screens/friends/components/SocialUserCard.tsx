import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { ReactNode, memo, useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface SocialUserCardProps {
  name: string;
  subtitle: string;
  image?: string | null;
  initials: string;
  actions?: ReactNode;
}

const SocialUserCard = ({
  name,
  subtitle,
  image,
  initials,
  actions,
}: SocialUserCardProps) => {
  const styles = useStyles();

  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.initials}>{initials}</Text>
        )}
      </View>

      <View style={styles.meta}>
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        <Text numberOfLines={1} style={styles.subtitle}>
          {subtitle}
        </Text>
      </View>

      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
};

export const MemoizedSocialUserCard = memo(SocialUserCard);

const useStyles = () => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        card: {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 12,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        avatar: {
          width: 46,
          height: 46,
          borderRadius: 15,
          overflow: "hidden",
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
          alignItems: "center",
          justifyContent: "center",
        },

        avatarImage: {
          width: "100%",
          height: "100%",
        },

        initials: {
          fontSize: 15,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        meta: {
          flex: 1,
          gap: 2,
          minWidth: 0,
        },

        name: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        subtitle: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.6),
        },

        actions: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },
      }),
    [Theme],
  );
};
