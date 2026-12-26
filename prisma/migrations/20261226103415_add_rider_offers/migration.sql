-- CreateEnum
CREATE TYPE "RiderOfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REJECTED');

-- AlterTable
ALTER TABLE "Rider" ADD COLUMN     "capacity" INTEGER NOT NULL DEFAULT 2;

-- CreateTable
CREATE TABLE "RiderOffer" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "riderId" TEXT NOT NULL,
    "status" "RiderOfferStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "RiderOffer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RiderOffer_riderId_status_idx" ON "RiderOffer"("riderId", "status");

-- CreateIndex
CREATE INDEX "RiderOffer_orderId_status_idx" ON "RiderOffer"("orderId", "status");

-- AddForeignKey
ALTER TABLE "RiderOffer" ADD CONSTRAINT "RiderOffer_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiderOffer" ADD CONSTRAINT "RiderOffer_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "Rider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
