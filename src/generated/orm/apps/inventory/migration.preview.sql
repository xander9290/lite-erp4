-- Review only. Not an applied migration.
-- CreateIndex
CREATE INDEX "inventory_operation_branch_transfer_key_idx" ON "inventory_operation"("branch_transfer_key");

-- CreateIndex
CREATE INDEX "inventory_operationline_branch_transfer_line_key_idx" ON "inventory_operationline"("branch_transfer_line_key");

-- CreateIndex
CREATE INDEX "inventory_movement_branch_transfer_key_idx" ON "inventory_movement"("branch_transfer_key");

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_branch_transfer_key_fkey" FOREIGN KEY ("branch_transfer_key") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_branch_transfer_line_key_fkey" FOREIGN KEY ("branch_transfer_line_key") REFERENCES "inventory_branchtransferline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_branch_transfer_key_fkey" FOREIGN KEY ("branch_transfer_key") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

