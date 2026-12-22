import salesModule from "./sales/manifest";
import invoicingModule from "./invoicing/manifest";
import purchaseModule from "./purchase/manifest";
import productModule from "./product/manifest";
import inventoryModule from "./inventory/manifest";
import companyModule from "./company/manifest";
import directoryModule from "./directory/manifest";
import ubicacionesModule from "./ubicaciones/manifest";



import "server-only";
import type { ModuleDefinition } from "@/lib/modules/define";

/**
 * Declared modules (src/modules/<id>/manifest.ts). Explicit imports keep the set
 * reviewable and avoid filesystem discovery at runtime. create:module registers an
 * empty skeleton; add its models and run orm:sync before opening it. orm:sync also
 * registers hand-created modules after synchronizing their schema and Prisma Client.
 */
export const modules: readonly ModuleDefinition[] = [
  
    ubicacionesModule,
    directoryModule,
  
    companyModule,
  
    inventoryModule,
  
    productModule,

    purchaseModule,
    salesModule,
    invoicingModule,
  ];
