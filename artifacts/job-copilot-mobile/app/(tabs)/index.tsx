import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useGetDashboardStats,
  useListApplications,
  useListJobs,
  getGetDashboardStatsQueryKey,
  getListApplicationsQueryKey,
  getListJobsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useColors } from "@/hooks/useColors";

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  saved:      { label: "Saved",       color: "#64748b", bg: "#f1f5f9" },
  applied:    { label: "Applied",     color: "#2563eb", bg: "#eff6ff" },
  interview:  { label: "Interview",   color: "#d97706", bg: "#fffbeb" },
  offer:      { label: "Offer",       color: "#16a34a", bg: "#f0fdf4" },
  rejected:   { label: "Rejected",    color: "#dc2626", bg: "#fef2f2" },
};

function StatCard({ value, label, icon, accent }: { value: number; label: string; icon: keyof typeof Ionicons.glyphMap; accent: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <View style={[styles.statIconWrap, { backgroundColor: accent + "18" }]}>
        <Ionicons name={icon} size={20} color={accent} />
      </View>
      <Text style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useUser();

  const { data: stats, isLoading: loadingStats } = useGetDashboardStats({
    query: { queryKey: getGetDashboardStatsQueryKey() },
  });
  const { data: applications } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const { data: jobs } = useListJobs({
    query: { queryKey: getListJobsQueryKey() },
  });

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() }),
      qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() }),
      qc.invalidateQueries({ queryKey: getListJobsQueryKey() }),
    ]);
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const recentApps = (applications ?? []).slice(0, 5);
  const jobsMap = React.useMemo(() => {
    const m: Record<number, { title: string; company: string }> = {};
    (jobs ?? []).forEach((j) => { m[j.id] = { title: j.title, company: j.company }; });
    return m;
  }, [jobs]);

  const firstName = user?.firstName ?? user?.username ?? "there";

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Hello, {firstName}
          </Text>
          <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Your Dashboard
          </Text>
        </View>
        <View style={[styles.avatarWrap, { backgroundColor: colors.primary, borderRadius: 20 }]}>
          <Text style={[styles.avatarText, { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }]}>
            {firstName[0]?.toUpperCase() ?? "J"}
          </Text>
        </View>
      </View>

      {/* Stats Grid */}
      {loadingStats ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : stats ? (
        <View style={styles.statsGrid}>
          <StatCard value={stats.jobCount} label="Jobs Saved" icon="briefcase-outline" accent="#0f172a" />
          <StatCard value={stats.byStatus.applied} label="Applied" icon="send-outline" accent="#2563eb" />
          <StatCard value={stats.byStatus.interview} label="Interviews" icon="mic-outline" accent="#d97706" />
          <StatCard value={stats.byStatus.offer} label="Offers" icon="ribbon-outline" accent="#16a34a" />
        </View>
      ) : null}

      {/* Recent Applications */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
            Recent Applications
          </Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/tracker")}>
            <Text style={[styles.seeAll, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>See all</Text>
          </TouchableOpacity>
        </View>

        {recentApps.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Ionicons name="document-text-outline" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              No applications yet. Add jobs and start tracking.
            </Text>
          </View>
        ) : (
          recentApps.map((app) => {
            const job = jobsMap[app.jobId];
            const meta = STATUS_META[app.status] ?? STATUS_META.saved;
            return (
              <TouchableOpacity
                key={app.id}
                onPress={() => router.push("/(tabs)/tracker")}
                activeOpacity={0.7}
                style={[styles.appCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
              >
                <View style={styles.appCardLeft}>
                  <Text style={[styles.appTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
                    {job?.title ?? `Job #${app.jobId}`}
                  </Text>
                  <Text style={[styles.appCompany, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
                    {job?.company ?? "—"}
                  </Text>
                  <Text style={[styles.appDate, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    {app.appliedDate ? format(new Date(app.appliedDate), "MMM d, yyyy") : "—"}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: meta.bg, borderRadius: 6 }]}>
                  <Text style={[styles.statusText, { color: meta.color, fontFamily: "Inter_500Medium" }]}>{meta.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 100, gap: 0 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  greeting: { fontSize: 14, marginBottom: 2 },
  headerTitle: { fontSize: 24 },
  avatarWrap: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  avatarText: { fontSize: 16 },
  loadingRow: { height: 120, justifyContent: "center", alignItems: "center" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 28 },
  statCard: { flex: 1, minWidth: "44%", borderWidth: 1, padding: 16, gap: 6 },
  statIconWrap: { width: 36, height: 36, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  statValue: { fontSize: 28, marginTop: 4 },
  statLabel: { fontSize: 12 },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 17 },
  seeAll: { fontSize: 14 },
  emptyCard: {
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 10,
  },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  appCard: { borderWidth: 1, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  appCardLeft: { flex: 1, gap: 2 },
  appTitle: { fontSize: 15 },
  appCompany: { fontSize: 13 },
  appDate: { fontSize: 12, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 12 },
});
