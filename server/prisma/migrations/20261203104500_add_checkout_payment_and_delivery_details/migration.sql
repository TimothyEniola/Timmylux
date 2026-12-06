ALTER TABLE "Order"
ADD COLUMN "paymentReceiptUrl" TEXT,
ADD COLUMN "couponCode" TEXT,
ADD COLUMN "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "shippingName" TEXT,
ADD COLUMN "shippingEmail" TEXT,
ADD COLUMN "shippingPhone" TEXT,
ADD COLUMN "shippingAddress" TEXT,
ADD COLUMN "shippingCity" TEXT,
ADD COLUMN "shippingLga" TEXT,
ADD COLUMN "shippingState" TEXT;

ALTER TABLE "OrderItem"
ADD COLUMN "productImage" TEXT;

ALTER TABLE "Product"
ADD COLUMN "promotionDiscountValue" DOUBLE PRECISION,
ADD COLUMN "promotionStartsAt" TIMESTAMP(3),
ADD COLUMN "promotionEndsAt" TIMESTAMP(3);

CREATE TABLE "BankTransferSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "bankName" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BankTransferSettings_pkey" PRIMARY KEY ("id")
);
