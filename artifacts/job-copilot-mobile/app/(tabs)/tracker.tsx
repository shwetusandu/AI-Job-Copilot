import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListApplications,
  useListJobs,
  useUpdateApplication,
  getListApplicationsQueryKey,
  getListJobsQueryKey,
  ApplicationUpdateStatus,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { useColors } from "@/hooks/useColors";

type StatusKey = "all" | "saved" | "applied" | "interview" | "offer" | "rejected";

const STATUSES: { key: StatusKey; label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "all",       label: "All",        color: "#64748b", bg: "#f1f5f9", icon: "apps-outline" },
  { key: "saved",     label: "Saved",      color: "#64748b", bg: "#f1f5f9", icon: "bookmark-outline" },
  { key: "applied",   label: "Applied",    color: "#2563eb", bg: "#eff6ff", icon: "send-outline" },
  { key: "interview", label: "Interview",  color: "#d97706", bg: "#fffbeb", icon: "mic-outline" },
  { key: "offer",     label: "Offer",      color: "#16a34a", bg: "#f0fdf4", icon: "ribbon-outline" },
  { key: "rejected",  label: "Rejected",   color: "#dc2626", bg: "#fef2f2", icon: "close-circle-outline" },
];
const statusMeta = (key: string) => STATUSES.find((s) => s.key === key) ?? STATUSES[2];

const NEXT_STATUSES: Record<string, StatusKey[]> = {
  saved:     ["applied", "rejected"],
  applied:   ["interview", "offer", "rejected"],
  interview: ["offer", "rejected"],
  offer:     ["rejected"],
  rejected:  ["saved"],
};

type AppItem = {
  id: number;
  jobId: number;
  status: string;
  appliedDate?: string | null;
  notes?: string | null;
};

function AppCard({
  app,
  jobTitle,
  company,
  colors,
  onStatusChange,
}: {
  app: AppItem;
  jobTitle: string;
  company: string;
  colors: ReturnType<typeof useColors>;
  onStatusChange: (id: number, status: string) => void;
}) {
  const meta = statusMeta(app.status);
  const nexts = NEXT_STATUSES[app.status] ?? [];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <View style={styles.cardTop}>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
            {jobTitle}
          </Text>
          <Text style={[styles.cardCompany, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
            {company}
          </Text>
          {app.appliedDate && (
            <Text style={[styles.cardDate, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {format(new Date(app.appliedDate), "MMM d, yyyy")}
            </Text>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: meta.bg, borderRadius: 6 }]}>
          <Ionicons name={meta.icon} size={12} color={meta.color} />
          <Text style={[styles.statusText, { color: meta.color, fontFamily: "Inter_500Medium" }]}>{meta.label}</Text>
        </View>
      </View>

      {app.notes ? (
        <Text style={[styles.notes, { color: colors.mutedForeground, fontFamily: "Inter_400Regular", borderTopColor: colors.border }]} numberOfLines={2}>
          {app.notes}
        </Text>
      ) : null}

      {nexts.length > 0 && (
        <View style={[styles.actions, { borderTopColor: colors.border }]}>
          <Text style={[styles.actionsLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Move to:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionBtns}>
            {nexts.map((s) => {
              const m = statusMeta(s);
              return (
                <TouchableOpacity
                  key={s}
                  onPress={() => onStatusChange(app.id, s)}
                  activeOpacity={0.7}
                  style={[styles.actionBtn, { backgroundColor: m.bg, borderRadius: 6 }]}
                >
                  <Ionicons name={m.icon} size={12} color={m.color} />
                  <Text style={[styles.actionBtnText, { color: m.color, fontFamily: "Inter_500Medium" }]}>{m.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

export default function TrackerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [activeStatus, setActiveStatus] = useState<StatusKey>("all");
  const [refreshing, setRefreshing] = useState(false);

  const { data: applications, isLoading: loadingApps } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const { data: jobs } = useListJobs({
    query: { queryKey: getListJobsQueryKey() },
  });
  const updateApp = useUpdateApplication();

  const jobsMap = useMemo(() => {
    const m: Record<number, { title: string; company: string }> = {};
    (jobs ?? []).forEach((j) => { m[j.id] = { title: j.title, company: j.company }; });
    return m;
  }, [jobs]);

  const filtered = useMemo(
    () => (applications ?? []).filter((a) => activeStatus === "all" || a.status === activeStatus),
    [applications, activeStatus]
  );

  const handleStatusChange = async (id: number, status: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateApp.mutate(
      { id, data: { status: status as ApplicationUpdateStatus } },
      {
        onSuccess: () => qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() }),
        onError: () => {
          if (Platform.OS !== "web") Alert.alert("Error", "Failed to update status. Please try again.");
        },
      }
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() }),
      qc.invalidateQueries({ queryKey: getListJobsQueryKey() }),
    ]);
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Tracker</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {applications?.length ?? 0} total applications
        </Text>
        {/* Status filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {STATUSES.map(({ key, label, color, bg }) => {
            const isActive = key === activeStatus;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => { setActiveStatus(key); Haptics.selectionAsync(); }}
                activeOpacity={0.7}
                style={[
                  styles.pill,
                  { borderRadius: 20 },
                  isActive ? { backgroundColor: colors.primary } : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <Text style={[
                  styles.pillText,
                  { fontFamily: "Inter_500Medium" },
                  isActive ? { color: colors.primaryForeground } : { color: colors.mutedForeground },
                ]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loadingApps ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(a) => String(a.id)}
          contentContainerStyle={[styles.list, { paddingBottom: 100 }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!filtered.length}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => {
            const job = jobsMap[item.jobId];
            return (
              <AppCard
                app={item}
                jobTitle={job?.title ?? `Job #${item.jobId}`}
                company={job?.company ?? "—"}
                colors={colors}
                onStatusChange={handleStatusChange}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="list-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                {activeStatus === "all" ? "No applications yet" : `No ${activeStatus} applications`}
              </Text>
              <Text style={[styles.emptyBody, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Track your job applications from the web app.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 8, gap: 4 },
  headerTitle: { fontSize: 28 },
  headerSub: { fontSize: 14, marginBottom: 4 },
  pills: { paddingVertical: 8, gap: 8, paddingRight: 20 },
  pill: { paddingHorizontal: 14, paddingVertical: 7 },
  pillText: { fontSize: 13 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  card: { borderWidth: 1, padding: 14, gap: 0 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  cardInfo: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15 },
  cardCompany: { fontSize: 13 },
  cardDate: { fontSize: 12, marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 12 },
  notes: { fontSize: 13, lineHeight: 18, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  actionsLabel: { fontSize: 12, flexShrink: 0 },
  actionBtns: { gap: 6 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5 },
  actionBtnText: { fontSize: 12 },
  empty: { flex: 1, alignItems: "center", paddingTop: 80, gap: 8, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18 },
  emptyBody: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
