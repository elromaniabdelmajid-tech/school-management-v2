-- CreateTable
CREATE TABLE "cantines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "fee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cantines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cantine_students" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "cantineId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "cantine_students_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cantine_students_studentId_cantineId_key" ON "cantine_students"("studentId", "cantineId");

-- AddForeignKey
ALTER TABLE "cantine_students" ADD CONSTRAINT "cantine_students_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cantine_students" ADD CONSTRAINT "cantine_students_cantineId_fkey" FOREIGN KEY ("cantineId") REFERENCES "cantines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
