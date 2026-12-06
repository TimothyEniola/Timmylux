ALTER TABLE "Order"
ADD COLUMN "paymentAuthorizationUrl" TEXT,
ADD COLUMN "checkoutIdempotencyKey" TEXT,
ADD COLUMN "checkoutRequestHash" TEXT;

CREATE UNIQUE INDEX "Order_userId_checkoutIdempotencyKey_key"
ON "Order"("userId", "checkoutIdempotencyKey");
