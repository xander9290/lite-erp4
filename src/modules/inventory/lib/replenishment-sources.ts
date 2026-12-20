import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";

export type ReplenishmentDocument = { id: string; name: string; href: string };
export type ReplenishmentChoice = { id: string; name: string; detail?: string };

/**
 * Open commitments of a module that supplies the rule (Compras), added by its extension of
 * ReplenishmentRule. Inventory never imports that module: the composed rule answers.
 */
export type ReplenishmentSource = {
  key: string;
  label: string;
  /** null: the actor cannot see every commitment; the shortage is shown without this source. */
  coveredQuantity: string | null;
  note?: string;
  /** Drafts never cover demand; creating reuses the oldest instead of adding another. */
  drafts: ReplenishmentDocument[];
  documents: ReplenishmentDocument[];
  create: null | { label: string; choiceLabel: string; choices: ReplenishmentChoice[]; empty: string };
};

export type ReplenishmentRuleData = { id: string; companyId: string; warehouseId: string; productId: string; supplyMethod: string; active: boolean };
export type ReplenishmentSourceContext = {
  tx: Prisma.TransactionClient;
  actor: ModelActor;
  company: { id: string; parentId: string | null };
  rule: ReplenishmentRuleData;
};

type Hooks = {
  replenishmentSources(context: ReplenishmentSourceContext): Promise<ReplenishmentSource[]>;
  replenishmentCreate(source: string, choiceId: string, quantity: string, context: ReplenishmentSourceContext): Promise<{ href: string }>;
};

/** The rule as composed by the installed modules. Its methods are server-only, never remote. */
export async function composedRule(): Promise<Hooks> {
  const { getModuleModel } = await import("@/lib/modules/registry");
  const Rule = getModuleModel("inventory.replenishmentrule")!.entry.declaration.model as unknown as new () => Hooks;
  return new Rule();
}
