"use client";

import { Inserter } from "@/components/ui/form/insertions/Insertions";
import ProductPriceList from "./ProductPriceList";

/** Ventas adds its prices to the page «Venta» of the product; Productos does not know about them. */
export default function ProductPrices() {
  return <Inserter target="page:productInfo/sale" position="inside"><ProductPriceList /></Inserter>;
}
