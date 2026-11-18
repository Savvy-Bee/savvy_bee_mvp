// App state shapes. Kobo throughout.
import type { Tier } from './config';
import type { Category } from './rails/synth';

export interface Txn {
  id: string; date: string; narration: string; amount: number; // always positive
  direction: 'in' | 'out'; category: Category; source: string; // 'wallet' or a linked account id
  internal?: boolean; // money between the user's own pots/accounts
}

export type EntryKind = 'opening' | 'inflow' | 'transfer' | 'bill' | 'fee' | 'pot' | 'invest' | 'hive' | 'reversal';
export interface LedgerEntry {
  id: string; date: string; narration: string;
  amount: number; // signed: + credit, - debit
  kind: EntryKind; category: Category;
  status: 'posted' | 'held' | 'released';
  ref: string; // provider reference, used for idempotency
  counterparty?: string; internal?: boolean;
}

export interface LinkedAccount {
  id: string; bankCode: string; name: string; type: string; accountNumber: string;
  balance: number; lastSynced: string; status: 'active' | 'reauth'; txns: Txn[];
}

export interface Wallet { accountNumber: string; bankName: string; accountName: string; orderRef: string; txRef: string; createdAt: string }

export interface Goal { id: string; name: string; target: number; saved: number; color: string; monthly: number; day: number; pausedCycles: number; lockedUntil?: string; due?: string }

export interface Commitment { id: string; name: string; amount: number; day: number; kind: 'bill' | 'transfer' | 'goal'; goalId?: string }

export interface Sub { id: string; name: string; amount: number; source: string; day: number; lastOpenedDays: number; cancelled?: boolean }

export interface BillReceipt {
  id: string; date: string; category: string; biller: string; customerRef: string; customerName?: string; plan?: string;
  amount: number; status: 'pending' | 'delivered' | 'failed' | 'reversed'; requestId: string; token?: string; units?: number; entryId: string;
}

export interface Note { id: string; date: string; title: string; body: string; read?: boolean; tone?: 'good' | 'warn' | 'info' }

export interface Holding { ticker: string; name: string; units: number; price: number; cost: number; kind?: 'fund' | 'stock' }
export interface Circle { id: string; name: string; kind: 'ajo' | 'goal'; members: { name: string; paid: boolean; me?: boolean }[]; contribution: number; target?: number; held: number; myShare: number; nextPayout?: string; position?: number }

export interface User {
  phone: string; email: string; emailConfirmed: boolean; name: string; dob: string;
  address: string; addressFile: string; addressStatus: 'none' | 'in_review' | 'verified';
  bvn: string; nin: string; faceId: boolean; floor: number; floorSet: boolean; pin: string;
}

export interface State {
  v: number;
  stage: 'welcome' | 'intro' | 'phone' | 'otp' | 'unlock' | 'setup' | 'floor' | 'armed' | 'app';
  user: User;
  wallet: Wallet | null;
  ledger: LedgerEntry[];
  accounts: LinkedAccount[];
  goals: Goal[];
  commitments: Commitment[];
  subs: Sub[];
  bills: BillReceipt[];
  notes: Note[];
  holdings: Holding[];
  circles: Circle[];
  payday: number; // day of month salary lands
  dark: boolean;
  chaos: boolean;
  hide: boolean;
  frozen?: boolean;
  budgets?: Record<string, number>;
  done?: Record<string, boolean>; // UI commitments (levers, nudges, votes) for the demo
}

export type { Tier };
