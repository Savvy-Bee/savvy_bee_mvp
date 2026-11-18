// Everything a compliance or partner change should touch lives here.
// Amounts are kobo (₦1 = 100 kobo).

export type Tier = 0 | 1 | 2 | 3;

/**
 * CBN tiered KYC. Source: CBN Regulatory Framework for Mobile Money Services (2021),
 * BVN/NIN rules per circular PSM/DIR/PUB/CIR/001/053 (1 Dec 2023).
 * Secondary sources disagree on the figures, so the binding numbers must come from
 * the account-issuing partner's programme rules. Change them here only.
 */
export const TIERS: Record<Tier, { name: string; dailyLimit: number; maxBalance: number | null; needs: string }> = {
  0: { name: 'No wallet', dailyLimit: 0, maxBalance: 0, needs: 'Verify your BVN or NIN to get an account number' },
  1: { name: 'Tier 1', dailyLimit: 50_000_00, maxBalance: 300_000_00, needs: 'BVN or NIN verified' },
  2: { name: 'Tier 2', dailyLimit: 200_000_00, maxBalance: 500_000_00, needs: 'BVN and NIN verified' },
  3: { name: 'Tier 3', dailyLimit: 5_000_000_00, maxBalance: null, needs: 'BVN, NIN and address verified' },
};

/** Who issues the Savvy Bee Wallet NUBAN. ASSUMED until the partner is signed. */
/** PayRep issues the wallet account (see docs/MONEY_MODEL.md). bankCode ASSUMED until PayRep confirms its NIP code. */
export const WALLET_PARTNER = { provider: 'payrep', bankName: 'PayRep MFB', bankCode: '090567' };

export const PROVIDERS = {
  bankLink: 'mono-connect-v2',
  kyc: 'mono-lookup',
  wallet: 'payrep',
  bills: 'vtpass',
  billsFallback: 'flutterwave-bills',
};

/** Fee shown before a transfer is placed. ASSUMED. */
export const TRANSFER_FEE = (amount: number) => (amount <= 5_000_00 ? 10_00 : amount <= 50_000_00 ? 25_00 : 50_00);
