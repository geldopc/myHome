import {
  Avatar,
  Badge,
  Card,
  colors,
  EmptyState,
  ErrorState,
  ListItem,
  ScreenHeader,
  spacing,
} from "@myhome/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { shortMemberLabel } from "../../lib/memberLabel";
import { trpc } from "../../lib/trpc";
import { mondayOfCurrentWeek } from "../../lib/week";
import { HouseholdLink } from "../../navigation/HouseholdLink";

const REASON_LABEL: Record<string, string> = {
  TASK_COMPLETED: "Tarefa concluída",
  TASK_EXPIRED_PENALTY: "Penalidade (tarefa vencida)",
  MANUAL_ADJUSTMENT: "Ajuste manual",
};

function currentMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function WeeklyGoalBar({ percent }: { percent: number }) {
  return (
    <View style={styles.goalBarTrack} testID="weekly-goal-bar">
      <View style={[styles.goalBarFill, { width: `${Math.min(100, Math.max(0, percent))}%` }]} />
    </View>
  );
}

function LeaderboardRow({
  householdId,
  position,
  memberId,
  totalPoints,
  expanded,
  onToggle,
}: {
  householdId: string;
  position: number;
  memberId: string;
  totalPoints: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const historyQuery = trpc.points.history.useQuery(
    { householdId, memberId },
    { enabled: expanded },
  );

  return (
    <Card>
      <ListItem
        title={`#${position} · ${shortMemberLabel(memberId)}`}
        left={<Avatar name={memberId} size="sm" />}
        right={
          <Badge label={`${totalPoints} pts`} variant={position === 1 ? "inverted" : "default"} />
        }
        onPress={onToggle}
        testID={`ranking-row-${memberId}`}
      />
      {expanded ? (
        <View style={styles.historySection} testID={`ranking-history-${memberId}`}>
          {historyQuery.isPending ? <Text style={styles.historyMeta}>Carregando...</Text> : null}
          {historyQuery.isError ? (
            <Text style={styles.historyMeta}>Não foi possível carregar o histórico.</Text>
          ) : null}
          {historyQuery.data?.length === 0 ? (
            <Text style={styles.historyMeta}>Sem lançamentos ainda.</Text>
          ) : null}
          {historyQuery.data?.map((entry) => (
            <View key={entry.id} style={styles.historyRow}>
              <Text style={styles.historyLabel}>{REASON_LABEL[entry.reason] ?? entry.reason}</Text>
              <Text style={styles.historyPoints}>
                {entry.points > 0 ? "+" : ""}
                {entry.points}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// Tela Ranking: leaderboard, histórico, barra da meta do time (Épico 8,
// P1). Real tRPC wiring against points.leaderboard/history/weeklyGoal —
// tapping a row expands that member's history inline. End-to-end data flow
// is unverified without an authenticated session (same OAuth blocker as
// Today/Onboarding); verified visually here with mocked leaderboard/
// weeklyGoal data instead.
export function RankingScreen({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const month = currentMonth();
  const weekStart = mondayOfCurrentWeek();
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);

  const householdQuery = trpc.household.get.useQuery({ householdId });
  const leaderboardQuery = trpc.points.leaderboard.useQuery({
    householdId,
    month,
  });
  const weeklyGoalQuery = trpc.points.weeklyGoal.useQuery({
    householdId,
    weekStart,
  });

  const header = (
    <ScreenHeader title="Ranking" subtitle={householdQuery.data?.name} action={<HouseholdLink />} />
  );

  if (leaderboardQuery.isPending || weeklyGoalQuery.isPending) {
    return (
      <View style={styles.flex}>
        {header}
        <EmptyState title={t("loading")} />
      </View>
    );
  }

  if (leaderboardQuery.isError || weeklyGoalQuery.isError) {
    return (
      <View style={styles.flex}>
        {header}
        <ErrorState title="Não foi possível carregar o ranking." />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      {header}
      <FlatList
        testID="ranking-list"
        style={styles.flex}
        contentContainerStyle={styles.list}
        data={leaderboardQuery.data.leaderboard}
        keyExtractor={(entry) => entry.memberId}
        ListHeaderComponent={
          <Card>
            <Text style={styles.goalTitle}>Meta da semana</Text>
            <WeeklyGoalBar percent={weeklyGoalQuery.data.percentComplete} />
            <Text style={styles.goalMeta}>
              {weeklyGoalQuery.data.completedTasks} de {weeklyGoalQuery.data.totalTasks} tarefas
              concluídas ({weeklyGoalQuery.data.percentComplete}%)
            </Text>
          </Card>
        }
        ListEmptyComponent={<EmptyState title="Ninguém pontuou este mês ainda" />}
        renderItem={({ item, index }) => (
          <LeaderboardRow
            householdId={householdId}
            position={index + 1}
            memberId={item.memberId}
            totalPoints={item.totalPoints}
            expanded={expandedMemberId === item.memberId}
            onToggle={() =>
              setExpandedMemberId((current) => (current === item.memberId ? null : item.memberId))
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  goalTitle: { fontSize: 16, fontWeight: "700", color: colors.black },
  goalBarTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.gray100,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
  goalBarFill: {
    height: "100%",
    backgroundColor: colors.black,
  },
  goalMeta: { marginTop: spacing.xs, fontSize: 12, color: colors.gray600 },
  historySection: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  historyLabel: { fontSize: 13, color: colors.black },
  historyPoints: { fontSize: 13, fontWeight: "700", color: colors.black },
  historyMeta: { fontSize: 13, color: colors.gray600 },
});
