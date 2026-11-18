// Every pushable route in the app. Tabs live in App.tsx.
import type { ReactNode } from 'react';
import type { Route } from './nav';
import { SafeExplainer, LinkBank, BankDetail } from './screens/spend';
import { Wallet, Fund } from './screens/wallet';
import { Transfer } from './screens/transfer';
import { Bills, Receipt } from './screens/bills';
import { GoalDetail, GoalNew } from './screens/save';
import { Notifications, Kyc, FloorScreen } from './screens/more';
import { OpenWallet, Activity, TxnDetail, Search, MoneyGraph, Twin, Milestones, Scenarios, Forecast, Settings, SettingPage, Momentum, PaydayPlan, Cscs } from './screens/homex';
import { Recurring, Heatmap, EditBudgets, BudgetDetail, Accounts } from './screens/spend2';
import { LockSpectrum, Hedge, SaveTogether, GroupGoal, SavingsRules, YieldSafety, NewGroup } from './screens/save2';
import { GroupPreview, CircleJoin, SavvyCircle, CycleStates, GroupDecision, CompoundLoop, Invite, NahlRegister, TrustEscrow, StressPreview } from './screens/circles';
import { Portfolio, Screener, StockDetail, Ticket, ConfirmInvest, Rebalance, RiskProfile, Simulation, QuarterlyAudit, CoOwn, Club, FundDetail, Funds, InvestPage } from './screens/invest2';
import { Briefing, NahlHistory, Hive } from './screens/nahl2';

export const ROUTES: Record<string, (p: Record<string, any>) => ReactNode> = {
  // home group
  openWallet: () => <OpenWallet />, activity: (p) => <Activity search={p.search} />, transactions: (p) => <Activity search={p.search} />, txn: (p) => <TxnDetail id={p.id} />,
  search: () => <Search />, moneyGraph: () => <MoneyGraph />, twin: (p) => <Twin id={p.id} />, milestones: () => <Milestones />,
  scenarios: () => <Scenarios />, scenario: (p) => <Scenarios id={p.id} />, forecast: () => <Forecast />, settings: () => <Settings />, setting: (p) => <SettingPage page={p.page} />,
  momentum: () => <Momentum />, paydayPlan: () => <PaydayPlan />, cscs: () => <Cscs />, notifications: () => <Notifications />, kyc: (p) => <Kyc step={p.step} />, floor: () => <FloorScreen />,
  // spend
  wallet: (p) => <Wallet request={p.request} />, fund: (p) => <Fund from={p.from} />, transfer: () => <Transfer />, bills: (p) => <Bills cat={p.cat} />, receipt: (p) => <Receipt id={p.id} />,
  linkBank: () => <LinkBank />, bank: (p) => <BankDetail id={p.id} />, accounts: () => <Accounts />, safe: () => <SafeExplainer />,
  subs: () => <Recurring />, heatmap: () => <Heatmap />, editBudgets: () => <EditBudgets />, budgets: () => <EditBudgets />, budget: (p) => <BudgetDetail cat={p.cat} />,
  // save & circles
  goal: (p) => <GoalDetail id={p.id} />, goalNew: (p) => <GoalNew name={p.name} target={p.target} />, lock: () => <LockSpectrum />, hedge: (p) => <Hedge id={p.id} />,
  saveTogether: () => <SaveTogether />, groupGoal: (p) => <GroupGoal id={p.id} />, rules: () => <SavingsRules />, yield: () => <YieldSafety />, newGroup: (p) => <NewGroup kind={p.kind} />,
  groupPreview: (p) => <GroupPreview id={p.id} />, join: (p) => <CircleJoin id={p.id} />, circle: () => <SavvyCircle />, cycle: () => <CycleStates />, decision: () => <GroupDecision />,
  loop: () => <CompoundLoop />, invite: (p) => <Invite name={p.name} />, register: (p) => <NahlRegister priv={p.priv} />, trust: () => <TrustEscrow />, stress: () => <StressPreview />,
  // invest
  portfolio: () => <Portfolio />, screener: () => <Screener />, stock: (p) => <StockDetail t={p.t} />, ticket: (p) => <Ticket t={p.t} side={p.side} />, confirmInvest: (p) => <ConfirmInvest amount={p.amount} />,
  rebalance: () => <Rebalance />, riskProfile: () => <RiskProfile />, simulation: () => <Simulation />, audit: () => <QuarterlyAudit />, coown: (p) => <CoOwn id={p.id} />, club: (p) => <Club id={p.id} />,
  fundDetail: (p) => <FundDetail id={p.id} />, funds: () => <Funds />, invPage: (p) => <InvestPage page={p.page} />,
  // nahl & hive
  briefing: () => <Briefing />, nahlHistory: () => <NahlHistory />, hive: (p) => <Hive tab={p.tab} />,
};

export function routeEl(r: Route): ReactNode {
  const f = ROUTES[r.name];
  return f ? f(r.params ?? {}) : null;
}
