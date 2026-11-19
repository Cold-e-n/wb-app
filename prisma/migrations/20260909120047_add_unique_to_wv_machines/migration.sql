/*
  Warnings:

  - A unique constraint covering the columns `[name,width,type]` on the table `weaving_machines` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "weaving_machines_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "weaving_machines_name_width_type_key" ON "weaving_machines"("name", "width", "type");
