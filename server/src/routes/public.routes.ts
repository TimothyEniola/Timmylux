import { Router } from 'express';
import * as customController from '../controllers/custom.controller';
import * as academyController from '../controllers/academy.controller';
import * as adminController from '../controllers/admin.controller';
import * as eventController from '../controllers/event.controller';
import * as paymentSettingsController from '../controllers/payment-settings.controller';
import * as siteSettingsController from '../controllers/site-settings.controller';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

// Custom requests
router.post(
  '/custom-request',
  upload.array('images', 5),
  customController.submitCustomRequest
);

// Academy application
router.post('/academy/apply', academyController.submitApplication);

// Public events
router.get('/events', eventController.getPublicEvents);
router.get('/events/:id/game', eventController.getGame);
router.post('/events/:id/tickets/initialize', eventController.initializeTicketPayment);
router.get('/events/tickets/verify/:reference', eventController.verifyTicketPayment);

// Public coupon verification
router.get('/coupons/verify/:code', adminController.verifyCoupon);
router.get('/payment-settings/bank-transfer', paymentSettingsController.getBankTransferSettings);
router.get('/homepage-content', siteSettingsController.getHomepageContent);
router.get('/locations', siteSettingsController.getLocations);
router.get('/policies', siteSettingsController.getPolicies);

export default router;