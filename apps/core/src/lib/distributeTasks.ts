export type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";

export type DistributableMember = { memberId: string; role: MemberRole };
export type DistributableTemplate = { templateId: string; defaultPoints: number };
export type Assignment = { templateId: string; memberId: string };

export class NoEligibleMembersError extends Error {
  constructor() {
    super("Household has no eligible (non-VIEWER) members to assign tasks to");
    this.name = "NoEligibleMembersError";
  }
}

// Algoritmo round-robin balanceado por carga de pontos da semana (Épico 5,
// P1). Templates are assigned heaviest-points-first (LPT scheduling) to
// whichever eligible member currently holds the lowest cumulative point
// total — this keeps every member's weekly load close to even instead of
// just cycling blindly. Ties fall back to the members' original relative
// order (Map preserves insertion order), which gives round-robin behavior
// whenever loads are equal. VIEWER members are never assigned.
export function distributeTasks(
  members: DistributableMember[],
  templates: DistributableTemplate[],
): Assignment[] {
  const eligible = members.filter((m) => m.role !== "VIEWER");

  if (templates.length === 0) {
    return [];
  }
  if (eligible.length === 0) {
    throw new NoEligibleMembersError();
  }

  const load = new Map<string, number>(eligible.map((m) => [m.memberId, 0]));
  const sortedTemplates = [...templates].sort((a, b) => b.defaultPoints - a.defaultPoints);

  const assignments: Assignment[] = [];
  for (const template of sortedTemplates) {
    const [chosenMemberId] = [...load.entries()].reduce((lowest, current) =>
      current[1] < lowest[1] ? current : lowest,
    );
    assignments.push({ templateId: template.templateId, memberId: chosenMemberId });
    load.set(chosenMemberId, (load.get(chosenMemberId) ?? 0) + template.defaultPoints);
  }

  return assignments;
}
