import { useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { CONTRACT_STATUSES, type Contract } from '@shop/shared';
import { EmptyState, Select } from '../../ui';
import { ALL_BRANCHES, useActiveBranch } from '../../auth';
import usePagedList from '../../hooks/usePagedList';
import DataTable from '../../shared/data_table';
import ListSkeleton from '../../shared/list_skeleton';
import Page from '../../shared/page';
import QueryView from '../../shared/query_view';
import { contractColumns, MobileContractRow } from './contract_columns';
import NewContractButton from './new_contract_button';
import { CONTRACTS_KEY } from './queries';

const ALL = '';
const STATUS_LABELS = { active: 'Active', completed: 'Completed', defaulted: 'Defaulted', cancelled: 'Cancelled' } as const;
const STATUS_OPTIONS = [{ value: ALL, label: 'All contracts' }, ...CONTRACT_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] }))];

/** Sales of the branch chosen in the switcher (owners can see all branches). The status filter lives in the URL. */
export default function ContractsPage() {
  const { branchId, branches } = useActiveBranch();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? ALL;
  const allBranches = branchId === ALL_BRANCHES;
  const list = usePagedList<Contract>(CONTRACTS_KEY, '/contracts', { branchId: allBranches ? undefined : branchId, status: status || undefined });

  return (
    <Page branchScoped compact title="Contracts" description="Browse installment sales and track contract status." actions={<NewContractButton />}>
      <div className="space-y-4">
        <div role="group" aria-label="Filter contracts" className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar lg:hidden">
          {STATUS_OPTIONS.map((option) => (
            <button key={option.value} type="button" aria-pressed={status === option.value}
              onClick={() => setParams(option.value ? { status: option.value } : {}, { replace: true })}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-pill border px-3 text-sm font-medium ${status === option.value ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-muted'}`}>
              {option.value ? option.label : 'All'}
            </button>
          ))}
        </div>
        <div className="hidden w-56 lg:block">
          <Select label="Contract status" options={STATUS_OPTIONS} value={status} onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {}, { replace: true })} />
        </div>
        <QueryView query={{ ...list, data: list.rows }} skeleton={<ListSkeleton rows={5} />}>
          {(rows) => (
            <DataTable
              rows={rows}
              columns={contractColumns({ showBranch: allBranches, showCustomer: true })}
              mobileRow={(contract) => <MobileContractRow contract={contract} showCustomer showBranch={allBranches && branches.length > 1} />}
              rowKey={(contract) => contract._id}
              rowHref={(contract) => `/contracts/${contract._id}`}
              hasMore={list.hasNextPage}
              loadingMore={list.isFetchingNextPage}
              onLoadMore={list.loadMore}
              empty={
                <EmptyState
                  icon={FileText}
                  title={status ? 'No contracts with this status' : 'No contracts here yet'}
                  description={status ? 'Try All contracts to see sales in other statuses.' : 'Sell a phone on installments to create the first one.'}
                  action={!status && <NewContractButton />}
                />
              }
            />
          )}
        </QueryView>
      </div>
    </Page>
  );
}
