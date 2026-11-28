-- Company user assignments. Prepared for review; not applied by this task.
BEGIN;
-- CreateTable
CREATE TABLE "company_core_user" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_core_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_core_user_company_ids_rel" (
    "source_id" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,

    CONSTRAINT "company_core_user_company_ids_rel_pkey" PRIMARY KEY ("source_id","target_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "company_core_user_record_id_key" ON "company_core_user"("record_id");

-- CreateIndex
CREATE INDEX "company_core_user_create_by_idx" ON "company_core_user"("create_by");

-- CreateIndex
CREATE INDEX "company_core_user_company_ids_rel_target_id_idx" ON "company_core_user_company_ids_rel"("target_id");

-- AddForeignKey
ALTER TABLE "company_core_user" ADD CONSTRAINT "company_core_user_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_core_user" ADD CONSTRAINT "company_core_user_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_core_user_company_ids_rel" ADD CONSTRAINT "company_core_user_company_ids_rel_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "company_core_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_core_user_company_ids_rel" ADD CONSTRAINT "company_core_user_company_ids_rel_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
