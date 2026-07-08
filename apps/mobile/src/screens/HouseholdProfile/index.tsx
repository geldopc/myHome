import { Badge, Button, Card, colors, EmptyState, ErrorState, ListItem, spacing } from "@myhome/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { shortMemberLabel } from "../../lib/memberLabel";
import { trpc } from "../../lib/trpc";

type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";

const ROLES: MemberRole[] = ["ADMIN", "MEMBER", "TREASURER", "VIEWER"];

const ROLE_LABEL: Record<MemberRole, string> = {
  ADMIN: "Admin",
  MEMBER: "Membro",
  TREASURER: "Tesoureiro",
  VIEWER: "Visualizador",
};

function MemberRow({
  memberId,
  role,
  expanded,
  onToggle,
  onChangeRole,
}: {
  memberId: string;
  role: MemberRole;
  expanded: boolean;
  onToggle: () => void;
  onChangeRole: (role: MemberRole) => void;
}) {
  return (
    <Card>
      <ListItem
        title={shortMemberLabel(memberId)}
        right={<Badge label={ROLE_LABEL[role]} />}
        onPress={onToggle}
        testID={`member-row-${memberId}`}
      />
      {expanded ? (
        <View style={styles.chipRow}>
          {ROLES.map((candidate) => (
            <Button
              key={candidate}
              label={ROLE_LABEL[candidate]}
              variant={candidate === role ? "primary" : "secondary"}
              testID={`set-role-${memberId}-${candidate}`}
              onPress={() => onChangeRole(candidate)}
            />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// Tela Casa/Perfil: membros, papéis, código de convite, templates (Épico
// 8, P1). Real tRPC wiring against household.get/members/updateMemberRole/
// rotateInviteCode and taskTemplate.list/create/delete. Per user decision,
// "QR rotativo" became a plain-text invite code + a rotate button — no QR
// rendering library is installed yet, and this keeps the code copyable
// without adding a new dependency. The client always shows every action
// (role change, rotate, template create/delete) and lets the server 403
// non-ADMIN callers, same pattern as the other Épico 8 screens, since
// there's no session to read the acting member's role from client-side.
export function HouseholdProfileScreen({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const utils = trpc.useUtils();
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [templatePoints, setTemplatePoints] = useState("");

  const householdQuery = trpc.household.get.useQuery({ householdId });
  const membersQuery = trpc.household.members.useQuery({ householdId });
  const templatesQuery = trpc.taskTemplate.list.useQuery({ householdId });

  const rotateInviteCode = trpc.household.rotateInviteCode.useMutation({
    onSuccess: () => utils.household.get.invalidate({ householdId }),
  });
  const updateMemberRole = trpc.household.updateMemberRole.useMutation({
    onSuccess: () => utils.household.members.invalidate({ householdId }),
  });
  const createTemplate = trpc.taskTemplate.create.useMutation({
    onSuccess: () => {
      setTemplateName("");
      setTemplatePoints("");
      utils.taskTemplate.list.invalidate({ householdId });
    },
  });
  const deleteTemplate = trpc.taskTemplate.delete.useMutation({
    onSuccess: () => utils.taskTemplate.list.invalidate({ householdId }),
  });

  if (householdQuery.isPending || membersQuery.isPending || templatesQuery.isPending) {
    return <EmptyState title={t("loading")} />;
  }

  if (householdQuery.isError || membersQuery.isError || templatesQuery.isError) {
    return <ErrorState title="Não foi possível carregar a casa." />;
  }

  const household = householdQuery.data;

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.list}
      testID="household-profile-screen"
    >
      <Card>
        <Text style={styles.householdName}>{household.name}</Text>
        <Text style={styles.sectionTitle}>Código de convite</Text>
        <Text style={styles.inviteCode} testID="invite-code">
          {household.inviteCode}
        </Text>
        <View style={styles.actionRow}>
          <Button
            label="Gerar novo código"
            variant="secondary"
            testID="rotate-invite-code-button"
            onPress={() => rotateInviteCode.mutate({ householdId })}
          />
        </View>
        {rotateInviteCode.isError ? (
          <Text style={styles.errorText}>
            Não foi possível gerar um novo código (talvez você não seja ADMIN).
          </Text>
        ) : null}
      </Card>

      <Text style={styles.sectionTitle}>Membros</Text>
      {membersQuery.data.map((member) => (
        <MemberRow
          key={member.id}
          memberId={member.id}
          role={member.role}
          expanded={expandedMemberId === member.id}
          onToggle={() =>
            setExpandedMemberId((current) => (current === member.id ? null : member.id))
          }
          onChangeRole={(role) =>
            updateMemberRole.mutate({ householdId, memberId: member.id, role })
          }
        />
      ))}
      {updateMemberRole.isError ? (
        <Text style={styles.errorText}>
          Não foi possível alterar o papel (talvez você não seja ADMIN).
        </Text>
      ) : null}

      <Text style={styles.sectionTitle}>Templates de tarefas</Text>
      <Card>
        <TextInput
          testID="template-name-input"
          style={styles.input}
          placeholder="Nome da tarefa"
          value={templateName}
          onChangeText={setTemplateName}
        />
        <TextInput
          testID="template-points-input"
          style={styles.input}
          keyboardType="numeric"
          placeholder="Pontos"
          value={templatePoints}
          onChangeText={setTemplatePoints}
        />
        <View style={styles.actionRow}>
          <Button
            label="Criar template"
            testID="create-template-button"
            onPress={() => {
              const points = Number.parseInt(templatePoints, 10);
              if (templateName.trim().length > 0 && Number.isFinite(points) && points > 0) {
                createTemplate.mutate({
                  householdId,
                  name: templateName.trim(),
                  defaultPoints: points,
                });
              }
            }}
          />
        </View>
        {createTemplate.isError ? (
          <Text style={styles.errorText}>Não foi possível criar (talvez você não seja ADMIN).</Text>
        ) : null}
      </Card>
      {templatesQuery.data.length === 0 ? <EmptyState title="Nenhum template ainda" /> : null}
      {templatesQuery.data.map((template) => (
        <Card key={template.id}>
          <ListItem
            title={template.name}
            subtitle={template.householdId === null ? "Global" : undefined}
            right={<Badge label={String(template.defaultPoints)} />}
          />
          {template.householdId !== null ? (
            <View style={styles.actionRow}>
              <Button
                label="Apagar"
                variant="secondary"
                testID={`delete-template-${template.id}`}
                onPress={() => deleteTemplate.mutate({ templateId: template.id })}
              />
            </View>
          ) : null}
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  householdName: { fontSize: 20, fontWeight: "700", color: colors.black },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.black,
    marginTop: spacing.sm,
  },
  inviteCode: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.black,
    letterSpacing: 4,
    marginTop: spacing.xs,
  },
  actionRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 8,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  errorText: { marginTop: spacing.xs, fontSize: 12, color: colors.black },
});
