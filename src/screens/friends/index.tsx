import { Container } from "@/components/container";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { SafeSide } from "@/hooks/useInsetStyle";
import { withOpacity } from "@/screens/auth";
import { groupService } from "@/screens/connections/group.service";
import { useGroupStore } from "@/screens/connections/group.store";
import { useExploreUsersQuery } from "@/shared/api/api.queries";
import { useAlertStore } from "@/store/alert.store";
import { useAuthStore } from "@/store/auth.store";
import { useTheme } from "@/themes/theme.context";
import {
  Check,
  Radio,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  useAcceptFriendRequestMutation,
  useCancelFriendRequestMutation,
  useGetFriendsQuery,
  useGetReceivedFriendRequestsQuery,
  useGetSentFriendRequestsQuery,
  useRejectFriendRequestMutation,
  useRemoveFriendMutation,
  useSendFriendRequestMutation,
} from "./api/api.queries";
import {
  BasicFriend,
  MemoizedLiveSessionPanel,
} from "./components/LiveSessionPanel";
import { MemoizedSocialUserCard } from "./components/SocialUserCard";

const FRIENDS_LARGE_BREAKPOINT = 768;

type TabKey = "live" | "friends" | "explore" | "requests";

type User = {
  _id?: string;
  id?: string;
  name?: string;
  image?: string | null;
};

type Friendship = {
  friendshipId: string;
  friend: User;
  createdAt?: string;
};

type FriendRequest = {
  _id: string;
  senderId: User | string;
  receiverId: User | string;
  status?: "pending" | "accepted" | "rejected";
  createdAt?: string;
};

type ApiList<T> = {
  success?: boolean;
  data?: T[];
};

function getList<T>(response: unknown): T[] {
  if (!response || typeof response !== "object") return [];

  const result = response as ApiList<T> & {
    data?: T[] | ApiList<T>;
  };

  if (Array.isArray(result.data)) {
    return result.data as T[];
  }

  if (
    result.data &&
    typeof result.data === "object" &&
    Array.isArray((result.data as ApiList<T>).data)
  ) {
    return (result.data as ApiList<T>).data ?? [];
  }

  return [];
}

function getUser(value: User | string | undefined): User {
  if (!value || typeof value === "string") return {};
  return value;
}

function getUserId(user: User): string | undefined {
  return user.id ?? user._id;
}

function getDisplayName(user: User) {
  return user.name?.trim() || "Riffly user";
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "R";
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export default function FriendsScreen() {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= FRIENDS_LARGE_BREAKPOINT;
  const isTwoColGrid = width >= 1080;
  const styles = useStyles(isLargeScreen, isTwoColGrid);

  const [activeTab, setActiveTab] = useState<TabKey>(
    isLargeScreen ? "friends" : "live",
  );
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const currentUserId = useAuthStore((state) => state.user?.id);
  const group = useGroupStore((state) => state.group);
  const invitations = useGroupStore((state) => state.invitations);

  const friendsQuery = useGetFriendsQuery();
  const receivedQuery = useGetReceivedFriendRequestsQuery();
  const sentQuery = useGetSentFriendRequestsQuery();
  const exploreQuery = useExploreUsersQuery();

  const sendRequestMutation = useSendFriendRequestMutation();
  const acceptMutation = useAcceptFriendRequestMutation();
  const rejectMutation = useRejectFriendRequestMutation();
  const cancelMutation = useCancelFriendRequestMutation();
  const removeMutation = useRemoveFriendMutation();
  const success = useAlertStore((state) => state.success);
  const error = useAlertStore((state) => state.error);

  const friends = useMemo(
    () => getList<Friendship>(friendsQuery.data),
    [friendsQuery.data],
  );

  const receivedRequests = useMemo(
    () => getList<FriendRequest>(receivedQuery.data),
    [receivedQuery.data],
  );

  const sentRequests = useMemo(
    () => getList<FriendRequest>(sentQuery.data),
    [sentQuery.data],
  );

  const exploreUsers = useMemo(
    () => exploreQuery.data?.pages.flatMap((page) => page.users ?? []) ?? [],
    [exploreQuery.data],
  );

  const friendsById = useMemo(() => {
    const map = new Map<string, BasicFriend>();
    for (const item of friends) {
      const id = getUserId(item.friend);
      if (id) {
        map.set(id, item.friend);
      }
    }
    return map;
  }, [friends]);

  const sentUserIds = useMemo(
    () =>
      new Set(
        sentRequests
          .map((request) => getUserId(getUser(request.receiverId)))
          .filter((id): id is string => Boolean(id)),
      ),
    [sentRequests],
  );

  const friendUserIds = useMemo(
    () =>
      new Set(
        friends
          .map((friendship) => getUserId(friendship.friend))
          .filter((id): id is string => Boolean(id)),
      ),
    [friends],
  );

  const groupMemberIds = useMemo(
    () => new Set((group?.members ?? []).map((m) => m.userId)),
    [group],
  );

  const currentMember = group?.members.find((m) => m.userId === currentUserId);
  const canInviteToGroup = Boolean(group && currentMember?.canInvite);

  const isWorking =
    sendRequestMutation.isPending ||
    acceptMutation.isPending ||
    rejectMutation.isPending ||
    cancelMutation.isPending ||
    removeMutation.isPending;

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        friendsQuery.refetch(),
        receivedQuery.refetch(),
        sentQuery.refetch(),
        exploreQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [friendsQuery, receivedQuery, sentQuery, exploreQuery]);

  const handleSendRequest = (user: User) => {
    const userId = getUserId(user);
    if (!userId) {
      error("Unable to send request", "This user has no valid ID.");
      return;
    }

    sendRequestMutation.mutate(userId, {
      onSuccess: () => {
        success(
          "Request sent",
          `Your friend request was sent to ${getDisplayName(user)}.`,
        );
      },
      onError: () => {
        error(
          "Couldn't send request",
          "Please try again. The request may already exist.",
        );
      },
    });
  };

  const handleAccept = (requestId: string) => {
    acceptMutation.mutate(requestId, {
      onSuccess: () => {
        success("Request accepted", "You're now friends on Riffly.");
      },
    });
  };

  const handleReject = (requestId: string) => {
    Alert.alert("Reject request?", "This friend request will be declined.", [
      { text: "Keep request", style: "cancel" },
      {
        text: "Reject",
        style: "destructive",
        onPress: () => rejectMutation.mutate(requestId),
      },
    ]);
  };

  const handleCancel = (requestId: string) => {
    Alert.alert(
      "Cancel request?",
      "The pending friend request will be removed.",
      [
        { text: "Keep request", style: "cancel" },
        {
          text: "Cancel request",
          style: "destructive",
          onPress: () => cancelMutation.mutate(requestId),
        },
      ],
    );
  };

  const handleRemoveFriend = (friendship: Friendship) => {
    const name = getDisplayName(friendship.friend);
    Alert.alert(
      "Remove friend?",
      `${name} will be removed from your friends list.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeMutation.mutate(friendship.friendshipId),
        },
      ],
    );
  };

  const handleInviteFriendToLive = async (friendId: string, name: string) => {
    if (!group) return;
    try {
      await groupService.inviteFriend(group.id, friendId);
      success("Live Invite Sent", `Invited ${name} to your live session.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not send live invitation.";
      error("Invite Failed", msg);
    }
  };

  const normalizedSearch = search.trim().toLowerCase();

  const filteredFriends = useMemo(() => {
    if (!normalizedSearch) return friends;
    return friends.filter((f) =>
      getDisplayName(f.friend).toLowerCase().includes(normalizedSearch),
    );
  }, [friends, normalizedSearch]);

  const filteredExplore = useMemo(() => {
    if (!normalizedSearch) return exploreUsers;
    return exploreUsers.filter((u) =>
      getDisplayName(u).toLowerCase().includes(normalizedSearch),
    );
  }, [exploreUsers, normalizedSearch]);

  const filteredReceived = useMemo(() => {
    if (!normalizedSearch) return receivedRequests;
    return receivedRequests.filter((r) =>
      getDisplayName(getUser(r.senderId))
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [receivedRequests, normalizedSearch]);

  const filteredSent = useMemo(() => {
    if (!normalizedSearch) return sentRequests;
    return sentRequests.filter((r) =>
      getDisplayName(getUser(r.receiverId))
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [sentRequests, normalizedSearch]);

  const effectiveTab: TabKey =
    isLargeScreen && activeTab === "live" ? "friends" : activeTab;

  const requestsCount = receivedRequests.length + sentRequests.length;

  const tabs: { key: TabKey; label: string; badge?: number }[] = isLargeScreen
    ? [
        { key: "friends", label: "Friends", badge: friends.length },
        { key: "explore", label: "Explore" },
        { key: "requests", label: "Requests", badge: requestsCount },
      ]
    : [
        { key: "live", label: "Live", badge: invitations.length },
        { key: "friends", label: "Friends", badge: friends.length },
        { key: "explore", label: "Explore" },
        { key: "requests", label: "Requests", badge: requestsCount },
      ];

  const renderPeopleContent = () => {
    if (effectiveTab === "friends") {
      if (friendsQuery.isLoading) {
        return (
          <View style={styles.centerBox}>
            <ActivityIndicator color={Theme.colors.primary} />
          </View>
        );
      }

      if (!filteredFriends.length) {
        return (
          <View style={styles.emptyBox}>
            <Users size={26} color={Theme.colors.primary} />
            <Text style={styles.emptyTitle}>
              {normalizedSearch ? "No matching friends" : "No friends yet"}
            </Text>
            <Text style={styles.emptySub}>
              {normalizedSearch
                ? "Try a different name."
                : "Switch to Explore to find and add listeners on Riffly."}
            </Text>
          </View>
        );
      }

      return (
        <View style={styles.cardsGrid}>
          {filteredFriends.map((friendship) => {
            const name = getDisplayName(friendship.friend);
            const fid = getUserId(friendship.friend);
            const showLiveInvite =
              Boolean(fid) &&
              canInviteToGroup &&
              !groupMemberIds.has(fid!);

            return (
              <View key={friendship.friendshipId} style={styles.gridCell}>
                <MemoizedSocialUserCard
                  name={name}
                  subtitle={
                    fid && groupMemberIds.has(fid)
                      ? "In your live session"
                      : "Friend"
                  }
                  image={friendship.friend.image}
                  initials={getInitials(name)}
                  actions={
                    <>
                      {showLiveInvite && fid ? (
                        <Pressable
                          onPress={() =>
                            void handleInviteFriendToLive(fid, name)
                          }
                          style={({ pressed }) => [
                            styles.primaryPillBtn,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Radio size={12} color={Theme.colors.background} />
                          <Text style={styles.primaryPillText}>Invite</Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        disabled={isWorking}
                        onPress={() => handleRemoveFriend(friendship)}
                        style={({ pressed }) => [
                          styles.iconGhostBtn,
                          pressed && styles.pressed,
                        ]}
                        accessibilityLabel={`Remove ${name}`}
                      >
                        <UserMinus
                          size={15}
                          color={withOpacity(Theme.colors.text, 0.7)}
                        />
                      </Pressable>
                    </>
                  }
                />
              </View>
            );
          })}
        </View>
      );
    }

    if (effectiveTab === "explore") {
      if (exploreQuery.isLoading) {
        return (
          <View style={styles.centerBox}>
            <ActivityIndicator color={Theme.colors.primary} />
          </View>
        );
      }

      if (!filteredExplore.length) {
        return (
          <View style={styles.emptyBox}>
            <Search size={26} color={Theme.colors.primary} />
            <Text style={styles.emptyTitle}>No users found</Text>
            <Text style={styles.emptySub}>
              Try adjusting your search or pull to refresh.
            </Text>
          </View>
        );
      }

      return (
        <View style={styles.exploreWrap}>
          <View style={styles.cardsGrid}>
            {filteredExplore.map((user, idx) => {
              const uid = getUserId(user);
              const name = getDisplayName(user);
              const isFriend = Boolean(uid && friendUserIds.has(uid));
              const isSent = Boolean(uid && sentUserIds.has(uid));

              return (
                <View key={uid ?? `exp-${idx}`} style={styles.gridCell}>
                  <MemoizedSocialUserCard
                    name={name}
                    subtitle={
                      isFriend
                        ? "Already friends"
                        : isSent
                          ? "Request pending"
                          : "Riffly listener"
                    }
                    image={user.image}
                    initials={getInitials(name)}
                    actions={
                      isFriend ? (
                        <View style={styles.statusTag}>
                          <UserCheck size={13} color={Theme.colors.primary} />
                          <Text style={styles.statusTagText}>Friend</Text>
                        </View>
                      ) : isSent ? (
                        <View style={styles.mutedTag}>
                          <Text style={styles.mutedTagText}>Requested</Text>
                        </View>
                      ) : (
                        <Pressable
                          disabled={isWorking}
                          onPress={() => handleSendRequest(user)}
                          style={({ pressed }) => [
                            styles.primaryPillBtn,
                            pressed && styles.pressed,
                          ]}
                        >
                          <UserPlus size={13} color={Theme.colors.background} />
                          <Text style={styles.primaryPillText}>Add</Text>
                        </Pressable>
                      )
                    }
                  />
                </View>
              );
            })}
          </View>

          {exploreQuery.hasNextPage ? (
            <Pressable
              disabled={exploreQuery.isFetchingNextPage}
              onPress={() => void exploreQuery.fetchNextPage()}
              style={({ pressed }) => [
                styles.loadMoreBtn,
                pressed && styles.pressed,
              ]}
            >
              {exploreQuery.isFetchingNextPage ? (
                <ActivityIndicator size="small" color={Theme.colors.primary} />
              ) : (
                <Text style={styles.loadMoreText}>Load more listeners</Text>
              )}
            </Pressable>
          ) : null}
        </View>
      );
    }

    // "requests" tab (Received + Sent)
    if (!filteredReceived.length && !filteredSent.length) {
      return (
        <View style={styles.emptyBox}>
          <UserCheck size={26} color={Theme.colors.primary} />
          <Text style={styles.emptyTitle}>No pending requests</Text>
          <Text style={styles.emptySub}>
            Friend requests you receive or send will appear here.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.requestsSections}>
        {filteredReceived.length > 0 ? (
          <View style={styles.subSection}>
            <Text style={styles.subSectionLabel}>
              RECEIVED ({filteredReceived.length})
            </Text>
            <View style={styles.cardsGrid}>
              {filteredReceived.map((req) => {
                const sender = getUser(req.senderId);
                const name = getDisplayName(sender);
                return (
                  <View key={req._id} style={styles.gridCell}>
                    <MemoizedSocialUserCard
                      name={name}
                      subtitle="Wants to connect"
                      image={sender.image}
                      initials={getInitials(name)}
                      actions={
                        <>
                          <Pressable
                            disabled={isWorking}
                            onPress={() => handleAccept(req._id)}
                            style={({ pressed }) => [
                              styles.circlePrimaryBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Check size={15} color={Theme.colors.background} />
                          </Pressable>
                          <Pressable
                            disabled={isWorking}
                            onPress={() => handleReject(req._id)}
                            style={({ pressed }) => [
                              styles.iconGhostBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <X size={15} color={Theme.colors.text} />
                          </Pressable>
                        </>
                      }
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {filteredSent.length > 0 ? (
          <View style={styles.subSection}>
            <Text style={styles.subSectionLabel}>
              SENT ({filteredSent.length})
            </Text>
            <View style={styles.cardsGrid}>
              {filteredSent.map((req) => {
                const receiver = getUser(req.receiverId);
                const name = getDisplayName(receiver);
                return (
                  <View key={req._id} style={styles.gridCell}>
                    <MemoizedSocialUserCard
                      name={name}
                      subtitle="Pending response"
                      image={receiver.image}
                      initials={getInitials(name)}
                      actions={
                        <Pressable
                          disabled={isWorking}
                          onPress={() => handleCancel(req._id)}
                          style={({ pressed }) => [
                            styles.mutedTag,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text style={styles.mutedTagText}>Cancel</Text>
                        </Pressable>
                      }
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Container
      style={{
        maxWidth: isLargeScreen ? 1280 : "100%",
        backgroundColor: Theme.colors.background,
      }}
      insetStyle={{ ...SafeSide, bottom: false }}
    >
      <NowPlayingBackground />

      <View style={styles.screen}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.eyebrowPill}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrowText}>RIFFLY SOCIAL</Text>
            </View>
            <Text style={styles.title}>
              Friends & Live<Text style={styles.dot}>.</Text>
            </Text>
          </View>

          <View style={styles.liveSummaryBadge}>
            <Radio
              size={14}
              color={group ? Theme.colors.success : Theme.colors.primary}
            />
            <Text style={styles.liveSummaryText}>
              {group
                ? `${group.members.length} listening`
                : `${friends.length} friends`}
            </Text>
          </View>
        </View>

        {isLargeScreen ? (
          /* Large Screen: 2-Column Workspace (Left: Live Session, Right: Friends/Explore/Requests) */
          <View style={styles.largeWorkspace}>
            <ScrollView
              style={styles.leftColumn}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.leftScroll}
            >
              <MemoizedLiveSessionPanel
                friendsById={friendsById}
                isLargeScreen={isLargeScreen}
              />
            </ScrollView>

            <View style={styles.rightWorkspace}>
              <View style={styles.controlsBar}>
                <View style={styles.tabsRow}>
                  {tabs.map((tab) => {
                    const active = effectiveTab === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        style={({ pressed }) => [
                          styles.tabPill,
                          active && styles.tabPillActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.tabLabel,
                            active && styles.tabLabelActive,
                          ]}
                        >
                          {tab.label}
                        </Text>
                        {tab.badge ? (
                          <View
                            style={[
                              styles.tabBadge,
                              active && styles.tabBadgeActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.tabBadgeText,
                                active && styles.tabBadgeTextActive,
                              ]}
                            >
                              {tab.badge}
                            </Text>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.searchBar}>
                  <Search
                    size={16}
                    color={withOpacity(Theme.colors.text, 0.55)}
                  />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search people..."
                    placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.searchInput}
                  />
                  {search.length > 0 ? (
                    <Pressable onPress={() => setSearch("")} hitSlop={8}>
                      <X size={15} color={withOpacity(Theme.colors.text, 0.6)} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.rightScroll}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={refreshAll}
                    tintColor={Theme.colors.primary}
                  />
                }
              >
                {renderPeopleContent()}
              </ScrollView>
            </View>
          </View>
        ) : (
          /* Mobile: Segmented Tabs + Single Scrollable Feed */
          <View style={styles.mobileBody}>
            <View style={styles.mobileControls}>
              <View style={styles.tabsRow}>
                {tabs.map((tab) => {
                  const active = effectiveTab === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setActiveTab(tab.key)}
                      style={({ pressed }) => [
                        styles.tabPill,
                        active && styles.tabPillActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabLabel,
                          active && styles.tabLabelActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                      {tab.badge ? (
                        <View
                          style={[
                            styles.tabBadge,
                            active && styles.tabBadgeActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.tabBadgeText,
                              active && styles.tabBadgeTextActive,
                            ]}
                          >
                            {tab.badge}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {effectiveTab !== "live" ? (
                <View style={styles.searchBar}>
                  <Search
                    size={16}
                    color={withOpacity(Theme.colors.text, 0.55)}
                  />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search people..."
                    placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.searchInput}
                  />
                  {search.length > 0 ? (
                    <Pressable onPress={() => setSearch("")} hitSlop={8}>
                      <X size={15} color={withOpacity(Theme.colors.text, 0.6)} />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.mobileScroll}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={refreshAll}
                  tintColor={Theme.colors.primary}
                />
              }
            >
              {effectiveTab === "live" ? (
                <MemoizedLiveSessionPanel
                  friendsById={friendsById}
                  isLargeScreen={false}
                />
              ) : (
                renderPeopleContent()
              )}
            </ScrollView>
          </View>
        )}
      </View>
    </Container>
  );
}

const useStyles = (isLargeScreen: boolean, isTwoColGrid: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          minHeight: 0,
        },

        header: {
          paddingHorizontal: isLargeScreen ? 20 : 12,
          paddingTop: 10,
          paddingBottom: 10,
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
        },

        headerLeft: {
          gap: 5,
        },

        eyebrowPill: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        eyebrowDot: {
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        eyebrowText: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 1.2,
          color: Theme.colors.primary,
        },

        title: {
          fontSize: isLargeScreen ? 30 : 26,
          fontWeight: "800",
          letterSpacing: -0.6,
          color: Theme.colors.text,
        },

        dot: {
          color: Theme.colors.primary,
        },

        liveSummaryBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        liveSummaryText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        largeWorkspace: {
          flex: 1,
          flexDirection: "row",
          paddingHorizontal: 20,
          gap: 20,
          minHeight: 0,
        },

        leftColumn: {
          flex: 0.85,
          minWidth: 260,
          maxWidth: 360,
        },

        leftScroll: {
          paddingBottom: 120,
        },

        rightWorkspace: {
          flex: 1.45,
          minWidth: 0,
          gap: 12,
        },

        controlsBar: {
          gap: 10,
        },

        rightScroll: {
          paddingBottom: 120,
        },

        mobileBody: {
          flex: 1,
          minHeight: 0,
        },

        mobileControls: {
          paddingHorizontal: 12,
          paddingBottom: 10,
          gap: 10,
        },

        mobileScroll: {
          paddingHorizontal: 12,
          paddingBottom: 120,
        },

        tabsRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        tabPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 13,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        tabPillActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        tabLabel: {
          fontSize: 13,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.8),
        },

        tabLabelActive: {
          color: Theme.colors.background,
          fontWeight: "700",
        },

        tabBadge: {
          paddingHorizontal: 6,
          paddingVertical: 1,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.1),
        },

        tabBadgeActive: {
          backgroundColor: withOpacity(Theme.colors.background, 0.25),
        },

        tabBadgeText: {
          fontSize: 11,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        tabBadgeTextActive: {
          color: Theme.colors.background,
        },

        searchBar: {
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 14,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        searchInput: {
          flex: 1,
          fontSize: 14,
          color: Theme.colors.text,
          paddingVertical: 8,
        },

        cardsGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        gridCell: {
          width: isTwoColGrid ? "49.2%" : "100%",
        },

        exploreWrap: {
          gap: 14,
        },

        requestsSections: {
          gap: 18,
        },

        subSection: {
          gap: 10,
        },

        subSectionLabel: {
          fontSize: 11,
          fontWeight: "800",
          letterSpacing: 1,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        primaryPillBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 11,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        primaryPillText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        circlePrimaryBtn: {
          width: 32,
          height: 32,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        iconGhostBtn: {
          width: 32,
          height: 32,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.07),
          alignItems: "center",
          justifyContent: "center",
        },

        statusTag: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
        },

        statusTagText: {
          fontSize: 11,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        mutedTag: {
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        mutedTagText: {
          fontSize: 12,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.72),
        },

        loadMoreBtn: {
          alignSelf: "center",
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
        },

        loadMoreText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        centerBox: {
          paddingVertical: 48,
          alignItems: "center",
          justifyContent: "center",
        },

        emptyBox: {
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 48,
          paddingHorizontal: 24,
          gap: 8,
          borderRadius: 20,
          backgroundColor: withOpacity(Theme.colors.text, 0.03),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.07),
        },

        emptyTitle: {
          fontSize: 16,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        emptySub: {
          fontSize: 13,
          lineHeight: 19,
          color: withOpacity(Theme.colors.text, 0.62),
          textAlign: "center",
          maxWidth: 300,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen, isTwoColGrid],
  );
};
