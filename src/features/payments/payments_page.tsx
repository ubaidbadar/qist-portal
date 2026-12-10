import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Banknote, ChevronDown, Receipt, Wallet } from 'lucide-react';
import { todayInShops, type Collections, type Payment } from '@shop/shared';
import { Badge, Card, EmptyState, Input, StatCard } from '../../ui';
import { ALL_BRANCHES, useActiveBranch } from '../../auth';
import DataTable, { type Column } from '../../shared/data_table';
import MobileRecord from '../../shared/mobile_record';
import ListSkeleton from '../../shared/list_skeleton';
import SummarySkeleton from '../../shared/summary_skeleton';
import MoneyText from '../../shared/money_text';
import Page from '../../shared/page';
import QueryView from '../../shared/query_view';
import { METHOD_LABELS } from './labels';
import PaymentLauncher from './payment_launcher';
import { paymentsOverviewQuery } from './queries';

const COLUMNS: Column<Payment>[] = [
  { header: 'Receipt', cell: (p) => <Link to={`/payments/${p._id}/receipt`} className="font-medium text-ink hover:underline">{p.receiptNumber}</Link> },
  { header: 'Customer', cell: (p) => <Link to={`/contracts/${p.contractId}`} className="hover:underline">{p.customerName}</Link> },
  { header: 'Amount', cell: (p) => <MoneyText amount={p.amount} className={p.voidedAt ? 'line-through opacity-60' : ''} />, className: 'text-right' },
  { header: 'Method', cell: (p) => METHOD_LABELS[p.method] },
  { header: 'Received by', cell: (p) => p.receivedByName, hideOnMobile: true },
  { header: 'Branch', cell: (p) => p.branch?.name ?? '–', hideOnMobile: true },
  { header: '', cell: (p) => p.voidedAt && <Badge variant="neutral" pill>Void</Badge> },
];

/** A day's takings (default today) at the branch in the switcher: totals to count the cash against, and each receipt. */
export default function PaymentsPage() {
  const { branchId } = useActiveBranch();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? todayInShops();
  const branch = branchId === ALL_BRANCHES ? undefined : branchId;
  const query = useInfiniteQuery(paymentsOverviewQuery(date, branch));

  return (
    <Page branchScoped compact title="Payments" description="Record installments, review collections, and open receipts." actions={<PaymentLauncher />}>
      <div className="space-y-4 lg:space-y-6">
        <div className="max-w-56">
          <Input
            label="Collection date"
            type="date"
            value={date}
            max={todayInShops()}
            onChange={(event) => setParams(event.target.value ? { date: event.target.value } : {}, { replace: true })}
          />
        </div>
        <QueryView query={query} skeleton={
          <div className="space-y-4 lg:space-y-6" role="status" aria-label="Loading payments">
            <SummarySkeleton className="grid gap-4 md:grid-cols-3" />
            <ListSkeleton rows={4} />
          </div>
        }>
          {(loaded) => (
            <div className="space-y-4 lg:space-y-6">
              <CollectionsSummary collections={loaded.pages[0].collections} />
            <DataTable
              rows={loaded.pages.flatMap((page) => page.items)}
              columns={COLUMNS}
              mobileRow={(p) => <MobileRecord icon={Receipt}
                title={<Link to={`/payments/${p._id}/receipt`}>{p.customerName}</Link>}
                subtitle={`${p.receiptNumber} · ${METHOD_LABELS[p.method]}`}
                aside={<><MoneyText amount={p.amount} className={p.voidedAt ? 'line-through opacity-60' : ''} />{p.voidedAt && <Badge variant="neutral" pill>Void</Badge>}</>} />}
              rowKey={(p) => p._id}
              rowHref={(p) => `/payments/${p._id}/receipt`}
              hasMore={query.hasNextPage}
              loadingMore={query.isFetchingNextPage}
              onLoadMore={() => void query.fetchNextPage()}
              empty={<EmptyState icon={Receipt} title="No payments this day" description="Use Record payment above to add a payment." />}
            />
            </div>
          )}
        </QueryView>
      </div>
    </Page>
  );
}

function CollectionsSummary({ collections }: { collections: Collections }) {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <StatCard label="Collected" value={<MoneyText amount={collections.total} />} icon={Wallet} hint={`${collections.count} receipts · excludes voids`} tone="success" />
      <div className="lg:hidden">
        <details className="group rounded-card bg-surface shadow-card">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium text-ink">
            Collection breakdown <ChevronDown size={18} className="group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-4 border-t border-border p-4">
            <p className="text-xs font-semibold text-muted">By method</p>
            <Breakdown rows={collections.byMethod.map((m) => ({ key: m.method, label: METHOD_LABELS[m.method], total: m.total }))} />
            <p className="text-xs font-semibold text-muted">By person</p>
            <Breakdown rows={collections.byStaff.map((s) => ({ key: s.userId, label: s.name, total: s.total }))} />
          </div>
        </details>
      </div>
      <Card className="hidden lg:block">
        <p className="mb-2 flex items-center gap-2 text-sm text-muted"><Banknote size={16} aria-hidden="true" /> By method</p>
        <Breakdown rows={collections.byMethod.map((m) => ({ key: m.method, label: METHOD_LABELS[m.method], total: m.total }))} />
      </Card>
      <Card className="hidden lg:block">
        <p className="mb-2 text-sm text-muted">By person</p>
        <Breakdown rows={collections.byStaff.map((s) => ({ key: s.userId, label: s.name, total: s.total }))} />
      </Card>
    </div>
  );
}

function Breakdown({ rows }: { rows: { key: string; label: string; total: number }[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted">Nothing yet.</p>;
  return (
    <ul className="space-y-1 text-sm">
      {rows.map((row) => (
        <li key={row.key} className="flex justify-between gap-3">
          <span className="text-body">{row.label}</span>
          <MoneyText amount={row.total} className="text-ink" />
        </li>
      ))}
    </ul>
  );
}
