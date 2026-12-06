import prisma from '../config/database';

const settingsId = 'default';

export const getBankTransferSettings = async () => {
  return prisma.bankTransferSettings.findUnique({
    where: { id: settingsId },
    select: {
      bankName: true,
      accountName: true,
      accountNumber: true,
    },
  });
};

export const updateBankTransferSettings = async (settings: {
  bankName: string;
  accountName: string;
  accountNumber: string;
}) => {
  return prisma.bankTransferSettings.upsert({
    where: { id: settingsId },
    create: { id: settingsId, ...settings },
    update: settings,
    select: {
      bankName: true,
      accountName: true,
      accountNumber: true,
    },
  });
};
