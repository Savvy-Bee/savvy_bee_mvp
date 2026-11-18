// Payload shapes as the providers send them (per their docs, Nov 2026).
// The app never reads these directly: adapters.ts normalises them into app types.
// Mono amounts are kobo. Flutterwave and VTpass amounts are naira.

// ---------- Mono Connect v2 (bank linking, read-only) ----------
export interface MonoInitiateRes { status: 'successful'; data: { mono_url: string; customer: string; meta: { ref: string }; scope: 'auth' | 'reauth' } }
export interface MonoAuthRes { status: 'successful'; data: { id: string } }
export interface MonoAccountRes {
  status: 'successful';
  data: {
    account: {
      id: string; name: string; currency: 'NGN'; type: string; account_number: string;
      balance: number; // kobo
      bvn: string | null;
      institution: { name: string; bank_code: string; type: 'PERSONAL_BANKING' | 'BUSINESS_BANKING' };
    };
    meta: { data_status: 'AVAILABLE' | 'PROCESSING' | 'FAILED'; auth_method: string; retrieved_data: string[] };
  };
}
export interface MonoTxn { id: string; narration: string; amount: number; type: 'debit' | 'credit'; balance: number; date: string; category?: string }
export interface MonoTxnsRes { status: 'successful'; data: MonoTxn[]; meta: { total: number; page: number; previous: string | null; next: string | null } }
export type MonoWebhook =
  | { event: 'mono.events.account_connected'; data: { id: string; customer: string; meta: { ref: string } } }
  | { event: 'mono.events.account_updated'; data: { account: MonoAccountRes['data']['account']; meta: MonoAccountRes['data']['meta'] } }
  | { event: 'mono.events.reauthorisation_required'; data: { account: { _id: string } } }
  | { event: 'mono.events.account_reauthorized'; data: { account: { _id: string } } };

// ---------- Mono Lookup (KYC) ----------
export interface BvnInitiateRes { status: 'successful'; data: { session_id: string; methods: { method: 'phone' | 'phone_1' | 'email'; hint: string }[] } }
export interface BvnDetailsRes { status: 'successful'; data: { bvn: string; first_name: string; last_name: string; middle_name?: string; dob: string; phone_number: string; gender: string; image?: string } }
export interface NinLookupRes { status: 'successful'; data: { nin: string; firstname: string; surname: string; birthdate: string; telephoneno: string; gender: string } }

// ---------- Flutterwave static virtual account (the Savvy Bee Wallet) ----------
export interface FlwCreateVaReq { email: string; firstname: string; lastname: string; phonenumber: string; bvn?: string; nin?: string; is_permanent: true; tx_ref: string; narration: string }
export interface FlwCreateVaRes { status: 'success'; message: string; data: { response_code: '02'; flw_ref: string; order_ref: string; account_number: string; account_status: 'active'; bank_name: string; amount: null; created_at: string; expiry_date: 'N/A' } }
export interface FlwInflowWebhook {
  event: 'charge.completed';
  data: { id: number; tx_ref: string; flw_ref: string; amount: number; currency: 'NGN'; charged_amount: number; app_fee: number; status: 'successful'; payment_type: 'bank_transfer'; created_at: string; customer: { email: string }; meta?: { originatoraccountnumber: string; originatorname: string; bankname: string } };
  'event.type': 'BANK_TRANSFER_TRANSACTION';
}
export interface FlwResolveRes { status: 'success'; data: { account_number: string; account_name: string } }
export interface FlwTransferRes { status: 'success'; data: { id: number; reference: string; status: 'NEW' | 'PENDING' | 'SUCCESSFUL' | 'FAILED'; amount: number; fee: number; complete_message: string } }

// ---------- VTpass (bills) ----------
export interface VtVerifyRes { code: '000' | '011'; content: { Customer_Name?: string; Address?: string; Meter_Type?: string; Minimum_Amount?: number; Customer_Arrears?: number; WrongBillersCode?: boolean; error?: string; commission_details?: { amount: number; rate: string } } }
export interface VtPayRes {
  code: '000' | '099' | '016' | '040' | '014';
  response_description: string;
  requestId: string;
  amount: number;
  content: { transactions: { status: 'delivered' | 'pending' | 'initiated' | 'failed' | 'reversed'; product_name: string; unique_element: string; total_amount: number; commission: number; transactionId: string } };
  purchased_code?: string; mainToken?: string; mainTokenUnits?: number;
}
