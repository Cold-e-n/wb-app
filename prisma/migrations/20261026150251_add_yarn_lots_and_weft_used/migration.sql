-- CreateEnum
CREATE TYPE "Department" AS ENUM ('YARN_WAREHOUSE', 'ASSEMBLING_TWISTING', 'WARPING_BEAMING', 'WEAVING', 'INSPECTING', 'REWINDING', 'WSP', 'STRETCHING', 'FABRIC_WAREHOUSE');

-- CreateEnum
CREATE TYPE "YarnMovementType" AS ENUM ('CONSUMPTION', 'STOCK', 'ITEM_RETURN');

-- CreateTable
CREATE TABLE "yarn_lots" (
    "id" TEXT NOT NULL,
    "yarn_id" TEXT NOT NULL,
    "lot_no" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "yarn_lots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yarn_weft_used" (
    "id" TEXT NOT NULL,
    "yarn_id" TEXT NOT NULL,
    "instruction_order_id" TEXT,
    "pick_per_inch" INTEGER,
    "reed_width" DECIMAL(8,2),
    "length" INTEGER,
    "weight_per_cone_used" DECIMAL(8,4),
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "yarn_weft_used_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yarn_movements" (
    "id" TEXT NOT NULL,
    "lot_id" TEXT NOT NULL,
    "yarn_weft_used_id" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "YarnMovementType" NOT NULL,
    "from_location" "Department",
    "to_location" "Department",
    "cone_count" INTEGER NOT NULL,
    "weight_kg" DECIMAL(10,4) NOT NULL,
    "weight_per_cone_used" DECIMAL(8,4),
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "yarn_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "yarn_lots_yarn_id_lot_no_key" ON "yarn_lots"("yarn_id", "lot_no");

-- CreateIndex
CREATE UNIQUE INDEX "yarn_weft_used_instruction_order_id_key" ON "yarn_weft_used"("instruction_order_id");

-- CreateIndex
CREATE INDEX "yarn_weft_used_yarn_id_idx" ON "yarn_weft_used"("yarn_id");

-- CreateIndex
CREATE INDEX "yarn_movements_lot_id_date_idx" ON "yarn_movements"("lot_id", "date");

-- AddForeignKey
ALTER TABLE "yarn_lots" ADD CONSTRAINT "yarn_lots_yarn_id_fkey" FOREIGN KEY ("yarn_id") REFERENCES "yarns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_weft_used" ADD CONSTRAINT "yarn_weft_used_yarn_id_fkey" FOREIGN KEY ("yarn_id") REFERENCES "yarns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_weft_used" ADD CONSTRAINT "yarn_weft_used_instruction_order_id_fkey" FOREIGN KEY ("instruction_order_id") REFERENCES "instruction_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_movements" ADD CONSTRAINT "yarn_movements_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "yarn_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_movements" ADD CONSTRAINT "yarn_movements_yarn_weft_used_id_fkey" FOREIGN KEY ("yarn_weft_used_id") REFERENCES "yarn_weft_used"("id") ON DELETE SET NULL ON UPDATE CASCADE;
