import { Request, Response } from 'express';
import { createHash } from 'crypto';
import * as orderService from '../services/order.service';
import {
  sendMadeToOrderNotification,
  sendOrderConfirmation,
} from '../services/email.service';
import { uploadToCloudinary } from '../services/upload.service';
import * as paymentSettingsService from '../services/payment-settings.service';
import * as paymentService from '../services/payment.service';

export const createOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { paymentMethod, couponCode } = req.body;
    const idempotencyKey = req.get('Idempotency-Key');

    if (!idempotencyKey || !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
      res.status(400).json({
        success: false,
        message: 'A valid Idempotency-Key header is required for checkout.',
      });
      return;
    }

    if (!paymentMethod || !['PAYSTACK', 'BANK_TRANSFER', 'CONTACT_TO_CONFIRM'].includes(paymentMethod)) {
      res.status(400).json({
        success: false,
        message: 'Valid payment method is required',
      });
      return;
    }

    const shippingDetails = typeof req.body.shippingDetails === 'string'
      ? JSON.parse(req.body.shippingDetails)
      : req.body.shippingDetails;

    const normalizedCouponCode = typeof couponCode === 'string'
      ? couponCode.trim().toUpperCase()
      : undefined;
    const receiptHash = req.file
      ? createHash('sha256').update(req.file.buffer).digest('hex')
      : undefined;
    const requestHash = createHash('sha256')
      .update(JSON.stringify({
        paymentMethod,
        couponCode: normalizedCouponCode,
        shippingDetails: {
          fullName: shippingDetails?.fullName?.trim(),
          email: shippingDetails?.email?.trim() || null,
          phone: shippingDetails?.phone?.trim(),
          address: shippingDetails?.address?.trim(),
          city: shippingDetails?.city?.trim(),
          lga: shippingDetails?.lga?.trim(),
          state: shippingDetails?.state?.trim(),
        },
        receiptHash,
      }))
      .digest('hex');

    if (paymentMethod === 'BANK_TRANSFER' && !req.file) {
      res.status(400).json({
        success: false,
        message: 'Upload your bank-transfer receipt before placing the order.',
      });
      return;
    }
    if (
      paymentMethod === 'BANK_TRANSFER' &&
      !(await paymentSettingsService.getBankTransferSettings())
    ) {
      res.status(400).json({
        success: false,
        message: 'Bank transfer is not configured. Please choose another payment method.',
      });
      return;
    }

    const paymentReceiptUrl = req.file
      ? await uploadToCloudinary(req.file.buffer, 'timmylux/payment-receipts')
      : undefined;
    const checkout = await orderService.createOrder({
      userId,
      paymentMethod,
      idempotencyKey,
      requestHash,
      shippingDetails,
      paymentReceiptUrl,
      couponCode: normalizedCouponCode,
    });
    const { order } = checkout;
    const containsMadeToOrderItems = (
      order as typeof order & { items: Array<{ isMadeToOrder: boolean }> }
    ).items.some((item) => item.isMadeToOrder);

    if (containsMadeToOrderItems) {
      res.status(checkout.replayed ? 200 : 201).json({
        success: true,
        message: 'Made-to-order request received. Our team will contact you to confirm the estimated build timeline and payment steps.',
        data: { order, madeToOrder: true },
      });
    } else if (paymentMethod === 'PAYSTACK') {
      res.status(checkout.replayed ? 200 : 201).json({
        success: true,
        message: 'Order created successfully',
        data: {
          order,
          paymentUrl: checkout.paymentUrl,
          reference: checkout.paymentReference,
        },
      });
    } else {
      res.status(checkout.replayed ? 200 : 201).json({
        success: true,
        message: 'Order created successfully. Your receipt is awaiting payment confirmation.',
        data: { order },
      });
    }

    if (!checkout.replayed) {
      // Send confirmation and production follow-up emails asynchronously.
      orderService.getOrderById(order.id, userId)
        .then((orderWithUser) => {
          sendOrderConfirmation(orderWithUser.user.email, order).catch(console.error);
          if (containsMadeToOrderItems) {
            sendMadeToOrderNotification(orderWithUser.user, order).catch(console.error);
          }
        })
        .catch(console.error);
    }
  } catch (error: any) {
    res.status(error.statusCode === 409 ? 409 : 400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const orders = await orderService.getUserOrders(userId);

    res.json({
      success: true,
      data: orders,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    if (typeof id !== 'string') {
      res.status(400).json({
        success: false,
        message: 'A valid order ID is required',
      });
      return;
    }

    const order = await orderService.getOrderById(id, userId);

    res.json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const verifyPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { reference } = req.params;

    if (typeof reference !== 'string') {
      res.status(400).json({
        success: false,
        message: 'A valid payment reference is required',
      });
      return;
    }

    const order = await orderService.getPaymentOrder(reference);
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found for this payment reference.' });
      return;
    }
    if (order.userId !== req.user!.userId) {
      res.status(403).json({ success: false, message: 'You are not authorized to verify this payment.' });
      return;
    }

    const paymentData = await paymentService.verifyPayment(reference);

    if (paymentData.status === 'success') {
      if (
        paymentData.reference !== reference ||
        paymentData.currency !== 'NGN' ||
        paymentData.amount !== Math.round(order.totalAmount * 100)
      ) {
        res.status(400).json({
          success: false,
          message: 'The payment details do not match this order. Please contact support.',
        });
        return;
      }
      await orderService.updatePaymentStatus(reference, 'PAID');
    }

    res.json({
      success: true,
      data: paymentData,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};