import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
  useListInterviewPreps,
  useListJobs,
  getListInterviewPrepsQueryKey,
  getListJobsQueryKey,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { useColors } from "@/hooks/useColors";

// ─── JSON parse helpers ───────────────────────────────────────────────────────
interface StarAnswer { situation: string; task: string; action: string; result: string }
interface BehavioralQ { question: string; starAnswer: StarAnswer; tip?: string }
interface TechnicalQ { question: string; keyPoints?: string[]; sampleAnswer?: string }
interface PrepContent {
  behavioralQuestions?: BehavioralQ[];
  technicalQuestions?: TechnicalQ[];
  questionsToAsk?: string[];
  companyResearchTips?: string[];
  overallTips?: string[];
}

function parseContent(raw: string): PrepContent | null {
  try {
    return JSON.parse(raw.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim());
  } catch { return null; }
}

// ─── STAR card ────────────────────────────────────────────────────────────────
const STAR_COLORS: Record<keyof StarAnswer, { text: string; bg: string; label: string }> = {
  situation: { text: "#1d4ed8", bg: "#eff6ff", label: "Situation" },
  task:      { text: "#7c3aed", bg: "#f5f3ff", label: "Task" },
  action:    { text: "#d97706", bg: "#fffbeb", label: "Action" },
  result:    { text: "#16a34a", bg: "#f0fdf4", label: "Result" },
};

function StarSection({ answer, colors }: { answer: StarAnswer; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={star.grid}>
      {(Object.keys(STAR_COLORS) as (keyof StarAnswer)[]).map((k) => (
        <View key={k} style={[star.cell, { backgroundColor: STAR_COLORS[k].bg, borderRadius: 8 }]}>
          <Text style={[star.cellLabel, { color: STAR_COLORS[k].text, fontFamily: "Inter_600SemiBold" }]}>{STAR_COLORS[k].label}</Text>
          <Text style={[star.cellText, { color: STAR_COLORS[k].text, fontFamily: "Inter_400Regular" }]}>{answer[k]}</Text>
        </View>
      ))}
    </View>
  );
}
const star = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  cell: { width: "47%", padding: 10, gap: 4 },
  cellLabel: { fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" },
  cellText: { fontSize: 12, lineHeight: 17 },
});

// ─── Expandable question ──────────────────────────────────────────────────────
function BehavioralItem({ q, idx, colors }: { q: BehavioralQ; idx: number; colors: ReturnType<typeof useColors> }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[qi.wrap, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <TouchableOpacity onPress={() => setOpen((v) => !v)} activeOpacity={0.7} style={qi.header}>
        <View style={[qi.num, { backgroundColor: colors.primary + "15" }]}>
          <Text style={[qi.numText, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>{idx + 1}</Text>
        </View>
        <Text style={[qi.question, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={open ? undefined : 2}>{q.question}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
      </TouchableOpacity>
      {open && (
        <View style={[qi.body, { borderTopColor: colors.border }]}>
          <StarSection answer={q.starAnswer} colors={colors} />
          {q.tip && (
            <View style={[qi.tip, { backgroundColor: colors.primary + "08", borderColor: colors.primary + "20", borderRadius: 8 }]}>
              <Ionicons name="bulb-outline" size={13} color={colors.primary} />
              <Text style={[qi.tipText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
                <Text style={{ fontFamily: "Inter_600SemiBold", color: colors.primary }}>Tip: </Text>{q.tip}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function TechnicalItem({ q, idx, colors }: { q: TechnicalQ; idx: number; colors: ReturnType<typeof useColors> }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[qi.wrap, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <TouchableOpacity onPress={() => setOpen((v) => !v)} activeOpacity={0.7} style={qi.header}>
        <View style={[qi.num, { backgroundColor: "#fffbeb" }]}>
          <Text style={[qi.numText, { color: "#d97706", fontFamily: "Inter_700Bold" }]}>{idx + 1}</Text>
        </View>
        <Text style={[qi.question, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={open ? undefined : 2}>{q.question}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
      </TouchableOpacity>
      {open && (
        <View style={[qi.body, { borderTopColor: colors.border }]}>
          {q.keyPoints && q.keyPoints.length > 0 && (
            <View style={{ gap: 6 }}>
              <Text style={[qi.bodyLabel, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Key points to cover</Text>
              {q.keyPoints.map((pt, i) => (
                <View key={i} style={qi.bulletRow}>
                  <Ionicons name="checkmark-circle-outline" size={14} color="#16a34a" />
                  <Text style={[qi.bulletText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{pt}</Text>
                </View>
              ))}
            </View>
          )}
          {q.sampleAnswer && (
            <View style={[qi.sampleBox, { backgroundColor: "#fffbeb", borderRadius: 8 }]}>
              <Text style={[{ color: "#d97706", fontFamily: "Inter_600SemiBold", fontSize: 11 }]}>SAMPLE APPROACH</Text>
              <Text style={[{ color: "#92400e", fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 }]}>{q.sampleAnswer}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const qi = StyleSheet.create({
  wrap: { borderWidth: 1, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12 },
  num: { width: 26, height: 26, borderRadius: 13, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  numText: { fontSize: 12 },
  question: { flex: 1, fontSize: 14, lineHeight: 20 },
  body: { padding: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, gap: 10 },
  tip: { flexDirection: "row", alignItems: "flex-start", gap: 6, padding: 10, borderWidth: 1, marginTop: 4 },
  tipText: { flex: 1, fontSize: 12, lineHeight: 17 },
  bodyLabel: { fontSize: 13 },
  bulletRow: { flexDirection: "row", gap: 6, alignItems: "flex-start" },
  bulletText: { flex: 1, fontSize: 12, lineHeight: 17 },
  sampleBox: { padding: 10, gap: 4 },
});

// ─── Prep Card ────────────────────────────────────────────────────────────────
function PrepCard({ prep, job, colors }: {
  prep: { id: number; jobId: number; content: string; createdAt: string };
  job?: { title: string; company: string };
  colors: ReturnType<typeof useColors>;
}) {
  const [expanded, setExpanded] = useState(false);
  const parsed = parseContent(prep.content);

  return (
    <View style={[pc.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <View style={pc.headerRow}>
        <View style={pc.headerLeft}>
          <Text style={[pc.title, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
            {job?.title ?? `Job #${prep.jobId}`}
          </Text>
          <View style={pc.metaRow}>
            {job?.company && (
              <Text style={[pc.meta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{job.company}</Text>
            )}
            <Text style={[pc.meta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {format(new Date(prep.createdAt), "MMM d, yyyy")}
            </Text>
          </View>
          {parsed && (
            <View style={pc.badges}>
              {(parsed.behavioralQuestions?.length ?? 0) > 0 && (
                <View style={[pc.badge, { backgroundColor: colors.primary + "10" }]}>
                  <Ionicons name="brain-outline" size={10} color={colors.primary} />
                  <Text style={[pc.badgeText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
                    {parsed.behavioralQuestions!.length} behavioral
                  </Text>
                </View>
              )}
              {(parsed.technicalQuestions?.length ?? 0) > 0 && (
                <View style={[pc.badge, { backgroundColor: "#fffbeb" }]}>
                  <Ionicons name="construct-outline" size={10} color="#d97706" />
                  <Text style={[pc.badgeText, { color: "#d97706", fontFamily: "Inter_500Medium" }]}>
                    {parsed.technicalQuestions!.length} technical
                  </Text>
                </View>
              )}
              {(parsed.questionsToAsk?.length ?? 0) > 0 && (
                <View style={[pc.badge, { backgroundColor: "#f5f3ff" }]}>
                  <Ionicons name="help-circle-outline" size={10} color="#7c3aed" />
                  <Text style={[pc.badgeText, { color: "#7c3aed", fontFamily: "Inter_500Medium" }]}>
                    {parsed.questionsToAsk!.length} to ask
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
        <TouchableOpacity onPress={() => setExpanded((v) => !v)} activeOpacity={0.7} style={[pc.expandBtn, { backgroundColor: colors.secondary, borderRadius: 8 }]}>
          <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      {expanded && parsed && (
        <View style={[pc.content, { borderTopColor: colors.border }]}>
          {parsed.behavioralQuestions && parsed.behavioralQuestions.length > 0 && (
            <View style={pc.section}>
              <View style={pc.sectionHeader}>
                <Ionicons name="brain-outline" size={15} color={colors.primary} />
                <Text style={[pc.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Behavioral Questions</Text>
              </View>
              {parsed.behavioralQuestions.map((q, i) => (
                <BehavioralItem key={i} q={q} idx={i} colors={colors} />
              ))}
            </View>
          )}

          {parsed.technicalQuestions && parsed.technicalQuestions.length > 0 && (
            <View style={pc.section}>
              <View style={pc.sectionHeader}>
                <Ionicons name="construct-outline" size={15} color="#d97706" />
                <Text style={[pc.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Technical Questions</Text>
              </View>
              {parsed.technicalQuestions.map((q, i) => (
                <TechnicalItem key={i} q={q} idx={i} colors={colors} />
              ))}
            </View>
          )}

          {parsed.questionsToAsk && parsed.questionsToAsk.length > 0 && (
            <View style={pc.section}>
              <View style={pc.sectionHeader}>
                <Ionicons name="help-circle-outline" size={15} color="#7c3aed" />
                <Text style={[pc.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Questions to Ask</Text>
              </View>
              {parsed.questionsToAsk.map((q, i) => (
                <View key={i} style={[pc.askRow, { backgroundColor: "#f5f3ff", borderRadius: 8 }]}>
                  <Text style={[pc.askNum, { color: "#7c3aed", fontFamily: "Inter_700Bold" }]}>{i + 1}.</Text>
                  <Text style={[pc.askText, { color: "#4c1d95", fontFamily: "Inter_400Regular" }]}>{q}</Text>
                </View>
              ))}
            </View>
          )}

          {parsed.overallTips && parsed.overallTips.length > 0 && (
            <View style={pc.section}>
              <View style={pc.sectionHeader}>
                <Ionicons name="bulb-outline" size={15} color="#16a34a" />
                <Text style={[pc.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Overall Tips</Text>
              </View>
              <View style={[pc.tipsBox, { backgroundColor: "#f0fdf4", borderRadius: 8 }]}>
                {parsed.overallTips.map((t, i) => (
                  <View key={i} style={pc.tipRow}>
                    <Ionicons name="checkmark-circle" size={14} color="#16a34a" />
                    <Text style={[pc.tipRowText, { color: "#14532d", fontFamily: "Inter_400Regular" }]}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {expanded && !parsed && (
        <View style={[pc.content, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 20 }}>{prep.content}</Text>
        </View>
      )}
    </View>
  );
}

const pc = StyleSheet.create({
  card: { borderWidth: 1, overflow: "hidden" },
  headerRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", padding: 14, gap: 10 },
  headerLeft: { flex: 1, gap: 3 },
  title: { fontSize: 15 },
  metaRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  meta: { fontSize: 12 },
  badges: { flexDirection: "row", gap: 6, marginTop: 4, flexWrap: "wrap" },
  badge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 },
  badgeText: { fontSize: 11 },
  expandBtn: { width: 32, height: 32, justifyContent: "center", alignItems: "center" },
  content: { borderTopWidth: StyleSheet.hairlineWidth, padding: 14, gap: 20 },
  section: { gap: 8 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionTitle: { fontSize: 14 },
  askRow: { flexDirection: "row", gap: 8, padding: 10, alignItems: "flex-start" },
  askNum: { fontSize: 13, width: 18 },
  askText: { flex: 1, fontSize: 13, lineHeight: 18 },
  tipsBox: { padding: 12, gap: 8 },
  tipRow: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  tipRowText: { flex: 1, fontSize: 13, lineHeight: 18 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PrepScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data: preps, isLoading } = useListInterviewPreps({
    query: { queryKey: getListInterviewPrepsQueryKey() },
  });
  const { data: jobs } = useListJobs({
    query: { queryKey: getListJobsQueryKey() },
  });

  const jobsMap = React.useMemo(() => {
    const m: Record<number, { title: string; company: string }> = {};
    (jobs ?? []).forEach((j) => { m[j.id] = { title: j.title, company: j.company }; });
    return m;
  }, [jobs]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      qc.invalidateQueries({ queryKey: getListInterviewPrepsQueryKey() }),
      qc.invalidateQueries({ queryKey: getListJobsQueryKey() }),
    ]);
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[ps.root, { backgroundColor: colors.background }]}>
      <View style={[ps.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[ps.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Interview Prep</Text>
        <Text style={[ps.headerSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {preps?.length ?? 0} prep sessions
        </Text>
      </View>

      {isLoading ? (
        <View style={ps.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={preps ?? []}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={[ps.list, { paddingBottom: 100 }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(preps && preps.length > 0)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <PrepCard prep={item} job={jobsMap[item.jobId]} colors={colors} />
          )}
          ListEmptyComponent={
            <View style={ps.empty}>
              <Ionicons name="book-outline" size={48} color={colors.mutedForeground} />
              <Text style={[ps.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>No prep sessions yet</Text>
              <Text style={[ps.emptyBody, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Generate interview prep sessions from the web app to see them here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const ps = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
  headerTitle: { fontSize: 28 },
  headerSub: { fontSize: 14 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  empty: { flex: 1, alignItems: "center", paddingTop: 80, gap: 8, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18 },
  emptyBody: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
