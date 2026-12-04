import { Request, Response, NextFunction } from 'express';
import * as membershipService from '../services/membership.service';

export const listAdminMemberships = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await membershipService.listAdminMemberships(req.query as any);
    res.status(200).json({
      status: 'success',
      connected: true,
      data: result,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMembershipStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { status } = req.body;
    const updated = await membershipService.updateMembershipStatus(id, status);
    res.status(200).json({
      status: 'success',
      message: 'Membership status updated successfully',
      data: { membership: updated },
    });
  } catch (error) {
    next(error);
  }
};

export const getMembershipPricing = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const pricing = await membershipService.getMembershipPricingConfig();
    res.status(200).json({
      status: 'success',
      data: {
        ...pricing,
        pricing,
      },
      pricing,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMembershipPricing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await membershipService.updateMembershipPricingConfig(req.body);
    res.status(200).json({
      status: 'success',
      message: 'Membership pricing updated successfully',
      data: {
        ...updated,
        pricing: updated,
      },
      pricing: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const listMembershipPlans = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plans = await membershipService.listMembershipPlans();
    res.status(200).json({
      status: 'success',
      data: { plans },
      plans,
    });
  } catch (error) {
    next(error);
  }
};

export const createMembershipPlan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plan = await membershipService.createMembershipPlan(req.body);
    res.status(201).json({
      status: 'success',
      message: 'Membership plan created successfully',
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMembershipPlan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const plan = await membershipService.updateMembershipPlan(id, req.body);
    res.status(200).json({
      status: 'success',
      message: 'Membership plan updated successfully',
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

export const assignMembership = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userId, planId, status } = req.body;
    const membership = await membershipService.assignMembership(userId, planId, status);
    res.status(201).json({
      status: 'success',
      message: 'Membership assigned successfully',
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMembership = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    await membershipService.deleteMembership(id);
    res.status(200).json({
      status: 'success',
      message: 'Membership cancelled; history retained',
    });
  } catch (error) {
    next(error);
  }
};

export const getMyMembership = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }
    const result = await membershipService.getMyMembership(userId);
    res.status(200).json({
      status: 'success',
      data: result,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const MEMBERSHIP_ALLOWED_ORIGINS = [
  'https://ilovesurprises.com',
  'https://www.ilovesurprises.com',
  'https://177.7.41.135',
  'http://177.7.41.135',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

const STARTER_KIT_CATALOG: Record<string, { name: string; priceCents: number; description: string }> = {
  'kit-standard': {
    name: 'Essential Launch Starter Kit',
    priceCents: 4900,
    description: 'Reveal candle, surprise ring candle, 2 bath bombs, and digital launch guides.',
  },
  'kit-pro': {
    name: 'Pro Ambassador Starter Kit',
    priceCents: 9900,
    description: '4 best-selling cash candles, 2 bath bombs, 2 wax melts, scent strips & catalogs.',
  },
};

const resolveMembershipCheckoutItem = async (planId: string) => {
  const plans = await membershipService.listMembershipPlans();
  const dbPlan = plans.find((p: any) => p.id === planId || p.slug === planId);
  if (dbPlan) {
    return {
      resolvedPlanId: dbPlan.id,
      name: `${dbPlan.name} Membership`,
      description: dbPlan.description || 'I Love Surprises Representative Membership',
      amountCents: Math.round(Number(dbPlan.price) * 100),
    };
  }

  const pricing = await membershipService.getMembershipPricingConfig();
  const monthly = Number(pricing.monthlyPrice || 19.99);
  const sixDiscount = Number(pricing.sixMonthDiscount ?? 10);
  const twelveDiscount = Number(pricing.twelveMonthDiscount ?? 15);
  const findByInterval = (interval: string) =>
    plans.find((p: any) => String(p.interval || '').toUpperCase() === interval)?.id;

  if (planId === 'six_month' || planId === 'semi_annual') {
    const total = Number((monthly * 6 * (1 - sixDiscount / 100)).toFixed(2));
    return {
      resolvedPlanId: findByInterval('6_MONTH') || plans[0]?.id || planId,
      name: '6-Month Prepaid Representative Membership',
      description: `6 months prepaid (${sixDiscount}% savings)`,
      amountCents: Math.round(total * 100),
    };
  }
  if (planId === 'twelve_month' || planId === 'annual') {
    const total = Number((monthly * 12 * (1 - twelveDiscount / 100)).toFixed(2));
    return {
      resolvedPlanId: findByInterval('ANNUAL') || plans[0]?.id || planId,
      name: '12-Month Annual VIP Representative Membership',
      description: `12 months prepaid (${twelveDiscount}% savings)`,
      amountCents: Math.round(total * 100),
    };
  }
  if (planId === 'monthly') {
    return {
      resolvedPlanId: findByInterval('MONTHLY') || plans[0]?.id || planId,
      name: 'Monthly Representative License',
      description: 'Representative storefront & 5-level commission license',
      amountCents: Math.round(monthly * 100),
    };
  }

  return null;
};

export const createMembershipCheckout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const userEmail = (req as any).user?.email;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }
    const { planId, starterKitId } = req.body;
    const resolved = await resolveMembershipCheckoutItem(planId);
    if (!resolved) {
      res.status(404).json({ status: 'error', message: 'Membership plan not found' });
      return;
    }
    const { config } = await import('../config/env');
    if (!config.stripeSecretKey) {
      res.status(503).json({ status: 'error', message: 'Payment gateway is not configured on the server.' });
      return;
    }
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(config.stripeSecretKey);

    const requestOrigin = req.get('origin')?.replace(/\/+$/, '');
    const baseUrl =
      requestOrigin && MEMBERSHIP_ALLOWED_ORIGINS.includes(requestOrigin)
        ? requestOrigin
        : config.frontendUrl.replace(/\/+$/, '');

    const lineItems: Array<{
      quantity: number;
      price_data: {
        currency: string;
        unit_amount: number;
        product_data: { name: string; description?: string };
      };
    }> = [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: resolved.amountCents,
          product_data: {
            name: resolved.name,
            description: resolved.description,
          },
        },
      },
    ];

    if (starterKitId && STARTER_KIT_CATALOG[starterKitId]) {
      const kit = STARTER_KIT_CATALOG[starterKitId];
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: kit.priceCents,
          product_data: {
            name: kit.name,
            description: kit.description,
          },
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: userId,
      customer_email: userEmail || undefined,
      line_items: lineItems,
      metadata: {
        type: 'membership',
        planId: resolved.resolvedPlanId,
        requestedPlan: planId,
        starterKitId: starterKitId || '',
        userId,
      },
      success_url: `${baseUrl}/affiliate?membership_session_id={CHECKOUT_SESSION_ID}&plan_id=${encodeURIComponent(resolved.resolvedPlanId)}`,
      cancel_url: `${baseUrl}/affiliate?membership_cancelled=1`,
    });

    res.status(200).json({
      status: 'success',
      data: { checkoutUrl: session.url, sessionId: session.id, planId: resolved.resolvedPlanId },
    });
  } catch (error) {
    next(error);
  }
};

export const subscribe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }
    const { planId, sessionId } = req.body;
    let isVerifiedPayment = userRole === 'ADMIN';

    let redeemedSessionKey: string | null = null;
    if (!isVerifiedPayment && typeof sessionId === 'string' && sessionId.trim().length > 0) {
      const cleanSessionId = sessionId.trim();
      try {
        const Stripe = (await import('stripe')).default;
        const { config } = await import('../config/env');
        if (config.stripeSecretKey) {
          const stripe = new Stripe(config.stripeSecretKey);
          const session = await stripe.checkout.sessions.retrieve(cleanSessionId);
          if (
            session &&
            session.payment_status === 'paid' &&
            session.client_reference_id === userId &&
            session.metadata?.type === 'membership' &&
            session.metadata?.planId === planId
          ) {
            const { prisma } = await import('../lib/prisma');
            const crypto = await import('crypto');
            const key = `redeemed-membership-session-${cleanSessionId}`;
            try {
              await prisma.cms_pages.create({
                data: {
                  id: crypto.randomUUID(),
                  slug: key,
                  title: 'Redeemed Membership Session',
                  content: JSON.stringify({ userId, planId, redeemedAt: new Date().toISOString() }),
                  isPublished: false,
                  updatedAt: new Date(),
                },
              });
              redeemedSessionKey = key;
              isVerifiedPayment = true;
            } catch (dupErr: any) {
              if (dupErr?.code === 'P2002') {
                res.status(409).json({
                  status: 'error',
                  message: 'This payment session has already been redeemed.',
                });
                return;
              }
              throw dupErr;
            }
          }
        }
      } catch {
        isVerifiedPayment = false;
      }
    }

    if (!isVerifiedPayment) {
      res.status(402).json({
        status: 'error',
        message: 'Payment verification is required before activating a representative membership plan.',
      });
      return;
    }

    try {
      const membership = await membershipService.assignMembership(userId, planId, 'ACTIVE');
      res.status(200).json({
        status: 'success',
        message: 'Subscribed to membership plan successfully',
        data: { membership },
      });
    } catch (assignErr) {
      if (redeemedSessionKey) {
        const { prisma } = await import('../lib/prisma');
        await prisma.cms_pages.deleteMany({ where: { slug: redeemedSessionKey } }).catch(() => {});
      }
      throw assignErr;
    }
  } catch (error) {
    next(error);
  }
};

export const membershipController = {
  listAdminMemberships,
  updateMembershipStatus,
  getMembershipPricing,
  updateMembershipPricing,
  listMembershipPlans,
  createMembershipPlan,
  updateMembershipPlan,
  assignMembership,
  deleteMembership,
  getMyMembership,
  createMembershipCheckout,
  subscribe,
};
