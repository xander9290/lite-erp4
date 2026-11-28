import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "../orm/context";
import type { CompanySessionState } from "./types";

/** Lazy module resolution keeps authentication and the ORM independent of Company models. */
export async function companySession(tx: Prisma.TransactionClient, userId: string, selectedId?: string | null): Promise<CompanySessionState> {
  const { registeredModules } = await import("../modules/installed");
  const providers = registeredModules.filter(module => module.companyContext);
  if (providers.length > 1) throw new Error("Sólo un módulo puede aportar el contexto de empresa.");
  if (!providers.length) return { company: null, choices: [] };
  const { default: provider } = await providers[0].companyContext!();
  return provider.resolve(tx, userId, selectedId);
}

export async function actorCompany(tx: Prisma.TransactionClient, actor: ModelActor) {
  return (await companySession(tx, actor.id, actor.company?.id)).company;
}
