import { Request, Response } from 'express';
import * as productService from '../services/product.service';
import { uploadMultipleToCloudinary } from '../services/upload.service';
import { getRouteParam } from '../utils/route-params';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, collection, featured, available } = req.query;

    const products = await productService.getAllProducts({
      category: category as string,
      collection: collection as string,
      featured: featured === 'true',
      available: available !== 'false', // Default to true
    });

    res.json({
      success: true,
      data: products,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getRouteParam(req, 'id');
    const product = await productService.getProductById(id);

    res.json({
      success: true,
      data: product,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const files = req.files as Express.Multer.File[];
    let imageUrls: string[] = [];

    if (files && files.length > 0) {
      imageUrls = await uploadMultipleToCloudinary(files, 'timmylux/products');
    }

    const productData = {
      ...req.body,
      price: parseFloat(req.body.price),
      originalPrice: req.body.originalPrice ? parseFloat(req.body.originalPrice) : undefined,
      featured: req.body.featured === 'true',
      available: req.body.available !== 'false',
      featuredExpiry: req.body.featuredExpiry ? new Date(req.body.featuredExpiry) : undefined,
      promotionDiscountValue: req.body.promotionDiscountValue
        ? parseFloat(req.body.promotionDiscountValue)
        : undefined,
      promotionStartsAt: req.body.promotionStartsAt
        ? new Date(req.body.promotionStartsAt)
        : undefined,
      promotionEndsAt: req.body.promotionEndsAt
        ? new Date(req.body.promotionEndsAt)
        : undefined,
      images: imageUrls,
      variations: req.body.variations ? JSON.parse(req.body.variations) : undefined,
    };

    const product = await productService.createProduct(productData);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getRouteParam(req, 'id');
    const product = await productService.updateProduct(id, {
      ...req.body,
      price: req.body.price === undefined ? undefined : Number(req.body.price),
      originalPrice: req.body.originalPrice === undefined
        ? undefined
        : req.body.originalPrice === null || req.body.originalPrice === ''
          ? null
          : Number(req.body.originalPrice),
      featured: req.body.featured === undefined ? undefined : Boolean(req.body.featured),
      featuredExpiry: req.body.featuredExpiry === undefined
        ? undefined
        : req.body.featuredExpiry
          ? new Date(req.body.featuredExpiry)
          : null,
      promotionDiscountValue: req.body.promotionDiscountValue === undefined
        ? undefined
        : req.body.promotionDiscountValue === null || req.body.promotionDiscountValue === ''
          ? null
          : Number(req.body.promotionDiscountValue),
      promotionStartsAt: req.body.promotionStartsAt === undefined
        ? undefined
        : req.body.promotionStartsAt
          ? new Date(req.body.promotionStartsAt)
          : null,
      promotionEndsAt: req.body.promotionEndsAt === undefined
        ? undefined
        : req.body.promotionEndsAt
          ? new Date(req.body.promotionEndsAt)
          : null,
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getRouteParam(req, 'id');
    await productService.deleteProduct(id);

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};