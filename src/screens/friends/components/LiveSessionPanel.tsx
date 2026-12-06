import { withOpacity } from "@/screens/auth";
import { groupService } from "@/screens/connections/group.service";
import { useGroupStore } from "@/screens/connections/group.store";
import type {
  GroupInvitation,
  GroupMember,
} from "@/screens/connections/group.types";
import { useAuthStore } from "@/store/auth.store";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Check,
  Crown,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react-native";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

export type BasicFriend = {
  id?: string;
  _id?: string;
  name?: string;
  image?: string | null;
};

type ActionName =
  | "create"
  | "invite"
  | "accept"
  | "reject"
  | "permission"
  | "leave"
  | "discard";

interface LiveSessionPanelProps {
  friendsById: Map<string, BasicFriend>;
  isLargeScreen: boolean;
}

const LiveSessionPanel = ({
  friendsById,
  isLargeScreen,
}: LiveSessionPanelProps) => {
  const { Theme } = useTheme();
  const styles = useStyles(isLargeScreen);

  const user = useAuthStore((state) => state.user);
  const group = useGroupStore((state) => state.group);
  const invitations = useGroupStore((state) => state.invitations);
  const friendIds = useGroupStore((state) => state.friendIds);
  const setError = useGroupStore((state) => state.setError);

  const [manualId, setManualId] = useState("");
  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentUserId = user?.id;
  const dangerColor = Theme.colors.danger.startsWith("#")
    ? Theme.colors.danger
    : "#EF4444";
  const isOwner = Boolean(
    group && currentUserId && group.ownerId === currentUserId,
  );
  const currentMember = group?.members.find(
    (member) => member.userId === currentUserId,
  );
  const canInvite = Boolean(currentMember?.canInvite);

  const runAction = useCallback(
    async <T,>(
      action: ActionName,
      callback: () => Promise<T>,
    ): Promise<T | undefined> => {
      if (busyAction) return undefined;
      setBusyAction(action);
      setError(null);
      try {
        return await callback();
      } catch (actionError: unknown) {
        const message =
          actionError instanceof Error
            ? actionError.message
            : "Something went wrong. Please try again.";
        setError(message);
        Alert.alert("Live Session", message);
        return undefined;
      } finally {
        setBusyAction(null);
      }
    },
    [busyAction, setError],
  );

  const refreshGroupData = useCallback(async () => {
    if (!currentUserId) return;
    setRefreshing(true);
    try {
      const results = await Promise.allSettled([
        groupService.getGroup(),
        groupService.getPendingInvitations(),
      ]);

      const latestGroup =
        results[0].status === "fulfilled" ? results[0].value : null;
      const member = latestGroup?.members.find(
        (item: GroupMember) => item.userId === currentUserId,
      );

      if (latestGroup && member?.canInvite) {
        await groupService.getEligibleFriends().catch(() => undefined);
      }
    } finally {
      setRefreshing(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    void refreshGroupData();
  }, [refreshGroupData]);

  const memberIds = useMemo(
    () => new Set((group?.members ?? []).map((m) => m.userId)),
    [group],
  );

  const eligibleFriends = useMemo(() => {
    const sourceIds =
      friendIds.length > 0 ? friendIds : Array.from(friendsById.keys());
    return sourceIds
      .filter((id) => id && id !== currentUserId && !memberIds.has(id))
      .map((id) => ({
        id,
        friend: friendsById.get(id),
      }));
  }, [friendIds, friendsById, currentUserId, memberIds]);

  const handleInvite = async (targetUserId: string) => {
    if (!group) {
      Alert.alert("Live Session", "Start or join a session first.");
      return;
    }
    const normalized = targetUserId.trim();
    if (!normalized) {
      Alert.alert("Live Session", "Enter a friend's user ID.");
      return;
    }
    if (normalized === currentUserId) {
      Alert.alert("Live Session", "You cannot invite yourself.");
      return;
    }

    const result = await runAction("invite", () =>
      groupService.inviteFriend(group.id, normalized),
    );
    if (result !== undefined) {
      setManualId("");
      Alert.alert("Invitation", "Invitation sent.");
    }
  };

  const handleLeave = () => {
    if (!group) return;
    Alert.alert(
      isOwner ? "End live session?" : "Leave live session?",
      isOwner
        ? "You are the host. Leaving will end the session for everyone."
        : "Are you sure you want to leave this listening session?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isOwner ? "Leave & End" : "Leave",
          style: "destructive",
          onPress: () => {
            void runAction("leave", () => groupService.leaveGroup(group.id));
          },
        },
      ],
    );
  };

  const handleDiscard = () => {
    if (!group || !isOwner) return;
    Alert.alert(
      "End session for all?",
      "This will close the live session for every member.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "End Session",
          style: "destructive",
          onPress: () => {
            void runAction("discard", () => groupService.discardGroup(group.id));
          },
        },
      ],
    );
  };

  const resolveMemberName = (userId: string) => {
    if (userId === currentUserId) return user?.name || "You";
    return friendsById.get(userId)?.name?.trim() || `Listener ${userId.slice(-4)}`;
  };

  return (
    <View style={styles.root}>
      {/* Live Session Hero Card */}
      <LinearGradient
        colors={[
          withOpacity(Theme.colors.primary, group ? 0.2 : 0.14),
          withOpacity(Theme.colors.primary, 0.04),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.sessionCard}
      >
        <View style={styles.sessionHeader}>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                group ? styles.statusDotLive : styles.statusDotIdle,
              ]}
            />
            <Radio size={12} color={Theme.colors.primary} />
            <Text style={styles.statusText}>
              {group ? "LIVE SESSION ACTIVE" : "LISTEN TOGETHER"}
            </Text>
          </View>

          <Pressable
            onPress={() => void refreshGroupData()}
            disabled={refreshing}
            hitSlop={8}
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && styles.pressed,
            ]}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Theme.colors.primary} />
            ) : (
              <RefreshCw size={15} color={Theme.colors.text} />
            )}
          </Pressable>
        </View>

        {!group ? (
          <View style={styles.emptySession}>
            <Text style={styles.sessionTitle}>Sync music with friends</Text>
            <Text style={styles.sessionSub}>
              Create a live room and invite friends to listen in real time.
            </Text>

            <Pressable
              disabled={Boolean(busyAction)}
              onPress={() =>
                void runAction("create", () => groupService.createGroup())
              }
              style={({ pressed }) => [
                styles.createButton,
                busyAction === "create" && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {busyAction === "create" ? (
                <ActivityIndicator
                  size="small"
                  color={Theme.colors.background}
                />
              ) : (
                <>
                  <Plus size={16} color={Theme.colors.background} />
                  <Text style={styles.createButtonText}>
                    Start Live Session
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.activeSession}>
            <View style={styles.roomStatsRow}>
              <View style={styles.roomStat}>
                <Users size={15} color={Theme.colors.primary} />
                <Text style={styles.roomStatText}>
                  {group.members.length}{" "}
                  {group.members.length === 1 ? "listener" : "listeners"}
                </Text>
              </View>

              {isOwner ? (
                <View style={styles.ownerBadge}>
                  <Crown size={12} color={Theme.colors.primary} />
                  <Text style={styles.ownerBadgeText}>HOST</Text>
                </View>
              ) : null}
            </View>

            {/* Members */}
            <View style={styles.membersList}>
              {group.members.map((member) => {
                const isSelf = member.userId === currentUserId;
                const isMemberOwner = member.userId === group.ownerId;
                const displayName = resolveMemberName(member.userId);

                return (
                  <View key={member.userId} style={styles.memberRow}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberInitial}>
                        {displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.memberInfo}>
                      <Text numberOfLines={1} style={styles.memberName}>
                        {displayName} {isSelf ? "(You)" : ""}
                      </Text>
                      <Text style={styles.memberRole}>
                        {isMemberOwner
                          ? "Host"
                          : member.canInvite
                            ? "Can invite"
                            : "Listener"}
                      </Text>
                    </View>

                    {isOwner && !isSelf ? (
                      <View style={styles.permToggle}>
                        <Shield
                          size={13}
                          color={withOpacity(Theme.colors.text, 0.6)}
                        />
                        <Switch
                          value={member.canInvite}
                          disabled={Boolean(busyAction)}
                          onValueChange={(next) =>
                            void runAction("permission", () =>
                              groupService.setInvitePermission(
                                group.id,
                                member.userId,
                                next,
                              ),
                            )
                          }
                          trackColor={{
                            false: withOpacity(Theme.colors.text, 0.18),
                            true: withOpacity(Theme.colors.primary, 0.5),
                          }}
                          thumbColor={
                            member.canInvite
                              ? Theme.colors.primary
                              : Theme.colors.text
                          }
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {/* Invite Controls */}
            {canInvite ? (
              <View style={styles.inviteBlock}>
                <Text style={styles.blockLabel}>INVITE FRIENDS</Text>

                {eligibleFriends.length > 0 ? (
                  <View style={styles.eligibleList}>
                    {eligibleFriends.slice(0, 4).map(({ id, friend }) => (
                      <View key={id} style={styles.eligibleChip}>
                        <Text numberOfLines={1} style={styles.eligibleName}>
                          {friend?.name || id.slice(-6)}
                        </Text>
                        <Pressable
                          disabled={Boolean(busyAction)}
                          onPress={() => void handleInvite(id)}
                          style={({ pressed }) => [
                            styles.miniInviteBtn,
                            pressed && styles.pressed,
                          ]}
                        >
                          <UserPlus size={12} color={Theme.colors.background} />
                          <Text style={styles.miniInviteText}>Invite</Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.manualInviteRow}>
                  <TextInput
                    value={manualId}
                    onChangeText={setManualId}
                    placeholder="Invite by user ID..."
                    placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.manualInput}
                  />
                  <Pressable
                    disabled={Boolean(busyAction) || !manualId.trim()}
                    onPress={() => void handleInvite(manualId)}
                    style={({ pressed }) => [
                      styles.sendIdBtn,
                      (!manualId.trim() || Boolean(busyAction)) &&
                        styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.sendIdText}>Send</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Leave / End Session */}
            <View style={styles.sessionFooter}>
              <Pressable
                disabled={Boolean(busyAction)}
                onPress={handleLeave}
                style={({ pressed }) => [
                  styles.leaveButton,
                  pressed && styles.pressed,
                ]}
              >
                <LogOut size={14} color={Theme.colors.text} />
                <Text style={styles.leaveText}>Leave</Text>
              </Pressable>

              {isOwner ? (
                <Pressable
                  disabled={Boolean(busyAction)}
                  onPress={handleDiscard}
                  style={({ pressed }) => [
                    styles.endButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Trash2 size={14} color={dangerColor} />
                  <Text style={styles.endText}>End Session</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
        {/* Live Users / Listeners Summary */}
        {!group && friendsById.size > 0 ? (
          <View style={styles.liveUsersPreview}>
            <View style={styles.liveUsersHeader}>
              <Text style={styles.blockLabel}>CONNECTED FRIENDS</Text>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{friendsById.size}</Text>
              </View>
            </View>

            <View style={styles.avatarRow}>
              {Array.from(friendsById.entries())
                .slice(0, 6)
                .map(([id, friend]) => {
                  const label = friend?.name?.trim() || "R";
                  return (
                    <View key={id} style={styles.previewChip}>
                      <View style={styles.previewAvatar}>
                        <Text style={styles.previewInitial}>
                          {label.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <Text numberOfLines={1} style={styles.previewName}>
                        {label}
                      </Text>
                    </View>
                  );
                })}
            </View>
          </View>
        ) : null}
      </LinearGradient>

      {/* Pending Group Invitations */}
      {invitations.length > 0 ? (
        <View style={styles.invitesCard}>
          <Text style={styles.blockLabel}>
            LIVE INVITATIONS ({invitations.length})
          </Text>

          <View style={styles.invitesList}>
            {invitations.map((inv: GroupInvitation) => {
              const inviterName =
                friendsById.get(inv.invitedBy)?.name || "A friend";
              return (
                <View key={inv.id} style={styles.inviteRow}>
                  <View style={styles.inviteMeta}>
                    <Text numberOfLines={1} style={styles.inviteTitle}>
                      {inviterName} invited you
                    </Text>
                    <Text style={styles.inviteSub}>Tap to join live room</Text>
                  </View>

                  <View style={styles.inviteActions}>
                    <Pressable
                      disabled={Boolean(busyAction)}
                      onPress={() =>
                        void runAction("accept", () =>
                          groupService.acceptInvitation(inv.id),
                        )
                      }
                      style={({ pressed }) => [
                        styles.acceptCircle,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Check size={15} color={Theme.colors.background} />
                    </Pressable>

                    <Pressable
                      disabled={Boolean(busyAction)}
                      onPress={() =>
                        void runAction("reject", () =>
                          groupService.rejectInvitation(inv.id),
                        )
                      }
                      style={({ pressed }) => [
                        styles.rejectCircle,
                        pressed && styles.pressed,
                      ]}
                    >
                      <X size={15} color={Theme.colors.text} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
};

export const MemoizedLiveSessionPanel = memo(LiveSessionPanel);

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();
  const dangerColor = Theme.colors.danger.startsWith("#")
    ? Theme.colors.danger
    : "#EF4444";

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          gap: 14,
          width: "100%",
        },

        sessionCard: {
          borderRadius: 24,
          padding: isLargeScreen ? 20 : 16,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          gap: 14,
        },

        sessionHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        statusPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        statusDot: {
          width: 6,
          height: 6,
          borderRadius: 999,
        },

        statusDotLive: {
          backgroundColor: Theme.colors.success,
        },

        statusDotIdle: {
          backgroundColor: Theme.colors.primary,
        },

        statusText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1,
          color: Theme.colors.primary,
        },

        refreshButton: {
          width: 34,
          height: 34,
          borderRadius: 11,
          backgroundColor: withOpacity(Theme.colors.background, 0.6),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          alignItems: "center",
          justifyContent: "center",
        },

        emptySession: {
          gap: 8,
        },

        sessionTitle: {
          fontSize: 20,
          fontWeight: "800",
          color: Theme.colors.text,
          letterSpacing: -0.3,
        },

        sessionSub: {
          fontSize: 13,
          lineHeight: 19,
          color: withOpacity(Theme.colors.text, 0.7),
        },

        createButton: {
          marginTop: 6,
          height: 46,
          borderRadius: 14,
          backgroundColor: Theme.colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },

        createButtonText: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        activeSession: {
          gap: 14,
        },

        roomStatsRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        roomStat: {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
        },

        roomStatText: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        ownerBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
        },

        ownerBadgeText: {
          fontSize: 10,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        membersList: {
          gap: 8,
        },

        memberRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 9,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.background, 0.55),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        memberAvatar: {
          width: 34,
          height: 34,
          borderRadius: 11,
          backgroundColor: withOpacity(Theme.colors.primary, 0.18),
          alignItems: "center",
          justifyContent: "center",
        },

        memberInitial: {
          fontSize: 13,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        memberInfo: {
          flex: 1,
          gap: 1,
        },

        memberName: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        memberRole: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.6),
        },

        permToggle: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
        },

        inviteBlock: {
          gap: 8,
          paddingTop: 4,
        },

        blockLabel: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        eligibleList: {
          gap: 6,
        },

        eligibleChip: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.background, 0.5),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 8,
        },

        eligibleName: {
          flex: 1,
          fontSize: 13,
          fontWeight: "600",
          color: Theme.colors.text,
        },

        miniInviteBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        miniInviteText: {
          fontSize: 11,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        manualInviteRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        manualInput: {
          flex: 1,
          height: 40,
          paddingHorizontal: 12,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.background, 0.6),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          fontSize: 13,
          color: Theme.colors.text,
        },

        sendIdBtn: {
          height: 40,
          paddingHorizontal: 14,
          borderRadius: 12,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        sendIdText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        sessionFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingTop: 2,
        },

        leaveButton: {
          flex: 1,
          height: 40,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        },

        leaveText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        endButton: {
          flex: 1,
          height: 40,
          borderRadius: 12,
          backgroundColor: withOpacity(dangerColor, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(dangerColor, 0.35),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        },

        endText: {
          fontSize: 13,
          fontWeight: "700",
          color: dangerColor,
        },

        invitesCard: {
          borderRadius: 20,
          padding: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
          gap: 10,
        },

        invitesList: {
          gap: 8,
        },

        inviteRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
        },

        inviteMeta: {
          flex: 1,
          gap: 2,
        },

        inviteTitle: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        inviteSub: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.6),
        },

        inviteActions: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        acceptCircle: {
          width: 32,
          height: 32,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        rejectCircle: {
          width: 32,
          height: 32,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          alignItems: "center",
          justifyContent: "center",
        },

        countPill: {
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
        },

        countPillText: {
          fontSize: 11,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        liveUsersPreview: {
          gap: 8,
          paddingTop: 6,
          borderTopWidth: 1,
          borderTopColor: withOpacity(Theme.colors.text, 0.08),
        },

        liveUsersHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        avatarRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
        },

        previewChip: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 8,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.6),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        previewAvatar: {
          width: 20,
          height: 20,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.18),
          alignItems: "center",
          justifyContent: "center",
        },

        previewInitial: {
          fontSize: 10,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        previewName: {
          fontSize: 11,
          fontWeight: "600",
          color: Theme.colors.text,
          maxWidth: 90,
        },

        disabled: {
          opacity: 0.45,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};
