/*
  Warnings:

  - You are about to drop the `Student` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `studentId` on the `AccessLog` table. All the data in the column will be lost.
  - Added the required column `career` to the `AccessLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `studentCip` to the `AccessLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `studentName` to the `AccessLog` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Student_cip_key";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Student";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "Loan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "studentCip" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "career" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "inventoryCode" TEXT NOT NULL,
    "loanTime" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returnTime" DATETIME
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AccessLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "studentCip" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "career" TEXT NOT NULL,
    "areaId" INTEGER NOT NULL,
    "entryTime" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "exitTime" DATETIME,
    CONSTRAINT "AccessLog_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_AccessLog" ("areaId", "entryTime", "exitTime", "id") SELECT "areaId", "entryTime", "exitTime", "id" FROM "AccessLog";
DROP TABLE "AccessLog";
ALTER TABLE "new_AccessLog" RENAME TO "AccessLog";
CREATE INDEX "AccessLog_studentCip_idx" ON "AccessLog"("studentCip");
CREATE INDEX "AccessLog_areaId_idx" ON "AccessLog"("areaId");
CREATE INDEX "AccessLog_entryTime_idx" ON "AccessLog"("entryTime");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Loan_studentCip_idx" ON "Loan"("studentCip");

-- CreateIndex
CREATE INDEX "Loan_loanTime_idx" ON "Loan"("loanTime");

-- CreateIndex
CREATE INDEX "Loan_inventoryCode_idx" ON "Loan"("inventoryCode");
