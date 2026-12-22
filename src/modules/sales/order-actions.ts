"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { ModelValidationError } from "@/lib/orm/context";
import { prisma } from "@/lib/prisma";
import { priceLists, productPriceList } from "./lib/prices";
import { orderDefaults, productInfo } from "./lib/product-info";
import { creditSummary, quoteLine, warehouseAvailability } from "./lib/quote";

const id = z.string().trim().min(1).max(100);
const lineSchema = z.strictObject({ customerId: id.nullable(), productId: id, packagingId: id.nullable() });
const creditSchema = z.strictObject({ customerId: id, orderId: id.nullable() });
const stockSchema = z.strictObject({ warehouseId: id, productIds: z.array(id).max(50) });

export async function saleLineQuote(input: unknown) {
  try {
    const actor = await requireUser();
    const request = lineSchema.parse(input);
    const data = await prisma.$transaction(tx => quoteLine(tx, actor, request), { isolationLevel: "RepeatableRead" });
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: error instanceof ModelValidationError ? Object.values(error.fieldErrors ?? {})[0] ?? error.message : "No se pudieron consultar los datos del producto. Vuelve a seleccionarlo." };
  }
}

/** Presentation only; null when it is not available. Confirming checks the credit again. */
export async function saleCustomerCredit(input: unknown) {
  try {
    const actor = await requireUser();
    const { customerId, orderId } = creditSchema.parse(input);
    return await prisma.$transaction(tx => creditSummary(tx, actor, customerId, orderId), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

/** Presentation only; null when it is not available. */
export async function saleAvailability(input: unknown) {
  try {
    const actor = await requireUser();
    const { warehouseId, productIds } = stockSchema.parse(input);
    return await prisma.$transaction(tx => warehouseAvailability(tx, actor, warehouseId, productIds), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

/** Attendant, branch and warehouses that deliver sales; null when it is not available. */
export async function saleOrderDefaults() {
  try {
    const actor = await requireUser();
    return await prisma.$transaction(tx => orderDefaults(tx, actor), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

const pricesSchema = z.array(z.strictObject({ productId: id, packagingId: id.nullable() })).max(50);

/** Prices offered for each line, in the order received; null when prices cannot be read. */
export async function salePriceLists(input: unknown) {
  try {
    const actor = await requireUser();
    const lines = pricesSchema.parse(input);
    return await prisma.$transaction(tx => priceLists(tx, actor, lines), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

/** Prices captured for a product, for its own form; null without access to Ventas prices. */
export async function saleProductPrices(productId: unknown) {
  try {
    const actor = await requireUser();
    const product = id.parse(productId);
    return await prisma.$transaction(tx => productPriceList(tx, actor, product), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

const infoSchema = z.strictObject({ warehouseId: id, productId: id, packagingId: id.nullable() });

/** Stock and prices of the product of a line. */
export async function saleProductInfo(input: unknown) {
  try {
    const actor = await requireUser();
    const request = infoSchema.parse(input);
    return await prisma.$transaction(tx => productInfo(tx, actor, request), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}
