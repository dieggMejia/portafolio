/*
  Warnings:

  - You are about to drop the column `loanTime` on the `Loan` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Loan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "studentCip" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "career" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "inventoryCode" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returnTime" DATETIME
);
INSERT INTO "new_Loan" ("career", "id", "inventoryCode", "itemType", "returnTime", "studentCip", "studentName") SELECT "career", "id", "inventoryCode", "itemType", "returnTime", "studentCip", "studentName" FROM "Loan";
DROP TABLE "Loan";
ALTER TABLE "new_Loan" RENAME TO "Loan";
CREATE INDEX "Loan_studentCip_idx" ON "Loan"("studentCip");
CREATE INDEX "Loan_createdAt_idx" ON "Loan"("createdAt");
CREATE INDEX "Loan_inventoryCode_idx" ON "Loan"("inventoryCode");
CREATE INDEX "Loan_status_idx" ON "Loan"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
