import prisma from '../config/database';

const validatePromotion = (
  discountValue?: number | null,
  startsAt?: Date | null,
  endsAt?: Date | null
) => {
  if (discountValue == null && startsAt == null && endsAt == null) return;
  if (
    discountValue == null ||
    !Number.isFinite(discountValue) ||
    discountValue <= 0 ||
    discountValue > 100 ||
    !(startsAt instanceof Date) ||
    Number.isNaN(startsAt.getTime()) ||
    !(endsAt instanceof Date) ||
    Number.isNaN(endsAt.getTime()) ||
    endsAt <= startsAt
  ) {
    throw new Error('Promotion requires a valid discount and start/end dates');
  }
};

const withPromotion = <T extends {
  promotionDiscountValue: number | null;
  promotionStartsAt: Date | null;
  promotionEndsAt: Date | null;
}>(product: T) => ({
  ...product,
  promotion:
    product.promotionDiscountValue !== null &&
    product.promotionStartsAt &&
    product.promotionEndsAt
      ? {
          discountType: 'percentage',
          discountValue: product.promotionDiscountValue,
          startsAt: product.promotionStartsAt,
          endsAt: product.promotionEndsAt,
        }
      : null,
});

export const getAllProducts = async (filters?: {
  category?: string;
  collection?: string;
  featured?: boolean;
  available?: boolean;
}) => {
  const products = await prisma.product.findMany({
    where: {
      ...(filters?.category && { category: filters.category }),
      ...(filters?.collection && { collection: filters.collection }),
      ...(filters?.featured !== undefined && { featured: filters.featured }),
      ...(filters?.available !== undefined && { available: filters.available }),
    },
    include: {
      variations: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
  return products.map(withPromotion);
};

export const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      variations: true,
    },
  });

  if (!product) {
    throw new Error('Product not found');
  }

  return withPromotion(product);
};

export const createProduct = async (data: {
  name: string;
  category: string;
  collection?: string;
  price: number;
  originalPrice?: number;
  description?: string;
  featured?: boolean;
  available?: boolean;
  featuredExpiry?: Date;
  promotionDiscountValue?: number | null;
  promotionStartsAt?: Date | null;
  promotionEndsAt?: Date | null;
  images: string[];
  variations?: Array<{
    name: string;
    price?: number;
    color?: string;
    material?: string;
    image?: string;
  }>;
}) => {
  validatePromotion(
    data.promotionDiscountValue,
    data.promotionStartsAt,
    data.promotionEndsAt,
  );
  const product = await prisma.product.create({
    data: {
      name: data.name,
      category: data.category,
      collection: data.collection,
      price: data.price,
      originalPrice: data.originalPrice,
      description: data.description,
      featured: data.featured || false,
      available: data.available ?? true,
      featuredExpiry: data.featuredExpiry,
      promotionDiscountValue: data.promotionDiscountValue,
      promotionStartsAt: data.promotionStartsAt,
      promotionEndsAt: data.promotionEndsAt,
      images: data.images,
      variations: data.variations
        ? {
            create: data.variations,
          }
        : undefined,
    },
    include: {
      variations: true,
    },
  });
  return withPromotion(product);
};

export const updateProduct = async (
  id: string,
  data: Partial<{
    name: string;
    category: string;
    collection: string;
    price: number;
    originalPrice: number | null;
    description: string;
    featured: boolean;
    featuredExpiry: Date | null;
    promotionDiscountValue: number | null;
    promotionStartsAt: Date | null;
    promotionEndsAt: Date | null;
    available: boolean;
    images: string[];
  }>
) => {
  if (
    data.promotionDiscountValue !== undefined ||
    data.promotionStartsAt !== undefined ||
    data.promotionEndsAt !== undefined
  ) {
    validatePromotion(
      data.promotionDiscountValue,
      data.promotionStartsAt,
      data.promotionEndsAt,
    );
  }
  const product = await prisma.product.update({
    where: { id },
    data,
    include: {
      variations: true,
    },
  });
  return withPromotion(product);
};

export const deleteProduct = async (id: string) => {
  return prisma.product.delete({
    where: { id },
  });
};