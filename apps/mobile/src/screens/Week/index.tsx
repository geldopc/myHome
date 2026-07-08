import {
  Badge,
  Button,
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
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { shortMemberLabel } from "../../lib/memberLabel";
import { trpc } from "../../lib/trpc";
import { mondayOfCurrentWeek } from "../../lib/week";
import { HouseholdLink } from "../../navigation/HouseholdLink";

type TaskStatus = "PENDING" | "DOING" | "DONE" | "EXPIRED";

const STATUS_LABEL: Record<TaskStatus, string> = {
  PENDING: "A fazer",
  DOING: "Em andamento",
  DONE: "Concluída",
  EXPIRED: "Vencida",
};

type WeekTask = {
  id: string;
  title: string;
  status: TaskStatus;
  pointValue: number;
  assigneeMemberId: string | null;
};

type DraftAssignment = {
  templateId: string;
  templateName?: string;
  defaultPoints?: number;
  memberId: string;
};

type EligibleMember = {
  id: string;
  role: "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";
};

function formatWeekRange(weekStart: string): string {
  const start = new Date(`${weekStart}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const fmt = (date: Date) =>
    date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      timeZone: "UTC",
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

function groupTasksByMember(tasks: WeekTask[]): Map<string, WeekTask[]> {
  const grouped = new Map<string, WeekTask[]>();
  for (const task of tasks) {
    const key = task.assigneeMemberId ?? "unassigned";
    const existing = grouped.get(key) ?? [];
    existing.push(task);
    grouped.set(key, existing);
  }
  return grouped;
}

// Presentational — the persisted grade da semana, grouped by member. The
// data model only carries a single dueAt per week (no per-day slot), so
// "grade" here means member × their assigned tasks, not a day-by-day
// calendar.
export function WeekGrid({ tasks }: { tasks: WeekTask[] }) {
  const grouped = groupTasksByMember(tasks);

  if (tasks.length === 0) {
    return <EmptyState title="Nenhuma tarefa distribuída ainda" />;
  }

  return (
    <View style={styles.grid} testID="week-grid">
      {Array.from(grouped.entries()).map(([memberId, memberTasks]) => (
        <Card key={memberId} id={`week-member-${memberId}`}>
          <Text style={styles.memberTitle}>
            {memberId === "unassigned" ? "Sem responsável" : shortMemberLabel(memberId)}
          </Text>
          {memberTasks.map((task) => (
            <ListItem
              key={task.id}
              title={task.title}
              left={<Badge label={String(task.pointValue)} />}
              right={
                <Badge
                  label={STATUS_LABEL[task.status]}
                  variant={task.status === "DONE" ? "inverted" : "default"}
                />
              }
            />
          ))}
        </Card>
      ))}
    </View>
  );
}

function DraftAssignmentRow({
  assignment,
  eligibleMembers,
  onReassign,
}: {
  assignment: DraftAssignment;
  eligibleMembers: EligibleMember[];
  onReassign: (memberId: string) => void;
}) {
  return (
    <View style={styles.draftRow} testID={`draft-row-${assignment.templateId}`}>
      <View style={styles.draftRowHeader}>
        <Text style={styles.draftTaskTitle}>
          {assignment.templateName ?? assignment.templateId}
        </Text>
        <Badge label={String(assignment.defaultPoints ?? 0)} />
      </View>
      <Text style={styles.draftMeta}>Responsável: {shortMemberLabel(assignment.memberId)}</Text>
      <View style={styles.chipRow}>
        {eligibleMembers.map((member) => (
          <Button
            key={member.id}
            label={shortMemberLabel(member.id)}
            variant={member.id === assignment.memberId ? "primary" : "secondary"}
            testID={`reassign-${assignment.templateId}-${member.id}`}
            onPress={() => onReassign(member.id)}
          />
        ))}
      </View>
    </View>
  );
}

// Tela Semana: grade da casa + fluxo admin de distribuição (Épico 8, P1).
// Real tRPC wiring against tasks.week (persisted grid) and
// tasks.distribute/tasks.assign (admin draft flow). "Drag" from the
// backlog title became tap-to-reassign — no gesture library is installed
// yet (that's the separate Reanimated 3 backlog item), same tradeoff as
// Tela Hoje's swipe becoming tap. End-to-end data flow is unverified here:
// it needs an authenticated session, blocked on the same external OAuth
// setup as Épico 2.
export function WeekScreen({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const weekStart = mondayOfCurrentWeek();
  const utils = trpc.useUtils();
  const [draft, setDraft] = useState<DraftAssignment[] | null>(null);

  const householdQuery = trpc.household.get.useQuery({ householdId });
  const weekQuery = trpc.task.week.useQuery({ householdId, weekStart });
  const membersQuery = trpc.household.members.useQuery({ householdId });

  const distribute = trpc.task.distribute.useMutation({
    onSuccess: (data) => setDraft(data.assignments),
  });
  const assign = trpc.task.assign.useMutation({
    onSuccess: () => {
      setDraft(null);
      utils.task.week.invalidate({ householdId, weekStart });
    },
  });

  const header = (
    <ScreenHeader title="Semana" subtitle={householdQuery.data?.name} action={<HouseholdLink />} />
  );

  if (weekQuery.isPending || membersQuery.isPending) {
    return (
      <View style={styles.flex}>
        {header}
        <EmptyState title={t("loading")} />
      </View>
    );
  }

  if (weekQuery.isError || membersQuery.isError) {
    return (
      <View style={styles.flex}>
        {header}
        <ErrorState title="Não foi possível carregar a semana da casa." />
      </View>
    );
  }

  const eligibleMembers: EligibleMember[] = membersQuery.data
    .filter((member) => member.role !== "VIEWER")
    .map((member) => ({ id: member.id, role: member.role }));

  return (
    <View style={styles.flex}>
      {header}
      <ScrollView style={styles.flex} contentContainerStyle={styles.list} testID="week-screen">
        <Text style={styles.weekRange}>{formatWeekRange(weekStart)}</Text>

        <WeekGrid tasks={weekQuery.data.tasks} />

        <Card>
          <Text style={styles.sectionTitle}>Distribuição da semana (admin)</Text>
          {!draft ? (
            <View style={styles.actionRow}>
              <Button
                label="Gerar distribuição"
                testID="generate-distribution-button"
                onPress={() => distribute.mutate({ householdId, weekStart })}
              />
            </View>
          ) : (
            <>
              {draft.length === 0 ? (
                <EmptyState title="Nenhum template disponível para distribuir" />
              ) : null}
              {draft.map((assignment) => (
                <DraftAssignmentRow
                  key={assignment.templateId}
                  assignment={assignment}
                  eligibleMembers={eligibleMembers}
                  onReassign={(memberId) =>
                    setDraft((current) =>
                      current
                        ? current.map((a) =>
                            a.templateId === assignment.templateId ? { ...a, memberId } : a,
                          )
                        : current,
                    )
                  }
                />
              ))}
              <View style={styles.actionRow}>
                <Button
                  label="Cancelar"
                  variant="secondary"
                  testID="cancel-distribution-button"
                  onPress={() => setDraft(null)}
                />
                <Button
                  label="Confirmar distribuição"
                  testID="confirm-distribution-button"
                  onPress={() =>
                    draft && draft.length > 0
                      ? assign.mutate({
                          householdId,
                          weekStart,
                          assignments: draft.map((a) => ({
                            templateId: a.templateId,
                            memberId: a.memberId,
                          })),
                        })
                      : undefined
                  }
                />
              </View>
            </>
          )}
          {distribute.isError ? (
            <Text style={styles.errorText}>Não foi possível gerar a distribuição.</Text>
          ) : null}
          {assign.isError ? (
            <Text style={styles.errorText}>
              Não foi possível confirmar (talvez você não seja ADMIN).
            </Text>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  weekRange: { fontSize: 16, fontWeight: "700", color: colors.black },
  grid: { gap: spacing.sm },
  memberTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.black,
    marginBottom: spacing.xs,
  },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: colors.black },
  actionRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
  draftRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  draftRowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  draftTaskTitle: { fontSize: 14, fontWeight: "600", color: colors.black },
  draftMeta: { fontSize: 12, color: colors.gray600, marginTop: 2 },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  errorText: { marginTop: spacing.xs, fontSize: 12, color: colors.black },
});
