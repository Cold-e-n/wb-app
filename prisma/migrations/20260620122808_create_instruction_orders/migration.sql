-- CreateTable
CREATE TABLE "instruction_orders" (
    "id" TEXT NOT NULL,
    "fabric_construction_id" TEXT NOT NULL,
    "waeving_machine_id" TEXT NOT NULL,
    "wb_no" TEXT NOT NULL,
    "creel_count" INTEGER DEFAULT 1,
    "instruction_content" JSONB,
    "instruction_date" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "warping_date" TIMESTAMP(3),
    "beaming_date" TIMESTAMP(3),
    "weaving_date" TIMESTAMP(3),
    "header_remark" TEXT,
    "warping_remark" TEXT,
    "beaming_remark" TEXT,
    "weaving_remark" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "instruction_orders_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "instruction_orders" ADD CONSTRAINT "instruction_orders_fabric_construction_id_fkey" FOREIGN KEY ("fabric_construction_id") REFERENCES "fabric_constructions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instruction_orders" ADD CONSTRAINT "instruction_orders_waeving_machine_id_fkey" FOREIGN KEY ("waeving_machine_id") REFERENCES "weaving_machines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
