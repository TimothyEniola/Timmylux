import { Request, Response } from 'express';
import * as paymentSettingsService from '../services/payment-settings.service';

export const getBankTransferSettings = async (_req: Request, res: Response): Promise<void> => {
  try {
    const settings = await paymentSettingsService.getBankTransferSettings();
    res.json({ success: true, data: settings });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBankTransferSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const bankName = String(req.body.bankName || '').trim();
    const accountName = String(req.body.accountName || '').trim();
    const accountNumber = String(req.body.accountNumber || '').trim();

    if (!bankName || !accountName || !/^\d{10}$/.test(accountNumber)) {
      res.status(400).json({
        success: false,
        message: 'Bank name, account name, and a valid 10-digit account number are required.',
      });
      return;
    }

    const settings = await paymentSettingsService.updateBankTransferSettings({
      bankName,
      accountName,
      accountNumber,
    });
    res.json({ success: true, message: 'Bank transfer details saved.', data: settings });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
