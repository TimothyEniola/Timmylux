-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "branchEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "endTime" TEXT,
ADD COLUMN     "gameEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "participatingLocationIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "participatingLocations" JSONB,
ADD COLUMN     "startTime" TEXT,
ADD COLUMN     "ticketPrice" DOUBLE PRECISION,
ADD COLUMN     "ticketPrizes" JSONB;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "profileImage" TEXT;

-- CreateTable
CREATE TABLE "EventTicket" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "prize" TEXT NOT NULL,
    "prizeImage" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT,
    "amount" INTEGER NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RESERVED',
    "reference" TEXT,
    "expiresAt" TIMESTAMP(3),
    "branchId" TEXT,
    "branchName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomRequestSubmission" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "roomType" TEXT,
    "topic" TEXT,
    "address" TEXT,
    "description" TEXT NOT NULL,
    "budget" TEXT,
    "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "read" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomRequestSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventTicket_reference_idx" ON "EventTicket"("reference");

-- CreateIndex
CREATE INDEX "EventTicket_eventId_status_expiresAt_idx" ON "EventTicket"("eventId", "status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventTicket_eventId_number_key" ON "EventTicket"("eventId", "number");

-- CreateIndex
CREATE INDEX "CustomRequestSubmission_submittedAt_idx" ON "CustomRequestSubmission"("submittedAt");

-- AddForeignKey
ALTER TABLE "EventTicket" ADD CONSTRAINT "EventTicket_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
