import { describe, expect, it } from "vitest";
import {
  type DistributableMember,
  type DistributableTemplate,
  distributeTasks,
  NoEligibleMembersError,
} from "../src/lib/distributeTasks.js";

function member(
  memberId: string,
  role: DistributableMember["role"] = "MEMBER",
): DistributableMember {
  return { memberId, role };
}

function template(templateId: string, defaultPoints: number): DistributableTemplate {
  return { templateId, defaultPoints };
}

function totalsByMember(
  members: DistributableMember[],
  templates: DistributableTemplate[],
  assignments: ReturnType<typeof distributeTasks>,
): Map<string, number> {
  const pointsByTemplate = new Map(templates.map((t) => [t.templateId, t.defaultPoints]));
  const totals = new Map<string, number>(members.map((m) => [m.memberId, 0]));
  for (const assignment of assignments) {
    const points = pointsByTemplate.get(assignment.templateId) ?? 0;
    totals.set(assignment.memberId, (totals.get(assignment.memberId) ?? 0) + points);
  }
  return totals;
}

// Unit tests do algoritmo (Épico 5, P1) — casas com 2, 4 e 7 moradores;
// VIEWERs excluídos.
describe("distributeTasks", () => {
  it("assigns every template exactly once", () => {
    const members = [member("m1"), member("m2")];
    const templates = [
      template("t1", 10),
      template("t2", 5),
      template("t3", 20),
      template("t4", 5),
    ];

    const assignments = distributeTasks(members, templates);

    expect(assignments).toHaveLength(templates.length);
    expect(new Set(assignments.map((a) => a.templateId))).toEqual(
      new Set(templates.map((t) => t.templateId)),
    );
  });

  it("balances point load across a 2-member household", () => {
    const members = [member("m1"), member("m2")];
    const templates = [template("t1", 20), template("t2", 10), template("t3", 10)];

    const assignments = distributeTasks(members, templates);
    const totals = totalsByMember(members, templates, assignments);

    // Heaviest (20) goes to whichever member is picked first when tied;
    // the two 10s should land on the other member to balance to 20/20.
    const values = [...totals.values()].sort((a, b) => a - b);
    expect(values).toEqual([20, 20]);
  });

  it("balances point load across a 4-member household", () => {
    const members = [member("m1"), member("m2"), member("m3"), member("m4")];
    const templates = [
      template("t1", 15),
      template("t2", 15),
      template("t3", 15),
      template("t4", 15),
      template("t5", 5),
      template("t6", 5),
      template("t7", 5),
      template("t8", 5),
    ];

    const assignments = distributeTasks(members, templates);
    const totals = totalsByMember(members, templates, assignments);

    expect([...totals.values()].every((v) => v === 20)).toBe(true);
  });

  it("handles a 7-member household with fewer templates than members", () => {
    const members = Array.from({ length: 7 }, (_, i) => member(`m${i + 1}`));
    const templates = [template("t1", 10), template("t2", 8), template("t3", 6)];

    const assignments = distributeTasks(members, templates);

    expect(assignments).toHaveLength(3);
    const assignedMemberIds = new Set(assignments.map((a) => a.memberId));
    expect(assignedMemberIds.size).toBe(3);
    for (const memberId of assignedMemberIds) {
      expect(members.some((m) => m.memberId === memberId)).toBe(true);
    }
  });

  it("never assigns tasks to VIEWER members", () => {
    const members = [
      member("admin1", "ADMIN"),
      member("viewer1", "VIEWER"),
      member("member1", "MEMBER"),
    ];
    const templates = [
      template("t1", 10),
      template("t2", 10),
      template("t3", 10),
      template("t4", 10),
    ];

    const assignments = distributeTasks(members, templates);

    expect(assignments.every((a) => a.memberId !== "viewer1")).toBe(true);
    expect(new Set(assignments.map((a) => a.memberId))).toEqual(new Set(["admin1", "member1"]));
  });

  it("throws NoEligibleMembersError when every member is a VIEWER", () => {
    const members = [member("v1", "VIEWER"), member("v2", "VIEWER")];
    const templates = [template("t1", 10)];

    expect(() => distributeTasks(members, templates)).toThrow(NoEligibleMembersError);
  });

  it("returns an empty array when there are no templates, even with no eligible members", () => {
    const members = [member("v1", "VIEWER")];
    const assignments = distributeTasks(members, []);
    expect(assignments).toEqual([]);
  });
});
