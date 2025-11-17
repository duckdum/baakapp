-- AlterTable
ALTER TABLE "WorkoutCompletion" ADD COLUMN     "userWorkoutId" TEXT;

-- CreateIndex
CREATE INDEX "WorkoutCompletion_userWorkoutId_idx" ON "WorkoutCompletion"("userWorkoutId");

-- AddForeignKey
ALTER TABLE "WorkoutCompletion" ADD CONSTRAINT "WorkoutCompletion_userWorkoutId_fkey" FOREIGN KEY ("userWorkoutId") REFERENCES "UserWorkout"("id") ON DELETE SET NULL ON UPDATE CASCADE;
