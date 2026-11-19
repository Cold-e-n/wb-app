/*
  Warnings:

  - You are about to drop the column `creel_count` on the `instruction_orders` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "fabric_constructions" ADD COLUMN     "creel_count" INTEGER DEFAULT 1;

-- AlterTable
ALTER TABLE "instruction_orders" DROP COLUMN "creel_count";
