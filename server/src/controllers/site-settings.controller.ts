import { Request, Response } from 'express';
import * as siteSettingsService from '../services/site-settings.service';
import { uploadToCloudinary } from '../services/upload.service';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const parseLocation = (body: unknown) => {
  if (!isRecord(body)) {
    throw new Error('Location details are required.');
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const hours = typeof body.hours === 'string' ? body.hours.trim() : '';
  const mapUrl = typeof body.mapUrl === 'string' ? body.mapUrl.trim() : '';
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  if (!name || name.length > 100 || !address || address.length > 300) {
    throw new Error('A location name and address are required.');
  }
  if (mapUrl && !/^https?:\/\//i.test(mapUrl)) {
    throw new Error('Map link must be a valid HTTP or HTTPS URL.');
  }

  return {
    name,
    address,
    isOpen: body.isOpen === true,
    phone: phone || null,
    hours: hours || null,
    mapUrl: mapUrl || null,
    image: image || null,
  };
};

export const getHomepageContent = async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json({ success: true, data: await siteSettingsService.getHomepageContent() });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveHomepageContent = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isRecord(req.body)) {
      res.status(400).json({ success: false, message: 'Homepage content must be an object.' });
      return;
    }
    const data = await siteSettingsService.saveHomepageContent(req.body);
    res.json({ success: true, message: 'Homepage content saved.', data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getPolicies = async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json({ success: true, data: await siteSettingsService.getPolicies() });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const savePolicies = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isRecord(req.body)) {
      res.status(400).json({ success: false, message: 'Policy settings must be an object.' });
      return;
    }
    const data = await siteSettingsService.savePolicies(req.body);
    res.json({ success: true, message: 'Company policies saved.', data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getLocations = async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json({ success: true, data: await siteSettingsService.getLocations() });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveLocation = async (req: Request, res: Response): Promise<void> => {
  try {
    const location = parseLocation(req.body);
    const id = typeof req.params.id === 'string' ? req.params.id : null;
    const data = id
      ? await siteSettingsService.updateLocation(id, location)
      : await siteSettingsService.createLocation(location);
    res.status(id ? 200 : 201).json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteLocation = async (req: Request, res: Response): Promise<void> => {
  try {
    if (typeof req.params.id !== 'string') {
      res.status(400).json({ success: false, message: 'A valid location ID is required.' });
      return;
    }
    await siteSettingsService.deleteLocation(req.params.id);
    res.json({ success: true, message: 'Location deleted.' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const uploadLocationImage = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'Choose an image to upload.' });
      return;
    }
    const image = await uploadToCloudinary(req.file.buffer, 'timmylux/locations');
    res.json({ success: true, data: { image } });
  } catch (error: any) {
    res.status(502).json({ success: false, message: error.message });
  }
};
