import "server-only";
import type { ActionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";

/** Whoever posts stock from another module needs the same Inventory permissions as posting it here. */
export async function authorizePosting(context: ActionContext) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  for (const model of ["inventory.operation", "inventory.operationline"]) for (const permission of ["create", "write"] as const) await authorizeModel(context.tx, context.actor, model, permission);
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.operation", "inventory.operationline"]) if (Object.values(policies.fieldAccess[model] ?? {}).some(field => field.noRead || field.noWrite)) throw new AccessError("DENIED");
}
