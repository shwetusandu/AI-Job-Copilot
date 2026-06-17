import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListJobs,
  getListJobsQueryKey,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { useColors } from "@/hooks/useColors";

type Job = {
  id: number;
  title: string;
  company: string;
  location?: string | null;
  matchScore?: number | null;
  createdAt: string;
};

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 80 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
  const bg = score >= 80 ? "#f0fdf4" : score >= 50 ? "#fffbeb" : "#fef2f2";
  return (
    <View style={[styles.scoreBadge, { backgroundColor: bg, borderRadius: 6 }]}>
      <Text style={[styles.scoreText, { color, fontFamily: "Inter_600SemiBold" }]}>{score}%</Text>
    </View>
  );
}

function JobCard({ job, colors }: { job: Job; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <View style={styles.cardRow}>
        <View style={[styles.cardIcon, { backgroundColor: colors.primary + "10", borderRadius: 8 }]}>
          <Ionicons name="briefcase-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
            {job.title}
          </Text>
          <Text style={[styles.cardCompany, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
            {job.company}
          </Text>
          {job.location ? (
            <Text style={[styles.cardLocation, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
              {job.location}
            </Text>
          ) : null}
        </View>
        <View style={styles.cardRight}>
          {job.matchScore != null && <ScoreBadge score={job.matchScore} />}
          <Text style={[styles.cardDate, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            {format(new Date(job.createdAt), "MMM d")}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function JobsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: jobs, isLoading } = useListJobs({
    query: { queryKey: getListJobsQueryKey() },
  });

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return jobs ?? [];
    return (jobs ?? []).filter(
      (j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)
    );
  }, [jobs, query]);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries({ queryKey: getListJobsQueryKey() });
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Saved Jobs
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {jobs?.length ?? 0} jobs saved
        </Text>
        {/* Search */}
        <View style={[styles.searchWrap, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by title or company…"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {query.length > 0 && Platform.OS !== "ios" && (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(j) => String(j.id)}
          contentContainerStyle={[styles.list, { paddingBottom: 100 }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!filtered.length}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => <JobCard job={item} colors={colors} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="briefcase-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                {query ? "No results" : "No jobs saved yet"}
              </Text>
              <Text style={[styles.emptyBody, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {query ? "Try a different search term." : "Add jobs from the web app to see them here."}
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
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
  headerTitle: { fontSize: 28 },
  headerSub: { fontSize: 14, marginBottom: 4 },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  card: { borderWidth: 1, padding: 14 },
  cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIcon: { width: 36, height: 36, justifyContent: "center", alignItems: "center", marginTop: 1 },
  cardBody: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15 },
  cardCompany: { fontSize: 13 },
  cardLocation: { fontSize: 12 },
  cardRight: { alignItems: "flex-end", gap: 6 },
  scoreBadge: { paddingHorizontal: 7, paddingVertical: 3 },
  scoreText: { fontSize: 12 },
  cardDate: { fontSize: 11 },
  empty: { flex: 1, alignItems: "center", paddingTop: 80, gap: 8, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18 },
  emptyBody: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
