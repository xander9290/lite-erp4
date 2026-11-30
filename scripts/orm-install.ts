import { relative } from "node:path";
import { loadAppGenerationProfile } from "../src/lib/orm/generator/profile";
import { installModels } from "../src/lib/orm/generator/install";
import type { ReviewedFieldRemoval } from "../src/lib/orm/generator/field-removal";

async function main() {
  const [id, ...args] = process.argv.slice(2);
  const flags: string[] = [];
  let removal: ReviewedFieldRemoval | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== "--remove-field") { flags.push(args[i]); continue; }
    const match = /^([A-Z][A-Za-z0-9]*)\.([a-z][A-Za-z0-9]*)$/.exec(args[++i] ?? "");
    if (!match || removal) throw new Error("Usa --remove-field Modelo.campo una sola vez.");
    removal = { model: match[1], field: match[2] };
  }
  if (!id || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id) || new Set(flags).size !== flags.length || flags.some(flag => !["--write", "--update"].includes(flag))) throw new Error("Uso: npm run orm:install -- id [--update [--remove-field Modelo.campo]] [--write]. Sin --write sólo revisa el plan.");
  const root = process.cwd();
  const profile = await loadAppGenerationProfile(root, id);
  if (!profile) throw new Error("No existe una aplicación con orm.config.ts. Los ejemplos no se instalan.");
  const plan = await installModels(root, profile, flags.includes("--write"), flags.includes("--update"), false, undefined, removal);
  console.log(`${id}: ${plan.changes.length ? flags.includes("--write") ? "esquema incorporado a Prisma" : "plan de instalación" : "esquema ya instalado sin cambios"}.`);
  for (const change of plan.changes) console.log(`  ${relative(root, change.path)}`);
  if (plan.changes.length) console.log(plan.sql);
  console.log("No se ejecutó SQL ni se regeneró Prisma Client. La instalación del esquema no activa la persistencia de las vistas.");
  if (removal) console.log("Retirada de campo: prepara una migración nueva, revisa el SQL y los datos afectados antes de aprobar su aplicación por el flujo manual. orm:sync no aplica retiradas.");
  else if (flags.includes("--write")) console.log(`Siguiente paso: npm run orm:sync -- ${id} para el flujo guiado con revisión de SQL; o continúa con la migración manual usando --create-only.`);
}
main().catch(error => { console.error(error instanceof Error ? error.message : "No se pudo instalar el esquema."); process.exitCode = 1; });
