-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "PersonalTrainingSession" (
    "id" TEXT NOT NULL,
    "trainerId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "location" TEXT,
    "notes" TEXT,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalTrainingSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PersonalTrainingSession_trainerId_idx" ON "PersonalTrainingSession"("trainerId");

-- CreateIndex
CREATE INDEX "PersonalTrainingSession_clientId_idx" ON "PersonalTrainingSession"("clientId");

-- CreateIndex
CREATE INDEX "PersonalTrainingSession_startTime_idx" ON "PersonalTrainingSession"("startTime");

-- CreateIndex
CREATE INDEX "PersonalTrainingSession_status_idx" ON "PersonalTrainingSession"("status");

-- AddForeignKey
ALTER TABLE "PersonalTrainingSession" ADD CONSTRAINT "PersonalTrainingSession_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalTrainingSession" ADD CONSTRAINT "PersonalTrainingSession_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
