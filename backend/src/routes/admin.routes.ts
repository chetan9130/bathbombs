import { adminReviewController } from '../controllers/admin-review.controller';
import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { orderController } from '../controllers/order.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { adminLimiter } from '../middlewares/rateLimit.middleware';
import {
  updateUserSchema,
  updateUserRoleSchema,
  listUsersSchema,
  addStaffSchema,
} from '../validation/admin.validation';
import {
  updateShowcaseCardSchema,
  createShowcaseCardSchema,
  updateStorefrontBannersSchema,
  updateFullStorefrontSchema,
  updateHeroSchema,
  createBenefitTileSchema,
  updateBenefitTileSchema,
  updateValuePropositionSchema,
  updateAboutContentSchema,
  createFaqSchema,
  updateFaqSchema,
  updateFooterSchema,
} from '../validation/storefront.validation';
import { uploadImageMiddleware } from '../middlewares/upload.middleware';

const handleMulterUpload = (req: any, res: any, next: any) => {
  if (req.is('multipart/form-data')) {
    uploadImageMiddleware.any()(req, res, (err) => {
      if (err) return next(err);
      if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        req.file = req.files[0];
      }
      next();
    });
  } else {
    next();
  }
};
import {
  createProductSchema,
  updateProductSchema,
} from '../validation/product.validation';
import {
  analyticsReportSchema,
  adminCommissionLedgerSchema,
  exportCsvSchema,
} from '../validation/analytics.validation';
import {
  listOrdersSchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
  createFulfillmentSchema,
  createOrderNoteSchema,
  processOrderRefundSchema,
} from '../validation/order.validation';
import { analyticsController } from '../controllers/analytics.controller';
import { settingsController } from '../controllers/settings.controller';
import { updateSettingsSchema } from '../validation/settings.validation';
import { membershipController } from '../controllers/membership.controller';
import { appraisalController } from '../controllers/appraisal.controller';
import { videoController } from '../controllers/video.controller';
import {
  listMembershipsQuerySchema,
  updateMembershipStatusSchema,
  updateMembershipPricingSchema,
  createMembershipPlanSchema,
  updateMembershipPlanSchema,
} from '../validation/membership.validation';
import {
  listAppraisalsQuerySchema,
  createAppraisalSchema,
  updateAppraisalSchema,
  updateCustomerSubmissionSchema,
} from '../validation/appraisal.validation';
import { UserRole } from '@prisma/client';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';

export const adminRouter = Router();


// Protect all admin routes with authentication, ADMIN or STAFF role check, and admin write rate limiting
adminRouter.use(authenticate, requireRole(UserRole.ADMIN, UserRole.STAFF), adminLimiter);
// Enforce sensitive controls on every alias, including direct API requests.
adminRouter.use((req, res, next) => {
  const isAdminOnlyPath = /^\/(settings|store-settings|system-settings|staff)(\/|$)/.test(req.path);
  const isSensitiveMutation =
    req.method !== 'GET' &&
    (/^\/(users|commission|memberships|representatives|discounts|storefront\/reset|appraisals\/clear|appraisals\/reset)(\/|$)/.test(req.path) ||
      /^\/orders\/[^/]+\/refund(\/|$)/.test(req.path));
  const isDestructiveDelete =
    req.method === 'DELETE' &&
    (/^\/(representatives|affiliates|appraisals|orders)(\/|$)/.test(req.path));

  if (isAdminOnlyPath || isSensitiveMutation || isDestructiveDelete) {
    return requireRole(UserRole.ADMIN)(req, res, next);
  }
  next();
});

/**
 * @openapi
 * /api/admin/users:
 *   get:
 *     summary: List and search users
 *     description: Retrieve a paginated list of users with optional filtering by search keyword and role. Requires ADMIN role.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page (max 100)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by email, firstName, or lastName
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [CUSTOMER, AFFILIATE, STAFF, ADMIN]
 *         description: Filter by user role
 *     responses:
 *       200:
 *         description: Paginated users list.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden - Insufficient permissions.
 */
adminRouter.get('/users', validateRequest(listUsersSchema), (req, res, next) => {
  adminController.listUsers(req, res, next);
});

/**
 * @openapi
 * /api/admin/users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User found.
 *       404:
 *         description: User not found.
 */
adminRouter.get('/users/:id', (req, res, next) => {
  adminController.getUserById(req, res, next);
});

/**
 * @openapi
 * /api/admin/users/{id}:
 *   patch:
 *     summary: Update user details
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User updated successfully.
 */
adminRouter.patch('/users/:id', validateRequest(updateUserSchema), (req, res, next) => {
  adminController.updateUser(req, res, next);
});

adminRouter.post('/users/:id/avatar', handleMulterUpload, (req, res, next) => {
  adminController.uploadUserAvatar(req, res, next);
});

adminRouter.post('/representatives/:id/avatar', handleMulterUpload, (req, res, next) => {
  adminController.uploadUserAvatar(req, res, next);
});

/**
 * @openapi
 * /api/admin/users/{id}/role:
 *   patch:
 *     summary: Update user role
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User role updated successfully.
 */
adminRouter.patch(
  '/users/:id/role',
  validateRequest(updateUserRoleSchema),
  (req, res, next) => {
    adminController.updateUserRole(req, res, next);
  }
);

// --- Representative Management & Approval Endpoints ---
adminRouter.get(
  '/representatives',
  (req, res, next) => {
    adminController.listRepresentatives(req, res, next);
  }
);

adminRouter.post(
  '/representatives/:id/approve',
  (req, res, next) => {
    adminController.approveRepresentative(req, res, next);
  }
);

adminRouter.post(
  '/representatives/:id/reject',
  (req, res, next) => {
    adminController.rejectRepresentative(req, res, next);
  }
);

adminRouter.delete(
  '/representatives/:id',
  (req, res, next) => {
    adminController.deleteRepresentative(req, res, next);
  }
);

// --- Staff Account Administration (Super Admin only) ---
adminRouter.post(
  '/staff',
  requireRole(UserRole.ADMIN),
  validateRequest(addStaffSchema),
  (req, res, next) => {
    adminController.addStaffMember(req, res, next);
  }
);

adminRouter.patch(
  '/staff/:id',
  requireRole(UserRole.ADMIN),
  (req, res, next) => {
    adminController.updateStaffMember(req, res, next);
  }
);

adminRouter.put(
  '/staff/:id',
  requireRole(UserRole.ADMIN),
  (req, res, next) => {
    adminController.updateStaffMember(req, res, next);
  }
);

adminRouter.delete(
  '/staff/:id',
  requireRole(UserRole.ADMIN),
  (req, res, next) => {
    adminController.removeStaffMember(req, res, next);
  }
);

// --- Storefront Customization Endpoints (Admin only) ---

/**
 * @openapi
 * /api/admin/storefront:
 *   get:
 *     summary: Get complete storefront configuration for admin editing
 *     tags:
 *       - Admin Storefront
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Full storefront configuration including all sections.
 */
adminRouter.get('/storefront', (req, res, next) => {
  adminController.getStorefrontConfig(req, res, next);
});

/**
 * @openapi
 * /api/admin/storefront:
 *   put:
 *     summary: Publish complete storefront homepage configuration in bulk
 *     description: Matches "Publish to Storefront" action button to save all sections live at once.
 *     tags:
 *       - Admin Storefront
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Storefront configuration published successfully.
 */
adminRouter.put(
  '/storefront',
  validateRequest(updateFullStorefrontSchema),
  (req, res, next) => {
    adminController.updateFullStorefrontConfig(req, res, next);
  }
);

/**
 * @openapi
 * /api/admin/storefront/reset:
 *   post:
 *     summary: Reset all storefront content to system defaults
 *     description: Matches "Reset Defaults" button in admin suite.
 *     tags:
 *       - Admin Storefront
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Storefront defaults restored.
 */
adminRouter.post('/storefront/reset', (req, res, next) => {
  adminController.resetStorefrontDefaults(req, res, next);
});

// --- Tab 1: Hero & Benefit Quick-Action Tiles ---
adminRouter.patch(
  '/storefront/hero',
  validateRequest(updateHeroSchema),
  (req, res, next) => {
    adminController.updateHeroContent(req, res, next);
  }
);

adminRouter.post(
  '/storefront/hero/tiles',
  validateRequest(createBenefitTileSchema),
  (req, res, next) => {
    adminController.createBenefitTile(req, res, next);
  }
);

adminRouter.patch(
  '/storefront/hero/tiles/:id',
  validateRequest(updateBenefitTileSchema),
  (req, res, next) => {
    adminController.updateBenefitTile(req, res, next);
  }
);

adminRouter.delete('/storefront/hero/tiles/:id', (req, res, next) => {
  adminController.deleteBenefitTile(req, res, next);
});

// --- Tab 2: Priority Collections (Showcase Cards CRUD) ---
adminRouter.post(
  '/storefront/showcase',
  validateRequest(createShowcaseCardSchema),
  (req, res, next) => {
    adminController.createShowcaseCard(req, res, next);
  }
);

adminRouter.patch(
  '/storefront/showcase/:cardKey',
  validateRequest(updateShowcaseCardSchema),
  (req, res, next) => {
    adminController.updateShowcaseCard(req, res, next);
  }
);

adminRouter.delete('/storefront/showcase/:cardKey', (req, res, next) => {
  adminController.deleteShowcaseCard(req, res, next);
});

// --- Tab 3: Announcements & Promo Discount Alert ---
adminRouter.patch(
  '/storefront/banners',
  validateRequest(updateStorefrontBannersSchema),
  (req, res, next) => {
    adminController.updateStorefrontBanners(req, res, next);
  }
);

// --- Tab 4: Value Proposition & Guarantees ---
adminRouter.patch(
  '/storefront/value-proposition',
  validateRequest(updateValuePropositionSchema),
  (req, res, next) => {
    adminController.updateValueProposition(req, res, next);
  }
);

// --- Tab 5: About Brand Story & Craftsmanship ---
adminRouter.patch(
  '/storefront/about',
  validateRequest(updateAboutContentSchema),
  (req, res, next) => {
    adminController.updateAboutContent(req, res, next);
  }
);

// --- Tab 6: FAQ Catalog CRUD ---
adminRouter.post(
  '/storefront/faqs',
  validateRequest(createFaqSchema),
  (req, res, next) => {
    adminController.createFaq(req, res, next);
  }
);

adminRouter.patch(
  '/storefront/faqs/:id',
  validateRequest(updateFaqSchema),
  (req, res, next) => {
    adminController.updateFaq(req, res, next);
  }
);

adminRouter.delete('/storefront/faqs/:id', (req, res, next) => {
  adminController.deleteFaq(req, res, next);
});

// --- Tab 7: Storewide Footer & Legal ---
adminRouter.patch(
  '/storefront/footer',
  validateRequest(updateFooterSchema),
  (req, res, next) => {
    adminController.updateFooterContent(req, res, next);
  }
);

// --- Image Upload (Desktop/Mobile Hero Banners, Showcase Cards, Story Photo) ---
adminRouter.post(
  '/storefront/upload',
  handleMulterUpload,
  (req, res, next) => {
    adminController.uploadImage(req, res, next);
  }
);

adminRouter.post(
  '/storefront/upload-image',
  handleMulterUpload,
  (req, res, next) => {
    adminController.uploadImage(req, res, next);
  }
);

// --- Product Management Endpoints (Admin only) ---

/**
 * @openapi
 * /api/admin/products:
 *   post:
 *     summary: Create new product in catalog
 *     tags:
 *       - Admin Products
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Product created successfully.
 */
adminRouter.post('/products', validateRequest(createProductSchema), (req, res, next) => {
  adminController.createProduct(req, res, next);
});

/**
 * @openapi
 * /api/admin/products/{id}:
 *   patch:
 *     summary: Update product in catalog
 *     tags:
 *       - Admin Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product updated successfully.
 */
adminRouter.patch('/products/:id', validateRequest(updateProductSchema), (req, res, next) => {
  adminController.updateProduct(req, res, next);
});

/**
 * @openapi
 * /api/admin/products/{id}:
 *   delete:
 *     summary: Delete product from catalog
 *     tags:
 *       - Admin Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted successfully.
 */
adminRouter.delete('/products/:id', (req, res, next) => {
  adminController.deleteProduct(req, res, next);
});

// --- Collections Management Endpoints ---
adminRouter.get('/collections', (req, res, next) => {
  adminController.listCollections(req, res, next);
});
adminRouter.post('/collections', (req, res, next) => {
  adminController.createCollection(req, res, next);
});
adminRouter.patch('/collections/:id', (req, res, next) => {
  adminController.updateCollection(req, res, next);
});
adminRouter.put('/collections/:id', (req, res, next) => {
  adminController.updateCollection(req, res, next);
});
adminRouter.delete('/collections/:id', (req, res, next) => {
  adminController.deleteCollection(req, res, next);
});
adminRouter.get('/collections/:id/products', (req, res, next) => {
  adminController.getCollectionProducts(req, res, next);
});
adminRouter.post('/collections/:id/products', (req, res, next) => {
  adminController.assignProductToCollection(req, res, next);
});
adminRouter.delete('/collections/:id/products/:productId', (req, res, next) => {
  adminController.unassignProductFromCollection(req, res, next);
});

// --- Analytics, Financials & Reports Endpoints (Screenshot 1) ---

/**
 * @openapi
 * /api/admin/reports/analytics:
 *   get:
 *     summary: Get omnichannel analytics, shopper vs checkout conversion funnels, revenue trajectory, and commission liabilities
 *     description: Provides complete analytics dataset matching Admin > Reports dashboard with KPIs (Gross Sales, Traffic & Conversion, Membership MRR, Commission Liability), day-by-day revenue trajectory, shopper sessions vs checkouts, and commission tier distribution.
 *     tags:
 *       - Admin Analytics
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [7D, 30D, 90D, YTD]
 *           default: 7D
 *         description: Reporting timeframe filter
 *     responses:
 *       200:
 *         description: Full analytics report metrics.
 */
adminRouter.get(
  '/reports/analytics',
  validateRequest(analyticsReportSchema),
  analyticsController.getAnalyticsReport
);

adminRouter.get(
  '/analytics',
  validateRequest(analyticsReportSchema),
  analyticsController.getAnalyticsReport
);

/**
 * @openapi
 * /api/admin/reports/export:
 *   get:
 *     summary: Export reports or ledger data as CSV
 *     tags:
 *       - Admin Analytics
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [sales, ledger, affiliates]
 *           default: sales
 *     responses:
 *       200:
 *         description: CSV file download.
 */
adminRouter.get(
  '/reports/export',
  validateRequest(exportCsvSchema),
  analyticsController.exportReportsCsv
);

// --- Commission Central & Ledger Endpoints (Screenshot 2) ---

/**
 * @openapi
 * /api/admin/commission/central:
 *   get:
 *     summary: Get Commission Central overview, approved multi-tier schedule, and policy rules
 *     description: Returns the 6-tier schedule (20% direct, 5% L1, 4% L2, 3% L3, 2% L4, 1% L5), qualification policy ($125 threshold), and overall liabilities summary.
 *     tags:
 *       - Admin Commission Central
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Commission Central overview.
 */
adminRouter.get('/commission/central', analyticsController.getCommissionCentralOverview);

/**
 * @openapi
 * /api/admin/commission/ledger:
 *   get:
 *     summary: Get unilevel commission audit ledger table with multi-criteria filtering
 *     description: Search by rep, order #ILS, or customer; filter by ledger status and tier level (Direct & L1-L5).
 *     tags:
 *       - Admin Commission Central
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search rep name/handle, order number, or customer email
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [all, pending, available, paid, reversed, void, hold]
 *       - in: query
 *         name: tier
 *         schema:
 *           type: integer
 *           enum: [0, 1, 2, 3, 4, 5]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Filtered commission ledger records.
 */
adminRouter.get(
  '/commission/ledger',
  validateRequest(adminCommissionLedgerSchema),
  analyticsController.getAdminCommissionLedger
);

adminRouter.patch(
  '/commission/ledger/:id/status',
  analyticsController.updateAdminCommissionLedgerStatus
);

adminRouter.post(
  '/commission/ledger/batch-approve',
  analyticsController.batchApproveAdminCommissionLedger
);

// --- Orders & Fulfillment Management Endpoints (Admin only) ---

/**
 * @openapi
 * /api/admin/orders:
 *   get:
 *     summary: List and search all store orders with filters
 *     description: Retrieve paginated customer orders with multi-parameter filtering (order #, customer name/email, status, paymentStatus, and date range). Matches "Orders & Fulfillment" registry view.
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by order number, customer name, email, or item name
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by fulfillment/order status (all, processing, shipped, delivered, cancelled)
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *         description: Filter by payment status (all, paid, refunded, pending)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Paginated orders matching search/filters.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden - Admin role required.
 */
adminRouter.get('/orders', validateRequest(listOrdersSchema), (req, res, next) => {
  adminController.listOrders(req, res, next);
});

/**
 * @openapi
 * /api/admin/orders/{id}:
 *   get:
 *     summary: Get complete order details
 *     description: Returns complete order manifest, customer contact, delivery snapshots, items breakdown, fulfillments, notes, and refund records.
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID or Order Number (#ILS-...)
 *     responses:
 *       200:
 *         description: Detailed order record.
 *       404:
 *         description: Order not found.
 */
adminRouter.get('/orders/:id', validateRequest(orderIdParamSchema), (req, res, next) => {
  adminController.getOrderById(req, res, next);
});

/**
 * @openapi
 * /api/admin/orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Order status updated.
 */
adminRouter.patch('/orders/:id/status', validateRequest(updateOrderStatusSchema), (req, res, next) => {
  adminController.updateOrderStatus(req, res, next);
});

/**
 * @openapi
 * /api/admin/orders/{id}/fulfillment:
 *   post:
 *     summary: Update shipping carrier, tracking number, and mark as Shipped/Delivered
 *     description: Matches "Fulfillment & Tracking Controls" in AdminOrders modal. Records carrier (USPS, UPS, FedEx, DHL), tracking number, and tracking URL, updating order fulfillment status.
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - carrier
 *             properties:
 *               carrier:
 *                 type: string
 *                 example: USPS
 *               trackingNumber:
 *                 type: string
 *                 example: 940011189922315582
 *               trackingUrl:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [UNFULFILLED, PROCESSING, SHIPPED, DELIVERED, CANCELLED]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Fulfillment and tracking updated successfully.
 */
adminRouter.post(
  '/orders/:id/fulfillment',
  validateRequest(createFulfillmentSchema),
  (req, res, next) => {
    adminController.createOrUpdateFulfillment(req, res, next);
  }
);

/**
 * @openapi
 * /api/admin/orders/{id}/notes:
 *   post:
 *     summary: Add an internal or customer-visible order note
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - note
 *             properties:
 *               note:
 *                 type: string
 *               isCustomerVisible:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       201:
 *         description: Note recorded successfully.
 */
adminRouter.post('/orders/:id/notes', validateRequest(createOrderNoteSchema), (req, res, next) => {
  adminController.addOrderNote(req, res, next);
});

/**
 * @openapi
 * /api/admin/orders/{id}/refund:
 *   post:
 *     summary: Issue full or partial order refund
 *     description: Matches "Process Order Refund" drawer in AdminOrders. Records refund record, updates payment status, restocks inventory (if requested), and handles commission reversals.
 *     tags:
 *       - Admin Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 49.99
 *               reason:
 *                 type: string
 *                 example: Customer return requested
 *               restockInventory:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       200:
 *         description: Refund processed and recorded successfully.
 */
adminRouter.post(
  '/orders/:id/refund',
  validateRequest(processOrderRefundSchema),
  (req, res, next) => {
    adminController.processOrderRefund(req, res, next);
  }
);

adminRouter.delete(
  '/orders/:id',
  validateRequest(orderIdParamSchema),
  (req, res, next) => {
    orderController.deleteOrder(req, res, next);
  }
);

// --- System Configuration & Store Settings Endpoints (Admin Settings Suite) ---

/**
 * @openapi
 * /api/admin/settings:
 *   get:
 *     summary: Get complete system settings and store configuration
 *     description: Retrieve all system configuration and rules matching Admin Settings dashboard, including referral attribution cookie window, restricted rep usernames, onboarding starter kits, payment gateways & webhooks, transactional email relay, and top banner & site announcement copy.
 *     tags:
 *       - Admin Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Full system configuration and rules.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     settings:
 *                       $ref: '#/components/schemas/SystemSettings'
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden - Admin role required.
 */
adminRouter.get('/settings', (req, res, next) => {
  settingsController.getSettings(req, res, next);
});

adminRouter.get('/store-settings', (req, res, next) => {
  settingsController.getSettings(req, res, next);
});

adminRouter.get('/system-settings', (req, res, next) => {
  settingsController.getSettings(req, res, next);
});

/**
 * @openapi
 * /api/admin/settings:
 *   put:
 *     summary: Update complete system configuration and rules
 *     description: Matches the "SAVE CHANGES" button on Admin Settings. Updates attribution cookie windows, reserved handles, starter bundles, email providers, payment gateways, and announcement copy.
 *     tags:
 *       - Admin Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateSystemSettings'
 *     responses:
 *       200:
 *         description: System settings updated successfully.
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden - Admin role required.
 */
adminRouter.put('/settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

adminRouter.put('/store-settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

adminRouter.put('/system-settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

/**
 * @openapi
 * /api/admin/settings:
 *   patch:
 *     summary: Partially update system configuration and rules
 *     tags:
 *       - Admin Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateSystemSettings'
 *     responses:
 *       200:
 *         description: System settings updated successfully.
 */
adminRouter.patch('/settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

adminRouter.patch('/store-settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

adminRouter.patch('/system-settings', validateRequest(updateSettingsSchema), (req, res, next) => {
  settingsController.updateSettings(req, res, next);
});

/**
 * @openapi
 * /api/admin/settings/reset:
 *   post:
 *     summary: Reset system settings to platform defaults
 *     description: Restores default system configuration matching platform initial values.
 *     tags:
 *       - Admin Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System settings reset to defaults.
 */
adminRouter.post('/settings/reset', (req, res, next) => {
  settingsController.resetSettings(req, res, next);
});

adminRouter.post('/store-settings/reset', (req, res, next) => {
  settingsController.resetSettings(req, res, next);
});

adminRouter.post('/system-settings/reset', (req, res, next) => {
  settingsController.resetSettings(req, res, next);
});

/**
 * @openapi
 * /api/admin/settings/starter-kits:
 *   get:
 *     summary: Get representative onboarding starter kits
 *     tags:
 *       - Admin Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of onboarding starter kits.
 */
adminRouter.get('/settings/starter-kits', (req, res, next) => {
  settingsController.getStarterKits(req, res, next);
});

// ─── VIP MEMBERSHIPS (ADMIN) ──────────────────────────────────────────────────

/**
 * @openapi
 * /api/admin/memberships:
 *   get:
 *     summary: List representative memberships
 *     description: Retrieve representative subscriptions with filtering by rep name, plan, and status.
 *     tags:
 *       - Admin Memberships
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by rep name, email, or @username
 *       - in: query
 *         name: plan
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of memberships, plans, and metrics.
 */
adminRouter.get('/memberships', validateRequest(listMembershipsQuerySchema), (req, res, next) => {
  membershipController.listAdminMemberships(req, res, next);
});

adminRouter.get('/memberships/plans', (req, res, next) => {
  membershipController.listMembershipPlans(req, res, next);
});

adminRouter.post('/memberships/plans', validateRequest(createMembershipPlanSchema), (req, res, next) => {
  membershipController.createMembershipPlan(req, res, next);
});

adminRouter.patch('/memberships/plans/:id', validateRequest(updateMembershipPlanSchema), (req, res, next) => {
  membershipController.updateMembershipPlan(req, res, next);
});

adminRouter.get('/memberships/pricing', (req, res, next) => {
  membershipController.getMembershipPricing(req, res, next);
});

adminRouter.put('/memberships/pricing', validateRequest(updateMembershipPricingSchema), (req, res, next) => {
  membershipController.updateMembershipPricing(req, res, next);
});

adminRouter.post('/memberships', (req, res, next) => {
  membershipController.assignMembership(req, res, next);
});

adminRouter.patch('/memberships/:id/status', validateRequest(updateMembershipStatusSchema), (req, res, next) => {
  membershipController.updateMembershipStatus(req, res, next);
});

adminRouter.patch('/memberships/:id', (req, res, next) => {
  membershipController.updateMembershipStatus(req, res, next);
});

adminRouter.delete('/memberships/:id', (req, res, next) => {
  membershipController.deleteMembership(req, res, next);
});

// ─── JEWELRY APPRAISALS (ADMIN) ───────────────────────────────────────────────

/**
 * @openapi
 * /api/admin/appraisals:
 *   get:
 *     summary: List jewelry appraisal codes and submissions
 *     description: Retrieve registered appraisal codes and customer submissions with KPI stats.
 *     tags:
 *       - Admin Appraisals
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tab
 *         schema:
 *           type: string
 *           enum: [certificates, submissions, all]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Appraisal records, submissions, and statistics.
 */
adminRouter.get('/appraisals', validateRequest(listAppraisalsQuerySchema), (req, res, next) => {
  appraisalController.listAdminAppraisals(req, res, next);
});

adminRouter.get('/appraisals/stats', (req, res, next) => {
  appraisalController.getAppraisalStats(req, res, next);
});

adminRouter.post('/appraisals', validateRequest(createAppraisalSchema), (req, res, next) => {
  appraisalController.createAppraisal(req, res, next);
});

adminRouter.post('/appraisals/clear', (req, res, next) => {
  appraisalController.clearAppraisals(req, res, next);
});

adminRouter.delete('/appraisals', (req, res, next) => {
  appraisalController.clearAppraisals(req, res, next);
});

adminRouter.post('/appraisals/reset', (req, res, next) => {
  appraisalController.resetAppraisals(req, res, next);
});

// Customer submissions management
adminRouter.get('/appraisals/submissions', validateRequest(listAppraisalsQuerySchema), (req, res, next) => {
  req.query.tab = 'submissions';
  appraisalController.listAdminAppraisals(req, res, next);
});

adminRouter.get('/appraisals/submissions/:id', (req, res, next) => {
  appraisalController.getSubmissionById(req, res, next);
});

adminRouter.patch('/appraisals/submissions/:id', validateRequest(updateCustomerSubmissionSchema), (req, res, next) => {
  appraisalController.updateCustomerSubmission(req, res, next);
});

adminRouter.delete('/appraisals/submissions/:id', (req, res, next) => {
  appraisalController.deleteCustomerSubmission(req, res, next);
});

adminRouter.delete('/appraisals/submissions', (req, res, next) => {
  req.query.scope = 'submissions';
  appraisalController.clearAppraisals(req, res, next);
});

// Single appraisal item endpoints
adminRouter.get('/appraisals/:id', (req, res, next) => {
  appraisalController.getAppraisalById(req, res, next);
});

adminRouter.patch('/appraisals/:id', validateRequest(updateAppraisalSchema), (req, res, next) => {
  appraisalController.updateAppraisal(req, res, next);
});

adminRouter.put('/appraisals/:id', validateRequest(updateAppraisalSchema), (req, res, next) => {
  appraisalController.updateAppraisal(req, res, next);
});

adminRouter.delete('/appraisals/:id', (req, res, next) => {
  appraisalController.deleteAppraisal(req, res, next);
});

// ─── REVIEWS MODERATION (ADMIN) ──────────────────────────────────────────────
adminRouter.get('/reviews', (req, res, next) => {
  adminReviewController.listAdminReviews(req, res, next);
});

adminRouter.get('/reviews/stats', (req, res, next) => {
  adminReviewController.getAdminReviewStats(req, res, next);
});

adminRouter.get('/reviews/:id', (req, res, next) => {
  adminReviewController.getAdminReviewById(req, res, next);
});

adminRouter.patch('/reviews/:id/approve', (req, res, next) => {
  adminReviewController.updateAdminReviewApproval(req, res, next);
});

adminRouter.patch('/reviews/:id', (req, res, next) => {
  adminReviewController.updateAdminReview(req, res, next);
});

adminRouter.delete('/reviews/:id', (req, res, next) => {
  adminReviewController.deleteAdminReview(req, res, next);
});

// ─── DISCOUNT / PROMO CODES (ADMIN) ──────────────────────────────────────────
const DEFAULT_DISCOUNT_COUPONS = [
  {
    code: 'SURPRISE15',
    description: '15% off surprise order ($40+)',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    minOrderAmount: 40,
    maxUses: 1000,
    endDate: new Date('2027-12-31T23:59:59.000Z'),
  },
  {
    code: 'VIPGOLD',
    description: '20% off VIP order ($75+)',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minOrderAmount: 75,
    maxUses: 500,
    endDate: new Date('2027-12-31T23:59:59.000Z'),
  },
  {
    code: 'WELCOME10',
    description: '10% welcome discount ($25+)',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 25,
    maxUses: 2000,
    endDate: new Date('2027-12-31T23:59:59.000Z'),
  },
];

async function ensureDefaultCouponsSeeded() {
  const count = await prisma.discount_coupons.count();
  if (count === 0) {
    const now = new Date();
    for (const def of DEFAULT_DISCOUNT_COUPONS) {
      await prisma.discount_coupons.upsert({
        where: { code: def.code },
        update: {},
        create: {
          id: crypto.randomUUID(),
          code: def.code,
          description: def.description,
          discountType: def.discountType,
          discountValue: def.discountValue,
          minOrderAmount: def.minOrderAmount,
          maxUses: def.maxUses,
          endDate: def.endDate,
          isActive: true,
          updatedAt: now,
        },
      });
    }
  }
}

function mapCouponToAdminDTO(c: any) {
  return {
    id: c.id,
    code: c.code,
    discountPercent: Number(c.discountValue) || 0,
    minSpend: Number(c.minOrderAmount) || 0,
    usageCount: Number(c.currentUses) || 0,
    maxUsage: c.maxUses ?? undefined,
    expiresAt: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : '2027-12-31',
    active: Boolean(c.isActive),
  };
}

adminRouter.get('/discounts', async (_req, res, next) => {
  try {
    await ensureDefaultCouponsSeeded();
    const coupons = await prisma.discount_coupons.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({
      status: 'success',
      data: { discounts: coupons.map(mapCouponToAdminDTO) },
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/discounts', async (req, res, next) => {
  try {
    const rawCode = String(req.body.code || '').trim().toUpperCase();
    if (!rawCode) {
      res.status(400).json({ status: 'error', message: 'Discount code is required' });
      return;
    }
    const discountPercent = Math.min(100, Math.max(1, Number(req.body.discountPercent) || 10));
    const minSpend = Math.max(0, Number(req.body.minSpend) || 0);
    const maxUsage = req.body.maxUsage !== undefined && req.body.maxUsage !== null ? Number(req.body.maxUsage) : null;
    const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : new Date('2027-12-31T23:59:59.000Z');
    const active = req.body.active !== false;
    const now = new Date();

    const coupon = await prisma.discount_coupons.upsert({
      where: { code: rawCode },
      update: {
        discountType: 'PERCENTAGE',
        discountValue: discountPercent,
        minOrderAmount: minSpend,
        maxUses: maxUsage,
        endDate: isNaN(expiresAt.getTime()) ? new Date('2027-12-31T23:59:59.000Z') : expiresAt,
        isActive: active,
        updatedAt: now,
      },
      create: {
        id: crypto.randomUUID(),
        code: rawCode,
        description: `${discountPercent}% off promo code`,
        discountType: 'PERCENTAGE',
        discountValue: discountPercent,
        minOrderAmount: minSpend,
        maxUses: maxUsage,
        endDate: isNaN(expiresAt.getTime()) ? new Date('2027-12-31T23:59:59.000Z') : expiresAt,
        isActive: active,
        updatedAt: now,
      },
    });

    res.status(201).json({
      status: 'success',
      data: { discount: mapCouponToAdminDTO(coupon) },
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/discounts/:id/toggle', async (req, res, next) => {
  try {
    const existing = await prisma.discount_coupons.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Discount code not found' });
      return;
    }
    const updated = await prisma.discount_coupons.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive, updatedAt: new Date() },
    });
    res.status(200).json({
      status: 'success',
      data: { discount: mapCouponToAdminDTO(updated) },
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/discounts/:id', async (req, res, next) => {
  try {
    await prisma.discount_coupons.delete({ where: { id: req.params.id } });
    res.status(200).json({ status: 'success', message: 'Discount code deleted' });
  } catch (error) {
    next(error);
  }
});

// ─── YouTube Videos Auto-Sync & Management ───
adminRouter.get('/videos', videoController.getAdminOverview);
adminRouter.post('/videos/sync', requireRole(UserRole.ADMIN), videoController.triggerSync);
adminRouter.patch('/videos/config', requireRole(UserRole.ADMIN), videoController.updateConfig);
adminRouter.patch('/videos/:videoId/visibility', requireRole(UserRole.ADMIN), videoController.updateVideoVisibility);
