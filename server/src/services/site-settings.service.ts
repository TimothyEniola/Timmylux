import prisma from '../config/database';

const settingsId = 'default';

export const getHomepageContent = async () => {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: settingsId },
    select: { homepageContent: true },
  });
  return settings?.homepageContent ?? null;
};

export const saveHomepageContent = async (homepageContent: object) => {
  const settings = await prisma.siteSettings.upsert({
    where: { id: settingsId },
    create: { id: settingsId, homepageContent },
    update: { homepageContent },
    select: { homepageContent: true },
  });
  return settings.homepageContent;
};

export const getPolicies = async () => {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: settingsId },
    select: { policies: true },
  });
  return settings?.policies ?? null;
};

export const savePolicies = async (policies: object) => {
  const settings = await prisma.siteSettings.upsert({
    where: { id: settingsId },
    create: { id: settingsId, policies },
    update: { policies },
    select: { policies: true },
  });
  return settings.policies;
};

export const getLocations = async () => prisma.companyLocation.findMany({
  orderBy: { createdAt: 'desc' },
});

export const createLocation = async (location: {
  name: string;
  address: string;
  isOpen: boolean;
  phone?: string | null;
  hours?: string | null;
  mapUrl?: string | null;
  image?: string | null;
}) => prisma.companyLocation.create({ data: location });

export const updateLocation = async (
  id: string,
  location: {
    name: string;
    address: string;
    isOpen: boolean;
    phone?: string | null;
    hours?: string | null;
    mapUrl?: string | null;
    image?: string | null;
  }
) => prisma.companyLocation.update({ where: { id }, data: location });

export const deleteLocation = async (id: string) => prisma.companyLocation.delete({
  where: { id },
});
