import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { generateToken } from '../utils/jwt';
import { uploadToCloudinary } from '../services/upload.service';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({
        success: false,
        message: 'Email, password, and name are required',
      });
      return;
    }

    const user = await authService.registerUser(email, password, name, phone);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email for verification code.',
      data: user,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
      return;
    }

    const result = await authService.verifyEmail(email, otp);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
      return;
    }

    const result = await authService.loginUser(email, password);

    // Set HTTP-only cookie
    res.cookie('jwt', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: result.user,
    });
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: error.message,
    });
  }
};

export const logout = (req: Request, res: Response): void => {
  res.clearCookie('jwt');
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        message: 'Email is required',
      });
      return;
    }

    const result = await authService.requestPasswordReset(email);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      res.status(400).json({
        success: false,
        message: 'Token and password are required',
      });
      return;
    }

    const result = await authService.resetPassword(token, password);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await authService.getUserProfile(req.user!.userId);
    if (!user) throw new Error('User not found');
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { name, phone } = req.body;
    let profileImage;

    // Handle Cloudinary upload if a file was attached
    if (req.file) {
      profileImage = await uploadToCloudinary(req.file.buffer, 'timmylux/profiles');
    }

    const updatedUser = await authService.updateProfile(userId, { name, phone, profileImage });
    
    res.json({ 
      success: true, 
      message: 'Profile updated successfully', 
      data: updatedUser 
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
      return;
    }
    await authService.changePassword(req.user!.userId, currentPassword, newPassword);
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getPreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = await authService.getUserPreferences(req.user!.userId);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ success: false, message: 'Preferences must be an object.' });
      return;
    }

    const updates: {
      address?: {
        houseNumber?: string;
        street?: string;
        city?: string;
        lga?: string;
        state?: string;
      };
      notificationPrefs?: { email: boolean; push: boolean; sms: boolean };
    } = {};
    if (body.address && typeof body.address === 'object' && !Array.isArray(body.address)) {
      const address: NonNullable<typeof updates.address> = {};
      for (const key of ['houseNumber', 'street', 'city', 'lga', 'state'] as const) {
        if (typeof body.address[key] === 'string') {
          address[key] = body.address[key].slice(0, 200);
        }
      }
      updates.address = address;
    }
    if (body.notificationPrefs && typeof body.notificationPrefs === 'object' && !Array.isArray(body.notificationPrefs)) {
      const { email, push, sms } = body.notificationPrefs;
      if ([email, push, sms].every((value) => typeof value === 'boolean')) {
        updates.notificationPrefs = { email, push, sms };
      }
    }
    if (!Object.keys(updates).length) {
      res.status(400).json({ success: false, message: 'No valid profile preferences were provided.' });
      return;
    }

    const data = await authService.updateUserPreferences(req.user!.userId, updates);
    res.json({ success: true, message: 'Preferences saved.', data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};