// What the backend needs from each provider. mock.ts and live.ts both implement this.
// Amounts crossing this boundary are KOBO; live.ts converts to naira where a provider wants naira.

export class ProviderError extends Error { constructor(public code: string, message: string) { super(message); } }

export interface MonoTxn { id: string; narration: string; amount: number; type: 'debit' | 'credit'; date: string }
export interface BankAccount { bankCode: string; bankName: string; type: string; accountNumber: string; balance: number }

export interface Providers {
  sms: { sendOtp(phone: string, code: string): Promise<void> };

  /** Mono Connect v2: read-only bank linking, plus DirectPay one-time debits to fund the wallet. */
  mono: {
    initiate(p: { name: string; email: string; ref: string; scope: 'auth' | 'reauth'; accountId?: string }): Promise<{ url: string }>;
    exchange(code: string): Promise<{ accountId: string }>;
    account(accountId: string): Promise<BankAccount>;
    transactions(accountId: string): Promise<MonoTxn[]>;
    unlink(accountId: string): Promise<void>;
    /** Starts a one-time debit. Mock settles instantly; live returns a URL the user authorises, then a webhook settles it. */
    directDebit(p: { accountId: string; amount: number; reference: string; name: string; email: string }): Promise<{ status: 'successful' | 'pending' | 'failed'; url?: string }>;
  };

  /** Mono Lookup: KYC. */
  lookup: {
    bvnInitiate(bvn: string): Promise<{ sessionId: string; methods: { method: string; hint: string }[] }>;
    bvnVerify(sessionId: string, method: string): Promise<void>;
    bvnDetails(sessionId: string, otp: string): Promise<{ firstName: string; lastName: string; dob: string; phone: string }>;
    nin(nin: string): Promise<{ firstName: string; lastName: string; dob: string }>;
    address(p: { address: string; documentUrl: string }): Promise<{ status: 'in_review' | 'verified' | 'failed' }>;
  };

  /**
   * The wallet partner: PayRep (docs/MONEY_MODEL.md). Issues each user's NUBAN, does name enquiry and payouts,
   * and confirms inflows. Flutterwave static accounts implement the same interface as a fallback.
   */
  bank: {
    createVirtualAccount(p: { email: string; firstname: string; lastname: string; phone: string; bvn?: string; nin?: string; txRef: string; narration: string }): Promise<{ accountNumber: string; bankName: string; orderRef: string; partnerRef: string }>;
    banks(): Promise<{ code: string; name: string }[]>;
    resolve(accountNumber: string, bankCode: string): Promise<string>;
    transfer(p: { bankCode: string; accountNumber: string; amount: number; narration: string; reference: string }): Promise<{ id: string; status: 'NEW' | 'PENDING' | 'SUCCESSFUL' | 'FAILED'; message: string }>;
    getTransfer(id: string): Promise<{ status: 'NEW' | 'PENDING' | 'SUCCESSFUL' | 'FAILED'; message: string }>;
    /** Re-fetch an inflow before crediting it. Never trust the webhook body alone. */
    verifyTransaction(id: string): Promise<{ status: string; amount: number; txRef: string; partnerRef: string; currency: string }>;
  };

  /** VTpass: airtime, data, electricity, cable. */
  vtpass: {
    verify(p: { serviceID: string; billersCode: string; type?: string }): Promise<{ customerName?: string; address?: string }>;
    pay(p: { requestId: string; serviceID: string; billersCode: string; variationCode?: string; amount: number; phone: string }): Promise<{ status: 'delivered' | 'pending' | 'failed' | 'reversed'; token?: string; units?: number }>;
    requery(requestId: string): Promise<{ status: 'delivered' | 'pending' | 'failed' | 'reversed'; token?: string; units?: number }>;
  };
}
