// Environment and business rules. Business rules mirror ../src/config.ts in the app: keep them in sync.
export const env = {
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret',
  piiKey: process.env.PII_KEY ?? '',
  providers: (process.env.PROVIDERS ?? 'mock') as 'mock' | 'live',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  mono: { secret: process.env.MONO_SECRET_KEY ?? '', webhookSecret: process.env.MONO_WEBHOOK_SECRET ?? '' },
  flw: { secret: process.env.FLW_SECRET_KEY ?? '', hash: process.env.FLW_SECRET_HASH ?? '' },
  vtpass: { base: process.env.VTPASS_BASE_URL ?? 'https://sandbox.vtpass.com/api', apiKey: process.env.VTPASS_API_KEY ?? '', secretKey: process.env.VTPASS_SECRET_KEY ?? '', publicKey: process.env.VTPASS_PUBLIC_KEY ?? '' },
  termii: process.env.TERMII_API_KEY ?? '',
};

export type Tier = 0 | 1 | 2 | 3;
/** CBN tiered KYC. Amounts in kobo. maxBalance null = no cap. */
export const TIERS: Record<Tier, { name: string; dailyLimit: number; maxBalance: number | null }> = {
  0: { name: 'No wallet', dailyLimit: 0, maxBalance: 0 },
  1: { name: 'Tier 1', dailyLimit: 50_000_00, maxBalance: 300_000_00 },
  2: { name: 'Tier 2', dailyLimit: 200_000_00, maxBalance: 500_000_00 },
  3: { name: 'Tier 3', dailyLimit: 5_000_000_00, maxBalance: null },
};

/** ASSUMED fee table until the Flutterwave pricing is confirmed. Kobo. */
export const TRANSFER_FEE = (amount: number) => (amount <= 5_000_00 ? 10_00 : amount <= 50_000_00 ? 25_00 : 50_00);

/** ASSUMED until the issuing partner is signed. */
export const WALLET_BANK_NAME = 'Flutterwave MFB';

export const OTP_TTL_MIN = 10;
export const OTP_MAX_ATTEMPTS = 5;
