import prisma from '../config/database';
import { PaymentStatus, OrderStatus, Prisma } from '@prisma/client';
import * as paymentService from './payment.service';

type OrderDatabase = Prisma.TransactionClient | typeof prisma;

const prepareOrder = async (
  database: OrderDatabase,
  userId: string,
  shippingDetails: {
    fullName?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    lga?: string;
    state?: string;
  },
  couponCode?: string
) => {
  // Get cart items
  const cartItems = await database.cartItem.findMany({
    where: { userId },
    include: {
      product: true,
      variation: true,
    },
  });

  const cartSnapshot = JSON.stringify(
    cartItems
      .map((item) => ({
        id: item.id,
        productId: item.productId,
        variationId: item.variationId,
        quantity: item.quantity,
        product: {
          name: item.product.name,
          price: item.product.price,
          images: item.product.images,
          available: item.product.available,
          promotionDiscountValue: item.product.promotionDiscountValue,
          promotionStartsAt: item.product.promotionStartsAt,
          promotionEndsAt: item.product.promotionEndsAt,
        },
        variation: item.variation
          ? { price: item.variation.price, image: item.variation.image }
          : null,
      }))
      .sort((left, right) => left.id.localeCompare(right.id))
  );

  if (cartItems.length === 0) {
    throw new Error('Cart is empty');
  }

  // Calculate total from DB (never trust frontend)
  const now = new Date();
  let subtotal = 0;
  const orderItems = cartItems.map(item => {
    const regularPrice = item.variation?.price || item.product.price;
    const discountValue = item.product.promotionDiscountValue;
    const startsAt = item.product.promotionStartsAt;
    const endsAt = item.product.promotionEndsAt;
    const price =
      discountValue !== null &&
      startsAt !== null &&
      endsAt !== null &&
      startsAt <= now &&
      endsAt > now
        ? Math.max(0, Math.round(regularPrice * (1 - discountValue / 100)))
        : regularPrice;
    subtotal += price * item.quantity;

    return {
      productId: item.productId,
      productName: item.product.name,
      productImage: item.variation?.image || item.product.images[0] || null,
      variationId: item.variationId,
      quantity: item.quantity,
      priceAtBuy: price,
      isMadeToOrder: !item.product.available,
    };
  });

  let discountAmount = 0;
  let normalizedCouponCode: string | undefined;
  if (couponCode?.trim()) {
    normalizedCouponCode = couponCode.trim().toUpperCase();
    const coupon = await database.coupon.findUnique({
      where: { code: normalizedCouponCode },
    });
    if (!coupon || !coupon.active || coupon.expiryDate <= now) {
      throw new Error('Coupon is invalid or expired');
    }
    discountAmount = Math.min(
      subtotal,
      coupon.type === 'percentage'
        ? (subtotal * coupon.discount) / 100
        : coupon.discount,
    );
  }
  const totalAmount = Math.max(0, subtotal - discountAmount);

  if (
    !shippingDetails?.fullName?.trim() ||
    !shippingDetails.phone?.trim() ||
    !shippingDetails.address?.trim() ||
    !shippingDetails.city?.trim() ||
    !shippingDetails.lga?.trim() ||
    !shippingDetails.state?.trim()
  ) {
    throw new Error('Complete delivery name, phone, street address, city, LGA, and state');
  }

  return {
    cartItems,
    cartSnapshot,
    orderItems,
    totalAmount,
    discountAmount,
    couponCode: normalizedCouponCode,
  };
};

export class IdempotencyConflictError extends Error {
  readonly statusCode = 409;
}

export const createOrder = async (input: {
  userId: string;
  paymentMethod: string;
  idempotencyKey: string;
  requestHash: string;
  shippingDetails: Parameters<typeof prepareOrder>[2];
  paymentReceiptUrl?: string;
  couponCode?: string;
}) => {
  const {
    userId,
    paymentMethod,
    idempotencyKey,
    requestHash,
    shippingDetails,
    paymentReceiptUrl,
    couponCode,
  } = input;
  if (!shippingDetails) {
    throw new Error('Delivery details are required');
  }

  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))
    `;

    const existingOrder = await transaction.order.findUnique({
      where: {
        userId_checkoutIdempotencyKey: { userId, checkoutIdempotencyKey: idempotencyKey },
      },
      include: {
        items: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
          },
        },
      },
    });
    if (existingOrder) {
      if (existingOrder.checkoutRequestHash !== requestHash) {
        throw new IdempotencyConflictError(
          'This checkout key was already used with different order details.'
        );
      }
      return {
        order: existingOrder,
        paymentUrl: existingOrder.paymentAuthorizationUrl,
        paymentReference: existingOrder.paystackRef,
        replayed: true,
      };
    }

    await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
    `;
    await transaction.$queryRaw`
      SELECT "id" FROM "CartItem" WHERE "userId" = ${userId} FOR UPDATE
    `;

    const prepared = await prepareOrder(
      transaction,
      userId,
      shippingDetails,
      couponCode
    );
    const containsMadeToOrderItems = prepared.orderItems.some((item) => item.isMadeToOrder);
    if (paymentMethod === 'CONTACT_TO_CONFIRM' && !containsMadeToOrderItems) {
      throw new Error('Contact-to-confirm checkout is only available for made-to-order items');
    }

    let paymentAuthorizationUrl: string | undefined;
    let paystackRef: string | undefined;
    if (paymentMethod === 'PAYSTACK' && !containsMadeToOrderItems) {
      const user = await transaction.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (!user) {
        throw new Error('User not found');
      }

      const requestedReference = `TML-${Date.now()}-${userId.substring(0, 8)}`;
      const paymentData = await paymentService.initializePayment(
        user.email,
        prepared.totalAmount,
        requestedReference
      );
      if (!paymentData.authorization_url || !paymentData.reference) {
        throw new Error('Online payment could not be initialized. Your cart has not been submitted.');
      }

      const currentCart = await prepareOrder(
        transaction,
        userId,
        shippingDetails,
        couponCode
      );
      if (
        currentCart.totalAmount !== prepared.totalAmount ||
        currentCart.cartSnapshot !== prepared.cartSnapshot
      ) {
        throw new Error('Your cart or coupon changed during checkout. Please review your order and try again.');
      }
      paymentAuthorizationUrl = paymentData.authorization_url;
      paystackRef = paymentData.reference;
    }

    const order = await transaction.order.create({
      data: {
        userId,
        checkoutIdempotencyKey: idempotencyKey,
        checkoutRequestHash: requestHash,
        totalAmount: prepared.totalAmount,
        couponCode: prepared.couponCode,
        discountAmount: prepared.discountAmount,
        paymentMethod: containsMadeToOrderItems ? 'CONTACT_TO_CONFIRM' : paymentMethod,
        paystackRef:
          containsMadeToOrderItems || paymentMethod !== 'PAYSTACK'
            ? undefined
            : paystackRef,
        paymentAuthorizationUrl:
          containsMadeToOrderItems ? undefined : paymentAuthorizationUrl,
        paymentReceiptUrl,
        shippingName: shippingDetails.fullName!.trim(),
        shippingEmail: shippingDetails.email?.trim() || null,
        shippingPhone: shippingDetails.phone!.trim(),
        shippingAddress: shippingDetails.address!.trim(),
        shippingCity: shippingDetails.city!.trim(),
        shippingLga: shippingDetails.lga!.trim(),
        shippingState: shippingDetails.state!.trim(),
        items: {
          create: prepared.orderItems,
        },
      },
      include: {
        items: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    await transaction.cartItem.deleteMany({
      where: { userId, id: { in: prepared.cartItems.map((item) => item.id) } },
    });

    return {
      order,
      paymentUrl: paymentAuthorizationUrl || null,
      paymentReference: paystackRef || null,
      replayed: false,
    };
  }, { maxWait: 10000, timeout: 30000 });
};

export const getUserOrders = async (userId: string) => {
  return prisma.order.findMany({
    where: { userId },
    include: {
      items: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
};

export const getOrderById = async (id: string, userId?: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
        },
      },
    },
  });

  if (!order) {
    throw new Error('Order not found');
  }

  // If userId provided, verify ownership
  if (userId && order.userId !== userId) {
    throw new Error('Unauthorized');
  }

  return order;
};

export const updateOrderStatus = async (
  id: string,
  status: OrderStatus
) => {
  const order = await prisma.order.findUnique({
    where: { id },
    select: { paymentStatus: true },
  });

  if (!order) {
    throw new Error('Order not found');
  }

  if (
    status !== OrderStatus.PENDING &&
    status !== OrderStatus.CANCELLED &&
    order.paymentStatus !== PaymentStatus.PAID
  ) {
    throw new Error('Payment must be confirmed before order processing');
  }

  return prisma.order.update({
    where: { id },
    data: { status },
    include: {
      items: true,
      user: true,
    },
  });
};

export const reviewOrderPayment = async (
  id: string,
  paymentStatus: 'PAID' | 'FAILED'
) => {
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    throw new Error('Order not found');
  }
  if (order.paymentMethod !== 'BANK_TRANSFER' || !order.paymentReceiptUrl) {
    throw new Error('Only bank-transfer orders with a receipt can be reviewed');
  }
  if (order.status !== OrderStatus.PENDING) {
    throw new Error('Payment cannot be reviewed after order processing has started');
  }
  if (order.paymentStatus === PaymentStatus.PAID) {
    throw new Error('Payment has already been confirmed');
  }

  return prisma.order.update({
    where: { id },
    data: { paymentStatus },
    include: {
      items: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
        },
      },
    },
  });
};

export const updatePaymentStatus = async (
  paystackRef: string,
  paymentStatus: PaymentStatus
) => {
  return prisma.order.update({
    where: { paystackRef },
    data: { paymentStatus },
  });
};

export const getPaymentOrder = async (paystackRef: string) => {
  return prisma.order.findUnique({
    where: { paystackRef },
    select: {
      userId: true,
      totalAmount: true,
      paymentStatus: true,
    },
  });
};

export const getAllOrders = async (filters?: {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
}) => {
  return prisma.order.findMany({
    where: {
      ...(filters?.status && { status: filters.status }),
      ...(filters?.paymentStatus && { paymentStatus: filters.paymentStatus }),
    },
    include: {
      items: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
};