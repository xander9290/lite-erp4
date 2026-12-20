import "server-only";
import { extendModel } from "@/lib/modules/extend";
import { ReplenishmentRule } from "@/modules/inventory/models/replenishmentrule";
import type { ReplenishmentSourceContext } from "@/modules/inventory/lib/replenishment-sources";
import { createPurchaseDraft, purchaseSource } from "../lib/replenishment";

/** What is already ordered covers the suggestion; a purchase rule can prepare the order. */
export const PurchaseReplenishment = extendModel(ReplenishmentRule, Base => class extends Base {
  async replenishmentSources(context: ReplenishmentSourceContext) {
    return [...await super.replenishmentSources(context), await purchaseSource(context)];
  }
  async replenishmentCreate(source: string, choiceId: string, quantity: string, context: ReplenishmentSourceContext) {
    return source === "purchase" ? createPurchaseDraft(context, choiceId, quantity) : super.replenishmentCreate(source, choiceId, quantity, context);
  }
});
