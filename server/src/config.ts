// Environment and business rules. Business rules mirror ../src/config.ts in the app: keep them in sync.
export const env = {
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret',
  piiKey: process.env.PII_KEY ?? '',
  providers: (process.env.PROVIDERS ?? 'mock') as 'mock' | 'live',
  /** Which partner issues wallets when PROVIDERS=live. PayRep is the plan; Flutterwave is the fallback. */
  walletPartner: (process.env.WALLET_PARTNER ?? 'payrep') as 'payrep' | 'flutterwave',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  mono: { secret: process.env.MONO_SECRET_KEY ?? '', webhookSecret: process.env.MONO_WEBHOOK_SECRET ?? '' },
  payrep: { base: process.env.PAYREP_BASE_URL ?? '', apiKey: process.env.PAYREP_API_KEY ?? '', secret: process.env.PAYREP_SECRET_KEY ?? '', webhookSecret: process.env.PAYREP_WEBHOOK_SECRET ?? '' },
  flw: { secret: process.env.FLW_SECRET_KEY ?? '', hash: process.env.FLW_SECRET_HASH ?? '' },
  vtpass: { base: process.env.VTPASS_BASE_URL ?? 'https://sandbox.vtpass.com/api', apiKey: process.env.VTPASS_API_KEY ?? '', secretKey: process.env.VTPASS_SECRET_KEY ?? '', publicKey: process.env.VTPASS_PUBLIC_KEY ?? '' },
  termii: process.env.TERMII_API_KEY ?? '',
  /** Nahl on Claude. No key -> Nahl answers from the deterministic rules in ../src/nahl.ts. */
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
  nahlModel: process.env.NAHL_MODEL ?? 'claude-sonnet-5-5',
  /** Load the demo persona (phone 08030000000) on start. Refused when PROVIDERS=live. */
  seedDemo: process.env.SEED_DEMO === '1',
};

export type Tier = 0 | 1 | 2 | 3;
/** CBN tiered KYC. Amounts in kobo. maxBalance null = no cap. */
export const TIERS: Record<Tier, { name: string; dailyLimit: number; maxBalance: number | null }> = {
  0: { name: 'No wallet', dailyLimit: 0, maxBalance: 0 },
  1: { name: 'Tier 1', dailyLimit: 50_000_00, maxBalance: 300_000_00 },
  2: { name: 'Tier 2', dailyLimit: 200_000_00, maxBalance: 500_000_00 },
  3: { name: 'Tier 3', dailyLimit: 5_000_000_00, maxBalance: null },
};

/** ASSUMED fee table until PayRep's NIP pricing is confirmed. Kobo. */
export const TRANSFER_FEE = (amount: number) => (amount <= 5_000_00 ? 10_00 : amount <= 50_000_00 ? 25_00 : 50_00);

/** ASSUMED display name until PayRep confirms how accounts appear to senders. */
export const WALLET_BANK_NAME = 'PayRep MFB';

export const OTP_TTL_MIN = 10;
export const OTP_MAX_ATTEMPTS = 5;
