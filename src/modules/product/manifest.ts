import { Product } from "./models/product";
import { Category } from "./models/category";
import { Uom } from "./models/uom";
import { Packaging } from "./models/packaging";
import { Tax } from "./models/tax";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "product",
  name: "Productos",
  icon: "blocks",
  models: {
    uom: { model: Uom, views: { form: () => import("./views/UomForm") } },

    category: {
      model: Category,
      views: { form: () => import("./views/CategoryForm") },
    },

    product: {
      model: Product,
      list: {
        fields: [
          "image",
          "sku",
          "name",
          "barcode",
          "type",
          "categoryId",
          "uomId",
          "canPurchase",
          "canSell",
          "active",
        ],
      },
      view: "card",
      views: { form: () => import("./views/ProductForm"), card: () => import("./views/ProductCard"), list: true },
      // Pestañas de ProductForm que Ajustes → Grupos → Páginas puede ocultar (sólo presentación).
      pages: {
        productInfo: {
          details: "Descripción",
          purchase: "Compra",
          sale: "Venta",
          packagings: "Empaques",
        },
      },
    },

    packaging: Packaging,

    tax: { model: Tax, views: { form: () => import("./views/TaxForm") } },
  },
  groups: {
    admin: "Administrador",
    auxiliar: "Auxiliar",
    read: "Consulta",
  },
  access: [
    { group: "admin", models: ["uom", "category", "product", "packaging", "tax"], perms: "crud" },
    { group: "auxiliar", models: ["uom", "category", "product", "packaging"], perms: "cru" },
    { group: "read", models: ["uom", "category", "product", "packaging"], perms: "r" },
    // Definir impuestos es exclusivo de Administrador; los demás los consultan y asignan.
    { group: "auxiliar", models: ["tax"], perms: "r" },
    { group: "read", models: ["tax"], perms: "r" },
  ],
  menu: {
    Productos: "product",
    Configuración: {
      "Unidades de medida": "uom",
      Categorías: "category",
      Impuestos: "tax",
    },
  },
});
