import { env } from './env.js';

export const sepayConfig = {
  apiKey: env.sepayApiKey,
  webhookSecret: env.sepayWebhookSecret,
  bankCode: env.sepayBankCode,
  accountNumber: env.sepayAccountNumber,
  accountName: env.sepayAccountName,
};
