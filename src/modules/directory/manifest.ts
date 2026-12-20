import { PartnerPhones } from "./models/partnerphones";
import { PartnerEmails } from "./models/partneremails";
import { BusinessActivity } from "./models/businessactivity";
import { PartnerTags } from "./models/partnertags";
import { CommercialTerm } from "./models/commercialterm";
import { CommercialTermLine } from "./models/commercialtermline";
import { PartnerPayment } from "./models/partnerpayment";
import { PaymentTerm } from "./models/paymentterm";
import { Partner } from "./models/partner";
import "server-only";
import { defineModule } from "@/lib/modules/define";
import { UserDirectory } from "./models/user";

const termFields = [
  "supplierPaymentTermId",
  "supplierCreditDays",
  "supplierCreditLimit",
  "supplierDiscount",
  "minimumOrder",
  "leadDays",
  "customerPaymentTermId",
  "customerCreditDays",
  "customerCreditLimit",
  "customerDiscount",
  "creditSuspended",
  "suspendReason",
];

const contactViews = {
  form: () => import("./views/PartnerForm"),
  card: () => import("./views/PartnerCard"),
  list: true,
  modal: () => import("./views/PartnerModal"),
} as const;

export default defineModule({
  id: "directory",
  name: "Directorio",
  icon: "notebook",
  depends: ["ubicaciones"],
  extends: {
    "core.user": {
      model: UserDirectory,
      insertions: {
        form: () => import("./views/UserDirectoryForm"),
      },
    },
  },
  models: {
    partner: {
      model: Partner,
      list: {
        fields: [
          "image",
          "name",
          "phones",
          "street",
          "streetNumber",
          "vat",
          "provinceId",
          "countyId",
        ],
      },
      defaultScreen: "contacts",
      screens: {
        contacts: {
          label: "Contactos",
          view: "card",
          domain: (d) => d.eq("type", "contact"),
          defaults: { type: "contact" },
          views: contactViews,
        },
        // Un contacto con ambos perfiles aparece en las dos.
        customers: {
          label: "Clientes",
          view: "card",
          domain: (d) => d.all(d.eq("type", "contact"), d.eq("isCustomer", true)),
          defaults: { type: "contact", isCustomer: true },
          views: contactViews,
        },
        suppliers: {
          label: "Proveedores",
          view: "card",
          domain: (d) => d.all(d.eq("type", "contact"), d.eq("isSupplier", true)),
          defaults: { type: "contact", isSupplier: true },
          views: contactViews,
        },
        addresses: {
          label: "Direcciones",
          view: "list",
          domain: (d) => d.in("type", ["delivery", "invoice"]),
          defaults: { type: "delivery" },
          views: {
            list: true,
            form: () => import("./views/PartnerForm"),
            modal: () => import("./views/PartnerModal"),
          },
        },
      },
      // Pestañas de PartnerForm que Ajustes → Grupos → Páginas puede ocultar (sólo presentación).
      pages: {
        additionalInfo: {
          otherAddresses: "Otras direcciones",
          salesPurchase: "Venta y compra",
          otherInfo: "Otra información",
          emails: "Correos adicionales",
          phones: "Teléfonos adicionales",
        },
      },
    },

    partnertags: PartnerTags,

    businessactivity: {
      model: BusinessActivity,
      views: { form: () => import("./views/BusinessactivityForm") },
    },

    partnerpayment: PartnerPayment,

    paymentterm: {
      model: PaymentTerm,
      views: { form: () => import("./views/PaymenttermForm") },
    },

    // Sin menú, permisos ni uso: se conservan hasta retirar sus tablas.
    commercialterm: CommercialTerm,
    commercialtermline: CommercialTermLine,

    partneremails: PartnerEmails,

    partnerphones: PartnerPhones,
  },
  menu: {
    Catálogos: {
      Clientes: { model: "partner", screen: "customers" },
      Proveedores: { model: "partner", screen: "suppliers" },
      Contactos: {
        model: "partner",
        screen: "contacts",
      },
      Direcciones: { model: "partner", screen: "addresses" },
    },
    Configuración: {
      Etiquetas: "partnertags",
      "Actividad empresarial": "businessactivity",
      "Términos de pago": "paymentterm",
    },
  },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    {
      group: "admin",
      models: [
        "partner",
        "businessactivity",
        "partnertags",
        "partneremails",
        "partnerphones",
      ],
      perms: "crud",
      import: true,
      export: true,
    },
    {
      group: "auxiliar",
      models: [
        "partner",
        "businessactivity",
        "partnertags",
        "partneremails",
        "partnerphones",
      ],
      perms: "cru",
    },
    {
      group: "read",
      models: [
        "partner",
        "businessactivity",
        "partnertags",
        "partneremails",
        "partnerphones",
      ],
      perms: "r",
    },
    { group: "admin", models: ["partnerpayment", "paymentterm"], perms: "crud" },
    { group: "auxiliar", models: ["partnerpayment", "paymentterm"], perms: "r" },
    { group: "read", models: ["partnerpayment", "paymentterm"], perms: "r" },
  ],
  // Crédito y descuentos: sólo Administrador los cambia y Consulta no los ve.
  fieldPolicies: [
    { group: "auxiliar", model: "partner", fields: termFields, noWrite: true },
    { group: "read", model: "partner", fields: termFields, noRead: true },
    { group: "read", model: "partnerpayment", fields: ["profile", "name", "days", "discount", "notes"], noRead: true },
  ],
});
