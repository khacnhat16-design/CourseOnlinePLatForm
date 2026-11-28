import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  sepayApiKey: process.env.SEPAY_API_KEY || '',
  sepayWebhookSecret: process.env.SEPAY_WEBHOOK_SECRET || '',
  sepayBankCode: process.env.SEPAY_BANK_CODE || '',
  sepayAccountNumber: process.env.SEPAY_ACCOUNT_NUMBER || '',
  sepayAccountName: process.env.SEPAY_ACCOUNT_NAME || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
  otpSecret: process.env.OTP_SECRET || '',
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES) || 10,
};
