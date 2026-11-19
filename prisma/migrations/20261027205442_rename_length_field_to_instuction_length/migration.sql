/*
  Warnings:

  - You are about to drop the column `length` on the `yarn_weft_used` table. All the data in the column will be lost.
  - Added the required column `instruction_length` to the `yarn_weft_used` table without a default value. This is not possible if the table is not empty.
  - Made the column `pick_per_inch` on table `yarn_weft_used` required. This step will fail if there are existing NULL values in that column.
  - Made the column `reed_width` on table `yarn_weft_used` required. This step will fail if there are existing NULL values in that column.
  - Made the column `weight_per_cone_used` on table `yarn_weft_used` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "yarn_weft_used" DROP COLUMN "length",
ADD COLUMN     "instruction_length" INTEGER NOT NULL,
ALTER COLUMN "pick_per_inch" SET NOT NULL,
ALTER COLUMN "reed_width" SET NOT NULL,
ALTER COLUMN "weight_per_cone_used" SET NOT NULL;
