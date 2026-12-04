import { Resend } from 'resend';
import nodemailer, { Transporter } from 'nodemailer';
import { prisma } from '../lib/prisma';
import { config } from '../config/env';

/**
 * Creates and caches the Resend client instance when RESEND_API_KEY is configured.
 */
let cachedResend: Resend | null = null;

export const getResendClient = (): Resend | null => {
  if (cachedResend) return cachedResend;
  if (config.resendApiKey) {
    cachedResend = new Resend(config.resendApiKey);
    return cachedResend;
  }
  return null;
};

/**
 * Creates and caches the Nodemailer transporter instance based on SMTP configuration.
 */
let cachedTransporter: Transporter | null = null;

export const getMailTransporter = (): Transporter | null => {
  if (cachedTransporter) return cachedTransporter;

  if (config.smtp.host && config.smtp.user && config.smtp.pass) {
    try {
      cachedTransporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
        connectionTimeout: 10000,
      });
      return cachedTransporter;
    } catch (err: any) {
      console.error('[email] Failed to initialize SMTP transporter:', err?.message);
      return null;
    }
  }

  return null;
};

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Universal mail dispatcher:
 * 1. Uses Resend API if RESEND_API_KEY is configured (recommended, fast HTTP API).
 * 2. Falls back to Nodemailer SMTP if SMTP host/user/pass are configured.
 * 3. Falls back to safe simulation logging if no credentials are configured.
 */
const maskEmailForLogs = (email: string): string => {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
};

export const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const dispatchMail = async (
  options: SendMailOptions
): Promise<{ success: boolean; provider: string; messageId?: string }> => {
  const fromAddress = config.smtp.from || 'support@ilovesurprises.com';
  const fromFormatted = `"I Love Surprises" <${fromAddress}>`;
  const maskedTo = maskEmailForLogs(options.to);

  // 1. Prioritize Resend API
  const resend = getResendClient();
  if (resend) {
    try {
      const response = await resend.emails.send({
        from: fromFormatted,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      if (response.error) {
        console.error('[email:resend] API error response:', response.error);
      } else {
        console.log(`[email:resend] Successfully sent email to ${maskedTo} (ID: ${response.data?.id})`);
        return { success: true, provider: 'resend', messageId: response.data?.id };
      }
    } catch (err: any) {
      console.error('[email:resend] Send failure:', err?.message);
    }
  }

  // 2. Fallback to Nodemailer SMTP
  const transporter = getMailTransporter();
  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from: fromFormatted,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      console.log(`[email:smtp] Successfully delivered email to ${maskedTo} (ID: ${info.messageId})`);
      return { success: true, provider: 'smtp', messageId: info.messageId };
    } catch (err: any) {
      console.error('[email:smtp] Send failure:', err?.message);
    }
  }

  // 3. Fallback: Log simulation in development or unconfigured environment
  console.log(`[email:simulation] Dispatch to: ${maskedTo} | Subject: "${options.subject}"`);
  return { success: true, provider: 'simulation' };
};

interface ShippingAddress {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  deliveryMethodId?: string;
}

/**
 * Generates and sends a confirmation email to the customer who placed the order.
 */
export const sendOrderConfirmationEmail = async (orderId: string): Promise<boolean> => {
  try {
    const order = await prisma.orders.findUnique({
      where: { id: orderId },
      include: {
        order_items: true,
        users: { select: { email: true, firstName: true, lastName: true } },
      },
    });

    if (!order) {
      console.warn(`[email] Order ${orderId} not found for confirmation email`);
      return false;
    }

    const shipping = (order.shippingAddressSnapshot as ShippingAddress) || {};
    const recipientEmail = shipping.email || order.users?.email;
    if (!recipientEmail) {
      console.warn(`[email] No recipient email found for order ${order.orderNumber}`);
      return false;
    }

    const customerName =
      shipping.fullName ||
      [shipping.firstName, shipping.lastName].filter(Boolean).join(' ') ||
      [order.users?.firstName, order.users?.lastName].filter(Boolean).join(' ') ||
      'Valued Customer';

    const isCod = (order.paymentMethod || '').toUpperCase() === 'COD';
    const isPaid = order.paymentStatus === 'PAID';
    const paymentLabel = isCod
      ? 'Cash on Delivery (Postpaid - Pay cash upon delivery)'
      : isPaid
      ? 'Stripe Online Payment (Paid)'
      : 'Stripe Online Payment (Pending)';

    const itemsRowsHtml = order.order_items
      .map((item) => {
        const options = [
          item.selectedRingSize ? `Size: ${escapeHtml(item.selectedRingSize)}` : '',
          item.customNote ? `Surprise Note: ${escapeHtml(item.customNote)}` : '',
        ]
          .filter(Boolean)
          .join(' • ');

        return `
          <tr style="border-bottom: 1px solid #f1e4ec;">
            <td style="padding: 12px 8px; font-size: 13px; color: #141219;">
              <strong>${escapeHtml(item.productName)}</strong>
              ${options ? `<div style="font-size: 11px; color: #716d77; margin-top: 3px;">${options}</div>` : ''}
            </td>
            <td style="padding: 12px 8px; font-size: 13px; color: #141219; text-align: center;">${item.quantity}</td>
            <td style="padding: 12px 8px; font-size: 13px; color: #141219; text-align: right; font-weight: bold;">
              $${Number(item.lineTotal || (Number(item.unitPrice) * item.quantity)).toFixed(2)}
            </td>
          </tr>
        `;
      })
      .join('');

    const formattedAddress = [
      shipping.addressLine1 ? escapeHtml(shipping.addressLine1) : '',
      shipping.addressLine2 ? escapeHtml(shipping.addressLine2) : '',
      shipping.city ? `${escapeHtml(shipping.city)}, ${escapeHtml(shipping.state || '')} ${escapeHtml(shipping.zipCode || '')}` : '',
      escapeHtml(shipping.country || 'USA'),
    ]
      .filter(Boolean)
      .join('<br />');

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Order Confirmation - #${order.orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf5f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #141219;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf5f8; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #eddde7; box-shadow: 0 4px 16px rgba(0,0,0,0.04);">
          <!-- Header Brand Bar -->
          <tr>
            <td style="background: linear-gradient(135deg, #D30915 0%, #b80712 100%); padding: 28px 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 0.5px;">I LOVE SURPRISES</h1>
              <p style="color: #ffe4e6; margin: 6px 0 0 0; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">
                Candles & Melts with Real Cash or Fine Jewelry Inside
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 28px 24px;">
              <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px;">
                <h2 style="color: #D30915; margin: 0; font-size: 18px; font-weight: 800;">✨ Order Confirmed!</h2>
                <p style="margin: 4px 0 0 0; font-size: 13px; color: #716d77;">
                  Thank you for shopping with us, <strong>${escapeHtml(customerName)}</strong>! We've received your order and our candle makers are preparing your surprise package.
                </p>
              </div>

              <!-- Order Details Summary -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; font-size: 12px; color: #716d77;">
                <tr>
                  <td style="padding: 4px 0;"><strong>Order Number:</strong> <span style="font-family: monospace; color: #141219; font-weight: bold;">#${order.orderNumber}</span></td>
                  <td style="padding: 4px 0; text-align: right;"><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                </tr>
                <tr>
                  <td colspan="2" style="padding: 4px 0;"><strong>Payment Method:</strong> <span style="color: #141219;">${paymentLabel}</span></td>
                </tr>
              </table>

              <!-- Line Items -->
              <h3 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 800; color: #141219; text-transform: uppercase; letter-spacing: 0.5px;">Items in Your Order</h3>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin-bottom: 20px;">
                <thead>
                  <tr style="background-color: #faf7f9; border-bottom: 1px solid #eddde7;">
                    <th style="padding: 8px; text-align: left; font-size: 11px; text-transform: uppercase; color: #716d77;">Product</th>
                    <th style="padding: 8px; text-align: center; font-size: 11px; text-transform: uppercase; color: #716d77;">Qty</th>
                    <th style="padding: 8px; text-align: right; font-size: 11px; text-transform: uppercase; color: #716d77;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsRowsHtml}
                </tbody>
              </table>

              <!-- Totals Breakdown -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px; font-size: 13px;">
                <tr>
                  <td style="padding: 4px 0; color: #716d77;">Subtotal:</td>
                  <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #141219;">$${Number(order.subtotal).toFixed(2)}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #716d77;">Shipping:</td>
                  <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #10b981;">
                    ${Number(order.shippingFee) > 0 ? `$${Number(order.shippingFee).toFixed(2)}` : 'FREE'}
                  </td>
                </tr>
                ${
                  Number(order.discountAmount) > 0
                    ? `
                <tr>
                  <td style="padding: 4px 0; color: #716d77;">Discount Applied:</td>
                  <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #D30915;">-$${Number(order.discountAmount).toFixed(2)}</td>
                </tr>
                `
                    : ''
                }
                <tr style="border-top: 2px solid #141219;">
                  <td style="padding: 10px 0 0 0; font-size: 16px; font-weight: 900; color: #141219;">
                    ${isCod && !isPaid ? 'Total Due (COD)' : 'Total Paid'}:
                  </td>
                  <td style="padding: 10px 0 0 0; text-align: right; font-size: 18px; font-weight: 900; color: #D30915;">
                    $${Number(order.totalAmount).toFixed(2)}
                  </td>
                </tr>
              </table>

              <!-- Delivery Address -->
              <div style="background-color: #faf7f9; border: 1px solid #eddde7; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px;">
                <h4 style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #716d77; letter-spacing: 0.5px;">Shipping Address</h4>
                <div style="font-size: 13px; line-height: 1.5; color: #141219;">
                  <strong>${escapeHtml(customerName)}</strong><br />
                  ${formattedAddress}
                </div>
              </div>

              <!-- Button Link -->
              <div style="text-align: center; margin: 24px 0;">
                <a href="${config.frontendUrl}/order-confirmation/${order.id}" style="background-color: #D30915; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-size: 13px; font-weight: bold; display: inline-block;">
                  View Your Order Status
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #faf7f9; padding: 20px 24px; text-align: center; border-top: 1px solid #eddde7; font-size: 11px; color: #716d77; line-height: 1.6;">
              <p style="margin: 0;">Have questions about your order? Reply directly to this email or reach us at <a href="mailto:${config.smtp.from}" style="color: #D30915; text-decoration: none; font-weight: bold;">${config.smtp.from}</a>.</p>
              <p style="margin: 6px 0 0 0;">© ${new Date().getFullYear()} I Love Surprises. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const textContent = `
Order Confirmation - I Love Surprises
Order #${order.orderNumber}

Thank you for your order, ${customerName}!

Order Summary:
Date: ${new Date(order.createdAt).toLocaleDateString()}
Payment Method: ${paymentLabel}
Total: $${Number(order.totalAmount).toFixed(2)}

Items:
${order.order_items.map((i) => `- ${i.quantity}x ${i.productName} ($${Number(i.lineTotal).toFixed(2)})`).join('\n')}

Shipping Address:
${customerName}
${shipping.addressLine1 || ''}
${shipping.city || ''}, ${shipping.state || ''} ${shipping.zipCode || ''}

Track your order: ${config.frontendUrl}/order-confirmation/${order.id}
Support: ${config.smtp.from}
    `;

    const result = await dispatchMail({
      to: recipientEmail,
      subject: `✨ Order Confirmed! #${order.orderNumber} - I Love Surprises`,
      text: textContent,
      html: htmlContent,
    });

    return result.success;
  } catch (error: any) {
    console.error(`[email] Error sending order confirmation email for ${orderId}:`, error?.message);
    return false;
  }
};

/**
 * Generates and sends a notification email to the store Administrator about a new order received.
 */
export const sendAdminNewOrderAlertEmail = async (orderId: string): Promise<boolean> => {
  try {
    const order = await prisma.orders.findUnique({
      where: { id: orderId },
      include: {
        order_items: true,
        users: { select: { email: true, firstName: true, lastName: true } },
      },
    });

    if (!order) {
      console.warn(`[email] Order ${orderId} not found for admin alert email`);
      return false;
    }

    const shipping = (order.shippingAddressSnapshot as ShippingAddress) || {};
    const customerEmail = shipping.email || order.users?.email || 'N/A';
    const customerName =
      shipping.fullName ||
      [shipping.firstName, shipping.lastName].filter(Boolean).join(' ') ||
      [order.users?.firstName, order.users?.lastName].filter(Boolean).join(' ') ||
      'Customer';

    const isCod = (order.paymentMethod || '').toUpperCase() === 'COD';
    const isPaid = order.paymentStatus === 'PAID';
    const adminEmail = config.adminNotificationEmail;

    const itemsRowsHtml = order.order_items
      .map((item) => {
        const details = [
          item.sku ? `SKU: ${escapeHtml(item.sku)}` : '',
          item.selectedRingSize ? `Size: ${escapeHtml(item.selectedRingSize)}` : '',
          item.customNote ? `Note: ${escapeHtml(item.customNote)}` : '',
        ]
          .filter(Boolean)
          .join(' • ');

        return `
          <tr style="border-bottom: 1px solid #f1e4ec;">
            <td style="padding: 10px 8px; font-size: 13px; color: #141219;">
              <strong>${escapeHtml(item.productName)}</strong>
              ${details ? `<div style="font-size: 11px; color: #716d77; margin-top: 2px;">${details}</div>` : ''}
            </td>
            <td style="padding: 10px 8px; font-size: 13px; color: #141219; text-align: center;">${item.quantity}</td>
            <td style="padding: 10px 8px; font-size: 13px; color: #141219; text-align: right; font-weight: bold;">
              $${Number(item.lineTotal || (Number(item.unitPrice) * item.quantity)).toFixed(2)}
            </td>
          </tr>
        `;
      })
      .join('');

    const formattedAddress = [
      shipping.addressLine1 ? escapeHtml(shipping.addressLine1) : '',
      shipping.addressLine2 ? escapeHtml(shipping.addressLine2) : '',
      shipping.city ? `${escapeHtml(shipping.city)}, ${escapeHtml(shipping.state || '')} ${escapeHtml(shipping.zipCode || '')}` : '',
      escapeHtml(shipping.country || 'USA'),
    ]
      .filter(Boolean)
      .join(', ');

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Order Alert - #${order.orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #141219;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f7; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="620" style="max-width: 620px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr>
            <td style="background-color: #1e293b; padding: 22px 24px; text-align: left;">
              <span style="background-color: #D30915; color: #ffffff; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px;">Store Alert</span>
              <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 20px; font-weight: 900;">
                🔔 New Store Order Received!
              </h1>
              <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 12px;">
                Order #${order.orderNumber} has been recorded on ILoveSurprises.com
              </p>
            </td>
          </tr>

          <!-- Summary Metric Ribbon -->
          <tr>
            <td style="padding: 20px 24px; background-color: #fafafa; border-bottom: 1px solid #e2e8f0;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33%">
                    <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total Amount</div>
                    <div style="font-size: 18px; font-weight: 900; color: #D30915; margin-top: 2px;">$${Number(order.totalAmount).toFixed(2)}</div>
                  </td>
                  <td width="33%">
                    <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Payment Method</div>
                    <div style="font-size: 13px; font-weight: 800; color: #1e293b; margin-top: 2px;">
                      ${isCod ? 'Cash on Delivery' : 'Stripe (Online)'}
                    </div>
                  </td>
                  <td width="33%">
                    <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Payment Status</div>
                    <div style="font-size: 13px; font-weight: 800; color: ${isPaid ? '#059669' : '#d97706'}; margin-top: 2px;">
                      ${isPaid ? 'PAID ✓' : isCod ? 'PENDING (Collect Cash)' : 'PENDING'}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Customer Info -->
          <tr>
            <td style="padding: 24px;">
              <h3 style="margin: 0 0 12px 0; font-size: 13px; text-transform: uppercase; color: #64748b; font-weight: 800; letter-spacing: 0.5px;">Customer & Shipping Details</h3>
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #1e293b;">
                <div><strong>Customer Name:</strong> ${escapeHtml(customerName)}</div>
                <div><strong>Email:</strong> <a href="mailto:${encodeURIComponent(customerEmail)}" style="color: #2563eb; text-decoration: none;">${escapeHtml(customerEmail)}</a></div>
                ${shipping.phone ? `<div><strong>Phone:</strong> ${escapeHtml(shipping.phone)}</div>` : ''}
                <div><strong>Shipping Address:</strong> ${formattedAddress || 'Domestic USA Shipping'}</div>
                ${order.customerNote ? `<div style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed #cbd5e1;"><strong>Customer Instructions:</strong> <em>${escapeHtml(order.customerNote)}</em></div>` : ''}
              </div>

              <!-- Item Manifest -->
              <h3 style="margin: 24px 0 10px 0; font-size: 13px; text-transform: uppercase; color: #64748b; font-weight: 800; letter-spacing: 0.5px;">Items Manifest (${order.order_items.length} unique)</h3>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin-bottom: 24px;">
                <thead>
                  <tr style="background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1;">
                    <th style="padding: 8px; text-align: left; font-size: 11px; text-transform: uppercase; color: #64748b;">Item Description</th>
                    <th style="padding: 8px; text-align: center; font-size: 11px; text-transform: uppercase; color: #64748b;">Qty</th>
                    <th style="padding: 8px; text-align: right; font-size: 11px; text-transform: uppercase; color: #64748b;">Price</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsRowsHtml}
                </tbody>
              </table>

              <!-- Button CTA -->
              <div style="text-align: center; margin: 24px 0 12px 0;">
                <a href="${config.frontendUrl}/admin" style="background-color: #1e293b; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-size: 13px; font-weight: bold; display: inline-block;">
                  Open Orders in Admin Dashboard →
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
              Automated operational dispatch from ILoveSurprises Platform • Admin Alert Relay
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const textContent = `
[NEW ORDER RECEIVED] Order #${order.orderNumber}
Total: $${Number(order.totalAmount).toFixed(2)}
Payment: ${order.paymentMethod} (${order.paymentStatus})

Customer:
Name: ${customerName}
Email: ${customerEmail}
Phone: ${shipping.phone || 'N/A'}
Address: ${formattedAddress}

Items:
${order.order_items.map((i) => `- ${i.quantity}x ${i.productName} ($${Number(i.lineTotal).toFixed(2)})`).join('\n')}

Admin Dashboard: ${config.frontendUrl}/admin
    `;

    const result = await dispatchMail({
      to: adminEmail,
      subject: `🔔 [NEW ORDER] #${order.orderNumber} - $${Number(order.totalAmount).toFixed(2)} (${order.paymentMethod} - ${order.paymentStatus})`,
      text: textContent,
      html: htmlContent,
    });

    return result.success;
  } catch (error: any) {
    console.error(`[email] Error sending admin order alert email for ${orderId}:`, error?.message);
    return false;
  }
};

/**
 * Dispatches both customer order confirmation and admin notification in parallel.
 * Also logs a persistent user notification in the database for the buyer.
 */
export const sendOrderReceivedAndConfirmationEmails = async (orderId: string): Promise<{
  customerSent: boolean;
  adminSent: boolean;
}> => {
  const [customerResult, adminResult] = await Promise.allSettled([
    sendOrderConfirmationEmail(orderId),
    sendAdminNewOrderAlertEmail(orderId),
  ]);

  const customerSent = customerResult.status === 'fulfilled' && customerResult.value;
  const adminSent = adminResult.status === 'fulfilled' && adminResult.value;

  // Record an in-app user notification if the order belongs to a user
  try {
    const order = await prisma.orders.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, userId: true, totalAmount: true },
    });

    if (order?.userId) {
      await prisma.user_notifications.create({
        data: {
          id: crypto.randomUUID(),
          userId: order.userId,
          title: `Order #${order.orderNumber} Received!`,
          message: `Your surprise order #${order.orderNumber} has been received and is being processed.`,
          type: 'ORDER_PLACED',
          isRead: false,
          actionUrl: `/order-confirmation/${order.id}`,
          metadata: { orderId: order.id, orderNumber: order.orderNumber, total: Number(order.totalAmount) },
        },
      });
    }
  } catch (err: any) {
    console.warn('[email] User notification recording note:', err?.message);
  }

  return { customerSent, adminSent };
};

export const sendPasswordResetEmail = async (email: string, resetToken: string): Promise<boolean> => {
  const baseUrl = config.frontendUrl.replace(/\/+$/, '');
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
  const result = await dispatchMail({
    to: email,
    subject: 'Reset your I Love Surprises password',
    html: `<p>We received a request to reset your password.</p><p><a href="${resetUrl}">Click here to reset your password</a></p><p>This link expires in 1 hour. If you did not request this, you can safely ignore this email.</p>`,
    text: `We received a request to reset your password. Open this link within 1 hour: ${resetUrl}`,
  });
  return result.success;
};
