-- RedefineIndex
DROP INDEX "asset_allocation_illustration_components_illustration_set_id_display_order_key";
CREATE UNIQUE INDEX "uq_alloc_comp_order" ON "asset_allocation_illustration_components"("illustration_set_id", "display_order");

-- RedefineIndex
DROP INDEX "asset_allocation_illustration_components_illustration_set_id_component_code_key";
CREATE UNIQUE INDEX "uq_alloc_comp_code" ON "asset_allocation_illustration_components"("illustration_set_id", "component_code");

-- RedefineIndex
DROP INDEX "asset_allocation_illustration_components_illustration_set_id_display_order_idx";
CREATE INDEX "idx_alloc_comp_order" ON "asset_allocation_illustration_components"("illustration_set_id", "display_order");
