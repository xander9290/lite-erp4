BEGIN;

-- Condiciones de pago capturadas por contacto y su copia en la orden: tablas nuevas, sin modificar datos existentes.
-- CreateTable
CREATE TABLE "directory_commercialtermline" (
    "id" TEXT NOT NULL,
    "term_id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 0,
    "discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(200),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "directory_commercialtermline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "directory_commercialtermline_term_id_idx" ON "directory_commercialtermline"("term_id");

-- CreateIndex
CREATE INDEX "directory_commercialtermline_create_by_idx" ON "directory_commercialtermline"("create_by");

-- AddForeignKey
ALTER TABLE "directory_commercialtermline" ADD CONSTRAINT "directory_commercialtermline_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "directory_commercialterm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "directory_commercialtermline" ADD CONSTRAINT "directory_commercialtermline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "purchase_orderterm" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 0,
    "discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "due_date" DATE,
    "saving" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(200),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_orderterm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "purchase_orderterm_order_id_idx" ON "purchase_orderterm"("order_id");

-- CreateIndex
CREATE INDEX "purchase_orderterm_create_by_idx" ON "purchase_orderterm"("create_by");

-- AddForeignKey
ALTER TABLE "purchase_orderterm" ADD CONSTRAINT "purchase_orderterm_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderterm" ADD CONSTRAINT "purchase_orderterm_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
