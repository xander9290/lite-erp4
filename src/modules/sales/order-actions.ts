"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { ModelValidationError } from "@/lib/orm/context";
import { prisma } from "@/lib/prisma";
import { orderPrices, productPriceTable, savePriceTable } from "./lib/prices";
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

const pricesSchema = z.strictObject({ customerId: id.nullable(), productIds: z.array(id).max(50) });

/** Prices of the products of an order and the customer's list; null when prices cannot be read. */
export async function saleOrderPrices(input: unknown) {
  try {
    const actor = await requireUser();
    const { customerId, productIds } = pricesSchema.parse(input);
    return await prisma.$transaction(tx => orderPrices(tx, actor, customerId, productIds), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

/** Prices captured for a product, for its own form; null without access to Ventas prices. */
export async function saleProductPrices(productId: unknown) {
  try {
    const actor = await requireUser();
    const product = id.parse(productId);
    return await prisma.$transaction(tx => productPriceTable(tx, actor, product), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}

const decimal = z.string().trim().min(1).max(40);
const rowsSchema = z.array(z.strictObject({ pricelistId: id, minQuantity: decimal, price: decimal })).max(200);
const tableSchema = z.strictObject({ productId: id, shown: rowsSchema, rows: rowsSchema });

/** Replaces the prices of a product, all or nothing. */
export async function saveSaleProductPrices(input: unknown) {
  try {
    const actor = await requireUser();
    const { productId, shown, rows } = tableSchema.parse(input);
    await prisma.$transaction(tx => savePriceTable(tx, actor, productId, shown, rows), { isolationLevel: "Serializable", timeout: 15000 });
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: error instanceof ModelValidationError ? Object.values(error.fieldErrors ?? {})[0] ?? error.message : "No se pudieron guardar los precios. No se cambió ninguno; intenta de nuevo." };
  }
}

const infoSchema = z.strictObject({ warehouseId: id, productId: id });

/** Stock and prices of the product of a line. */
export async function saleProductInfo(input: unknown) {
  try {
    const actor = await requireUser();
    const request = infoSchema.parse(input);
    return await prisma.$transaction(tx => productInfo(tx, actor, request), { isolationLevel: "RepeatableRead" });
  } catch { return null; }
}
