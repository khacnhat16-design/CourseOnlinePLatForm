import { env } from '../config/env.js';

/**
 * Middleware xác minh tính hợp lệ của Webhook SePay
 * Ngăn chặn giả mạo request webhook từ bên ngoài
 */
export const verifySepayWebhook = (req, res, next) => {
  const webhookSecret = env.sepayWebhookSecret;
  const apiKey = env.sepayApiKey;

  // Nếu môi trường dev chưa cấu hình secret thì cho qua và log cảnh báo
  if (!webhookSecret && !apiKey) {
    console.warn('[SePay Webhook] CẢNH BÁO: Chưa cấu hình SEPAY_WEBHOOK_SECRET hoặc SEPAY_API_KEY trong .env');
    return next();
  }

  const authHeader = (req.headers.authorization || '').trim();
  const xSecretKey = (
    req.headers['x-secret-key'] ||
    req.headers['x-sepay-secret'] ||
    req.headers['x-api-key'] ||
    req.headers['apikey'] ||
    ''
  ).trim();

  // SePay thường gửi: "Apikey <SECRET>" hoặc "Bearer <SECRET>" hoặc trong header tùy chỉnh
  const isAuthorized =
    (webhookSecret && (
      authHeader.includes(webhookSecret) ||
      authHeader === `Apikey ${webhookSecret}` ||
      authHeader === `Bearer ${webhookSecret}` ||
      xSecretKey === webhookSecret ||
      authHeader.toLowerCase().includes(webhookSecret.toLowerCase()) ||
      xSecretKey.toLowerCase() === webhookSecret.toLowerCase()
    )) ||
    (apiKey && (
      authHeader.includes(apiKey) ||
      authHeader === `Apikey ${apiKey}` ||
      authHeader === `Bearer ${apiKey}` ||
      xSecretKey === apiKey ||
      authHeader.toLowerCase().includes(apiKey.toLowerCase()) ||
      xSecretKey.toLowerCase() === apiKey.toLowerCase()
    ));

  if (!isAuthorized) {
    console.warn('[SePay Webhook] Từ chối request: Secret key không khớp với cấu hình hệ thống.');
    return res.status(401).json({
      success: false,
      message: 'Xác thực Webhook thất bại: Token hoặc Secret Key không hợp lệ.',
    });
  }

  next();
};
