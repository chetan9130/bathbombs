import { Router } from 'express';
import { appraisalController } from '../controllers/appraisal.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { uploadImageMiddleware } from '../middlewares/upload.middleware';
import { appraisalLookupLimiter } from '../middlewares/rateLimit.middleware';
import { UserRole } from '@prisma/client';
import {
  submitCustomerAppraisalSchema,
  lookupAppraisalCodeSchema,
  listAppraisalsQuerySchema,
} from '../validation/appraisal.validation';

import fs from 'fs';
import { hasValidImageMagicBytes } from '../middlewares/upload.middleware';

const handleMulterUpload = (req: any, res: any, next: any) => {
  if (req.is('multipart/form-data')) {
    uploadImageMiddleware.any()(req, res, async (err) => {
      if (err) return next(err);
      if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        const validUrls: string[] = [];
        for (const f of req.files as Express.Multer.File[]) {
          try {
            const fd = await fs.promises.open(f.path, 'r');
            const header = Buffer.alloc(12);
            await fd.read(header, 0, 12, 0);
            await fd.close();
            if (!hasValidImageMagicBytes(header)) {
              await fs.promises.unlink(f.path).catch(() => {});
              return res.status(400).json({
                status: 'error',
                message: 'Uploaded file content does not match a valid JPG, PNG, WebP, or GIF image.',
              });
            }
            validUrls.push(`/uploads/${f.filename}`);
          } catch {
            await fs.promises.unlink(f.path).catch(() => {});
            return res.status(400).json({ status: 'error', message: 'Invalid uploaded image file.' });
          }
        }
        if (!req.body.images) req.body.images = [];
        if (Array.isArray(req.body.images)) {
          req.body.images.push(...validUrls);
        } else {
          req.body.images = [req.body.images, ...validUrls];
        }
        if (!req.body.photoPreviews) req.body.photoPreviews = req.body.images;
      }
      next();
    });
  } else {
    next();
  }
};

export const appraisalRouter = Router();

/**
 * Customer Appraisal Submissions Listing & Detail (Protected: Admin/Staff only)
 */
appraisalRouter.get(
  '/submissions',
  authenticate,
  requireRole(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(listAppraisalsQuerySchema),
  (req, res, next) => {
    req.query.tab = 'submissions';
    appraisalController.listAdminAppraisals(req, res, next);
  }
);
appraisalRouter.get(
  '/submissions/:id',
  authenticate,
  requireRole(UserRole.ADMIN, UserRole.STAFF),
  appraisalController.getSubmissionById
);

/**
 * Public Customer Lookup Endpoints
 * Supports /verify/:code, /lookup/:code, and /:code
 */
appraisalRouter.get('/verify/:code', appraisalLookupLimiter, validateRequest(lookupAppraisalCodeSchema), appraisalController.lookupAppraisalCode);
appraisalRouter.get('/lookup/:code', appraisalLookupLimiter, validateRequest(lookupAppraisalCodeSchema), appraisalController.lookupAppraisalCode);
appraisalRouter.get('/:code', appraisalLookupLimiter, validateRequest(lookupAppraisalCodeSchema), appraisalController.lookupAppraisalCode);

/**
 * Customer Appraisal Submission from Storefront (/appraise-your-jewelry)
 */
appraisalRouter.post('/submit', appraisalLookupLimiter, handleMulterUpload, validateRequest(submitCustomerAppraisalSchema), appraisalController.submitCustomerAppraisal);
appraisalRouter.post('/', appraisalLookupLimiter, handleMulterUpload, validateRequest(submitCustomerAppraisalSchema), appraisalController.submitCustomerAppraisal);
