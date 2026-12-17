-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OPERATOR', 'CLIENT', 'DRIVER', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "InvoiceRegisterMode" AS ENUM ('DIRECT', 'API_AUTO');

-- CreateEnum
CREATE TYPE "InvoiceRangeType" AS ENUM ('NORMAL', 'GUARANTEED');

-- CreateEnum
CREATE TYPE "SizeCode" AS ENUM ('XS', 'S', 'M', 'L1', 'L2', 'IRREGULAR');

-- CreateEnum
CREATE TYPE "PrintType" AS ENUM ('DIRECT', 'ENTRUST');

-- CreateEnum
CREATE TYPE "PrintStatus" AS ENUM ('UNPRINTED', 'PRINTED');

-- CreateEnum
CREATE TYPE "OrderProgress" AS ENUM ('REGISTERED', 'COLLECTING', 'COLLECTED', 'IN_TRANSIT', 'DELIVERED', 'ISSUE', 'RETURNED');

-- CreateEnum
CREATE TYPE "BillingStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM ('OPEN', 'DONE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "loginId" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "privacyConsent" BOOLEAN NOT NULL DEFAULT false,
    "role" "Role" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "clientId" TEXT,
    "vehicleNo" TEXT,
    "address" TEXT,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "companyName" TEXT,
    "businessNo" TEXT,
    "pickupAddress" TEXT,
    "pickupZipcode" TEXT,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientCompany" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "businessNo" TEXT,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "note" TEXT,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "pickupAddress" TEXT,
    "pickupZipcode" TEXT,
    "pickupPhone" TEXT,
    "pickupManager" TEXT,
    "pickupTimeNote" TEXT,
    "pickupLat" DOUBLE PRECISION,
    "pickupLng" DOUBLE PRECISION,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientCompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PickupLocation" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "zipcode" TEXT,
    "phone" TEXT,
    "manager" TEXT,
    "timeNote" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PickupLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverClientAssignment" (
    "id" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DriverClientAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientViewLog" (
    "id" TEXT NOT NULL,
    "operatorId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientViewLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sender" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "zipcode" TEXT,
    "phone" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "pickupLocationId" TEXT,
    "defaultPrintType" "PrintType",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sender_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierProvider" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "apiConfig" TEXT,

    CONSTRAINT "CourierProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierInvoiceRange" (
    "id" TEXT NOT NULL,
    "courierId" TEXT NOT NULL,
    "contractCode" TEXT NOT NULL,
    "registerMode" "InvoiceRegisterMode" NOT NULL DEFAULT 'DIRECT',
    "rangeType" "InvoiceRangeType" NOT NULL,
    "startNo" TEXT NOT NULL,
    "endNo" TEXT NOT NULL,
    "currentNo" TEXT,
    "issuedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierInvoiceRange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "orderNo" TEXT NOT NULL,
    "orderDate" TIMESTAMP(3) NOT NULL,
    "senderId" TEXT,
    "senderNameSnapshot" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "recipientName" TEXT NOT NULL,
    "recipientAddr" TEXT NOT NULL,
    "recipientZipcode" TEXT,
    "recipientPhone" TEXT NOT NULL,
    "deliveryMessage" TEXT,
    "requestedSize" "SizeCode" NOT NULL,
    "confirmedSize" "SizeCode",
    "printType" "PrintType" NOT NULL DEFAULT 'ENTRUST',
    "printStatus" "PrintStatus" NOT NULL DEFAULT 'UNPRINTED',
    "barcodeExempt" BOOLEAN NOT NULL DEFAULT false,
    "invoiceNo" TEXT,
    "barcodeNo" TEXT,
    "printedAt" TIMESTAMP(3),
    "courierId" TEXT,
    "progress" "OrderProgress" NOT NULL DEFAULT 'REGISTERED',
    "issueReason" TEXT,
    "returnReason" TEXT,
    "returnedAt" TIMESTAMP(3),
    "collectedAt" TIMESTAMP(3),
    "collectedByDriverId" TEXT,
    "inTransitAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderLabel" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "boxIndex" INTEGER NOT NULL,
    "invoiceNo" TEXT,
    "barcodeNo" TEXT,
    "courierId" TEXT,
    "printedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderLabel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizePriceTable" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "sizeCode" "SizeCode" NOT NULL,
    "basePrice" INTEGER NOT NULL,

    CONSTRAINT "SizePriceTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientBilling" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "targetMonth" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "qtyNormal" INTEGER NOT NULL DEFAULT 0,
    "qtyReturn" INTEGER NOT NULL DEFAULT 0,
    "amount" INTEGER NOT NULL,
    "adjustAmount" INTEGER NOT NULL DEFAULT 0,
    "status" "BillingStatus" NOT NULL DEFAULT 'REQUESTED',
    "settledAt" TIMESTAMP(3),
    "detailFileUrl" TEXT,
    "detailJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientBilling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualSettlementItem" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "targetMonth" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "billingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManualSettlementItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierBilling" (
    "id" TEXT NOT NULL,
    "courierId" TEXT NOT NULL,
    "targetMonth" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "qty" INTEGER NOT NULL DEFAULT 0,
    "amount" INTEGER NOT NULL,
    "status" "BillingStatus" NOT NULL DEFAULT 'REQUESTED',
    "settledAt" TIMESTAMP(3),
    "detailFileUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierBilling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackReport" (
    "id" TEXT NOT NULL,
    "reporterRole" "Role" NOT NULL,
    "reporterName" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NavItemOverride" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "itemKey" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER,
    "label" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavItemOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureFlag" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_loginId_key" ON "User"("loginId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientCompany_code_key" ON "ClientCompany"("code");

-- CreateIndex
CREATE UNIQUE INDEX "DriverClientAssignment_driverId_clientId_key" ON "DriverClientAssignment"("driverId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "CourierProvider_code_key" ON "CourierProvider"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNo_key" ON "Order"("orderNo");

-- CreateIndex
CREATE UNIQUE INDEX "OrderLabel_orderId_boxIndex_key" ON "OrderLabel"("orderId", "boxIndex");

-- CreateIndex
CREATE UNIQUE INDEX "SizePriceTable_clientId_sizeCode_key" ON "SizePriceTable"("clientId", "sizeCode");

-- CreateIndex
CREATE UNIQUE INDEX "NavItemOverride_role_itemKey_key" ON "NavItemOverride"("role", "itemKey");

-- CreateIndex
CREATE UNIQUE INDEX "FeatureFlag_key_key" ON "FeatureFlag"("key");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickupLocation" ADD CONSTRAINT "PickupLocation_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverClientAssignment" ADD CONSTRAINT "DriverClientAssignment_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverClientAssignment" ADD CONSTRAINT "DriverClientAssignment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientViewLog" ADD CONSTRAINT "ClientViewLog_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientViewLog" ADD CONSTRAINT "ClientViewLog_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sender" ADD CONSTRAINT "Sender_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sender" ADD CONSTRAINT "Sender_pickupLocationId_fkey" FOREIGN KEY ("pickupLocationId") REFERENCES "PickupLocation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierInvoiceRange" ADD CONSTRAINT "CourierInvoiceRange_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "CourierProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "Sender"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "CourierProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_collectedByDriverId_fkey" FOREIGN KEY ("collectedByDriverId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLabel" ADD CONSTRAINT "OrderLabel_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLabel" ADD CONSTRAINT "OrderLabel_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "CourierProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizePriceTable" ADD CONSTRAINT "SizePriceTable_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientBilling" ADD CONSTRAINT "ClientBilling_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualSettlementItem" ADD CONSTRAINT "ManualSettlementItem_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualSettlementItem" ADD CONSTRAINT "ManualSettlementItem_billingId_fkey" FOREIGN KEY ("billingId") REFERENCES "ClientBilling"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierBilling" ADD CONSTRAINT "CourierBilling_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "CourierProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

