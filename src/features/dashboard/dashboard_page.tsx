import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarClock, Wallet } from 'lucide-react';
import { todayInShops } from '@shop/shared';
import { StatCard } from '../../ui';
import { ALL_BRANCHES, useActiveBranch } from '../../auth';
import ListSkeleton from '../../shared/list_skeleton';
import SummarySkeleton from '../../shared/summary_skeleton';
import MoneyText from '../../shared/money_text';
import Page from '../../shared/page';
import QueryView from '../../shared/query_view';
import NewContractButton from '../contracts/new_contract_button';
import PaymentLauncher from '../payments/payment_launcher';
import AttentionPanel from './attention_panel';
import ContractsPanel from './contracts_panel';
import PaymentsPanel from './payments_panel';
import { dashboardQuery } from './queries';

/** All dashboard panels share one authenticated query and one MongoDB snapshot. */
export default function DashboardPage() {
  const { branchId } = useActiveBranch();
  const branch = branchId === ALL_BRANCHES ? undefined : branchId;
  const date = todayInShops();
  const query = useQuery(dashboardQuery(date, branch));

  return (
    <Page branchScoped title="Dashboard" description="Today's collections and overdue installments." actions={<><NewContractButton className="flex-1 lg:flex-none" /><PaymentLauncher className="flex-1 lg:hidden" variant="outline" /></>}>
      <div className="space-y-4 lg:space-y-5">
        <QueryView query={query} skeleton={
          <div className="space-y-4 lg:space-y-5" role="status" aria-label="Loading dashboard">
            <SummarySkeleton className="lg:hidden" compact />
            <SummarySkeleton className="hidden gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-3" />
            <div className="grid gap-5 lg:grid-cols-2" aria-hidden="true">
              <ListSkeleton rows={3} />
              <ListSkeleton rows={3} />
            </div>
            <div aria-hidden="true"><ListSkeleton rows={3} /></div>
          </div>
        }>
          {(snapshot) => (
            <>
              <section aria-label="Mobile business overview" className="rounded-panel bg-surface p-4 shadow-card lg:hidden">
                <p className="text-sm text-muted">Collected today</p>
                <p className="mt-1 break-words text-3xl font-semibold tracking-tight text-ink tabular-nums"><MoneyText amount={snapshot.collections.total} /></p>
                <p className="mt-1 text-xs text-muted">{snapshot.collections.count} payment receipts</p>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div className="min-w-0">
                    <p className="text-xs text-muted">Overdue balance</p>
                    <p className="mt-1 break-words text-base font-semibold text-ink tabular-nums"><MoneyText amount={snapshot.overdue.reduce((sum, account) => sum + account.overdueAmount, 0)} /></p>
                  </div>
                  <div className="min-w-0 border-s border-border ps-3">
                    <p className="text-xs text-muted">Overdue accounts</p>
                    <p className="mt-1 text-base font-semibold text-ink tabular-nums">{snapshot.overdue.length}</p>
                  </div>
                </div>
              </section>
              <section aria-label="Business overview" className="hidden gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Collected today"
                  value={<MoneyText amount={snapshot.collections.total} />}
                  hint={`${snapshot.collections.count} payment receipts`}
                  icon={Wallet}
                  tone="success"
                />
                <StatCard
                  label="Overdue accounts"
                  value={snapshot.overdue.length}
                  hint="Accounts needing attention"
                  icon={AlertTriangle}
                  tone="danger"
                />
                <StatCard
                  label="Overdue balance"
                  value={<MoneyText amount={snapshot.overdue.reduce((sum, account) => sum + account.overdueAmount, 0)} />}
                  hint="Across the selected branch"
                  icon={CalendarClock}
                  tone="warning"
                />
              </section>
              <div className="mt-4 grid items-stretch gap-4 lg:mt-5 lg:gap-5 lg:grid-cols-2">
                <AttentionPanel accounts={snapshot.overdue} />
                <PaymentsPanel payments={snapshot.payments} />
              </div>
              <div className="mt-4 lg:mt-5">
                <ContractsPanel contracts={snapshot.contracts} />
              </div>
            </>
          )}
        </QueryView>
      </div>
    </Page>
  );
}
