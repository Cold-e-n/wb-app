/*
  Warnings:

  - A unique constraint covering the columns `[yarn_id,slug]` on the table `yarn_lots` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `slug` to the `yarn_lots` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "yarn_lots" ADD COLUMN     "slug" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "yarn_lots_yarn_id_slug_key" ON "yarn_lots"("yarn_id", "slug");
