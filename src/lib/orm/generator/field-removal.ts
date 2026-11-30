import "server-only";
import { maskPrisma, prismaBlocks } from "./prisma-source";

export type ReviewedFieldRemoval = { model: string; field: string };

/** Manual source preparation only: one unindexed scalar, with no unrelated evolution. */
export function reviewedFieldRemoval(previous: string, next: string, removal: ReviewedFieldRemoval) {
  const { model, field } = removal;
  if (!/^[A-Z][A-Za-z0-9]*$/.test(model) || !/^[a-z][A-Za-z0-9]*$/.test(field)
    || ["id", "createBy", "createdAt", "updatedAt", "recordId"].includes(field)) {
    throw new Error("La retirada requiere un modelo y un campo de negocio válidos.");
  }
  const blocks = prismaBlocks(previous);
  const owner = blocks.find(block => block.kind === "model" && block.name === model);
  if (!owner) throw new Error(`No existe el modelo instalado ${model}.`);
  const lines = owner.body.split("\n");
  const index = lines.findIndex(line => new RegExp(`^\\s*${field}\\s+`).test(line));
  const declaration = index < 0 ? null : new RegExp(`^\\s*${field}\\s+(\\w+)\\??(?:\\s+(.*))?\\s*$`).exec(lines[index]);
  if (!declaration || /@(id|unique|relation|updatedAt)\b/.test(maskPrisma(declaration[2] ?? ""))) {
    throw new Error("Sólo se puede retirar un escalar sin índices ni relaciones.");
  }
  const type = declaration[1];
  const enumBlock = blocks.find(block => block.kind === "enum" && block.name === type);
  if (!enumBlock && !["String", "Int", "Boolean", "DateTime", "Float", "Decimal", "BigInt", "Bytes", "Json"].includes(type)) {
    throw new Error("La retirada no admite relaciones ni tipos compuestos.");
  }
  if (lines.some((line, i) => i !== index && new RegExp(`\\b${field}\\b`).test(maskPrisma(line)))) {
    throw new Error("El campo participa en otra declaración; requiere una revisión específica.");
  }
  lines.splice(index, 1);
  const open = owner.start + previous.slice(owner.start, owner.end).indexOf("{");
  let expected = previous.slice(0, open + 1) + lines.join("\n") + previous.slice(owner.end - 1);
  let retiredEnum: string | undefined;
  if (enumBlock && !prismaBlocks(next).some(block => block.name === type)) {
    const remainingEnum = prismaBlocks(expected).find(block => block.kind === "enum" && block.name === type)!;
    expected = expected.slice(0, remainingEnum.start) + expected.slice(remainingEnum.end);
    if (new RegExp(`\\b${type}\\b`).test(maskPrisma(expected))) throw new Error("El enum aún tiene consumidores.");
    retiredEnum = mappedName(enumBlock.body, type);
  }
  const normalize = (source: string) => source.replace(/\r\n/g, "\n").split("\n").map(line => line.trim()).filter(Boolean).join("\n");
  if (normalize(expected) !== normalize(next)) throw new Error("La propuesta debe retirar sólo el campo indicado y su enum sin uso, sin otros cambios.");
  const table = mappedName(owner.body, model);
  const column = /@map\("([^"\\]+)"\)/.exec(declaration[2] ?? "")?.[1] ?? field;
  const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const sql = `ALTER TABLE ${quote(table)} DROP COLUMN ${quote(column)};${retiredEnum ? `\nDROP TYPE ${quote(retiredEnum)};` : ""}`;
  return { table, column, retiredEnum, sql };
}

function mappedName(body: string, fallback: string) {
  return /@@map\("([^"\\]+)"\)/.exec(body)?.[1] ?? fallback;
}

/** Exact Prisma diff only: the source exception never permits arbitrary destructive SQL. */
export function assertReviewedFieldRemovalSQL(sql: string, expected: string) {
  const normalize = (source: string) => source.replace(/^\s*--[^\n]*(?:\n|$)/gm, "").trim().replace(/\s+/g, " ");
  if (normalize(sql) !== normalize(expected)) throw new Error("El SQL contiene cambios ajenos a la retirada revisada del campo.");
}
