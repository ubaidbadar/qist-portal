import DocumentsPanel from '../documents/documents_panel';
import { useParams, useSearchParams } from 'react-router-dom';
import MobileSections from '../../shared/mobile_sections';
import { useQuery } from '@tanstack/react-query';
import type { ContractWithSchedule } from '@shop/shared';
import { Alert, Card, Skeleton } from '../../ui';
import ListSkeleton from '../../shared/list_skeleton';
import SummarySkeleton from '../../shared/summary_skeleton';
import Page from '../../shared/page';
import QueryView from '../../shared/query_view';
import ContractLockPanel from '../locks/contract_lock_panel';
import LedgerCard from '../payments/ledger_card';
import ContractActions from './contract_actions';
import ContractOverview from './contract_overview';
import ContractInfoCard from './contract_info_card';
import { contractQuery } from './queries';
import ScheduleTable from './schedule_table';

export default function ContractPage() {
  const { contractId = '' } = useParams();
  const query = useQuery(contractQuery(contractId));
  const contract = query.data;
  const title = contract?.customerName ?? 'Contract';

  return (
    <Page
      title={title}
      description={contract?.deviceLabel}
      breadcrumbs={[{ label: 'Contracts', to: '/contracts' }, { label: 'Details' }]}
      actions={contract && <ContractActions contract={contract} />}
    >
      <QueryView query={query} skeleton={
        <div className="space-y-5" role="status" aria-label="Loading contract details">
          <SummarySkeleton className="hidden gap-3 sm:grid sm:grid-cols-3" />
          <Card padding="sm" className="space-y-3 sm:hidden" aria-hidden="true">
            <Skeleton className="h-12 w-40" />
            <Skeleton className="h-10 w-full" />
          </Card>
          <Card aria-hidden="true"><Skeleton className="h-24 w-full" /></Card>
          <div aria-hidden="true"><ListSkeleton rows={4} /></div>
        </div>
      }>
        {(loaded) => <ContractDetails contract={loaded} />}
      </QueryView>
    </Page>
  );
}

function ContractDetails({ contract }: { contract: ContractWithSchedule }) {
  const [params, setParams] = useSearchParams();
  const sections = ['Overview', 'Installments', 'Payments', 'Device', 'Documents'];
  const selected = sections.find((section) => section.toLowerCase() === params.get('section')) ?? 'Overview';
  const sectionClass = (section: string) => selected === section ? '' : 'hidden lg:block';
  return (
    <div className="space-y-5">
      {contract.status === 'cancelled' && <Alert tone="warning" title="Cancelled">{contract.cancelReason}</Alert>}
      <ContractOverview contract={contract} />
      <MobileSections sections={sections} selected={selected} onSelect={(section) => setParams({ section: section.toLowerCase() }, { replace: true })} />
      <div className={sectionClass('Device')}><ContractLockPanel contract={contract} /></div>
      <div className={`items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)] ${selected === 'Device' ? 'hidden lg:grid' : 'grid'}`}>
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          <Card padding="none" className={`overflow-hidden ${sectionClass('Installments')}`}>
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-ink">Installment schedule</h2>
              <p className="mt-1 text-sm text-muted">Due dates, received amounts and payment status.</p>
            </div>
            <div className="px-4 py-3 sm:px-5">
              <ScheduleTable installments={contract.installments} />
            </div>
          </Card>
          <div className={sectionClass('Payments')}><LedgerCard contractId={contract._id} payments={contract.payments} /></div>
          <div className={sectionClass('Documents')}><DocumentsPanel target={{ contractId: contract._id }} /></div>
        </div>
        <div className={`order-1 min-w-0 lg:order-2 ${sectionClass('Overview')}`}>
          <ContractInfoCard contract={contract} />
        </div>
      </div>
    </div>
  );
}
