import { prisma } from "../src/lib/prisma.js";

// Seed de TaskTemplates globais pré-definidos (Épico 4, P1). Global templates
// have householdId = null (see the schema comment on TaskTemplate) and are
// available to every household as a starting point, separate from the
// per-house templates created via tasks.templates.* (CRUD, not built yet).
const GLOBAL_TASK_TEMPLATES: Array<{ name: string; defaultPoints: number }> = [
  { name: "Lavar louça", defaultPoints: 10 },
  { name: "Tirar o lixo", defaultPoints: 5 },
  { name: "Limpar banheiro", defaultPoints: 20 },
  { name: "Passar pano no chão", defaultPoints: 15 },
  { name: "Aspirar ou varrer a casa", defaultPoints: 15 },
  { name: "Lavar roupa", defaultPoints: 10 },
  { name: "Passar roupa", defaultPoints: 10 },
  { name: "Organizar a sala", defaultPoints: 5 },
  { name: "Regar plantas", defaultPoints: 5 },
  { name: "Limpar a cozinha", defaultPoints: 15 },
];

async function main() {
  for (const template of GLOBAL_TASK_TEMPLATES) {
    const existing = await prisma.taskTemplate.findFirst({
      where: { householdId: null, name: template.name },
    });
    if (existing) {
      continue;
    }
    await prisma.taskTemplate.create({
      data: { householdId: null, name: template.name, defaultPoints: template.defaultPoints },
    });
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    // biome-ignore lint/suspicious/noConsole: seed script failure must be visible on stderr
    console.error(error);
    process.exit(1);
  });
