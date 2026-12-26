import { useEffect, useMemo, useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { useToast } from '../hooks/useToast';
import {
  DEFAULT_FILTERS,
  filterTransactions,
  paginate,
  resolveDateRange,
  sortTransactions,
  summarize,
} from '../utils/analytics';
import { exportCSV, exportPDF } from '../utils/exporters';
import { formatCurrency } from '../utils/format';
import { DATE_PRESETS } from '../constants';
import { TransactionFilters } from '../components/transactions/TransactionFilters';
import { TransactionTable } from '../components/transactions/TransactionTable';
import { Pagination } from '../components/transactions/Pagination';
import { TransactionFormModal } from '../components/transactions/TransactionFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function TransactionsView() {
  const {
    transactions,
    categories,
    settings,
    updateSettings,
    deleteTransaction,
    deleteTransactions,
    restoreTransactions,
    addTransaction,
  } = useTransactions();
  const toast = useToast();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  const filtered = useMemo(() => filterTransactions(transactions, filters), [transactions, filters]);
  const sorted = useMemo(
    () => sortTransactions(filtered, filters.sortBy, filters.sortDir),
    [filtered, filters.sortBy, filters.sortDir],
  );
  const pageData = useMemo(() => paginate(sorted, page, settings.pageSize), [sorted, page, settings.pageSize]);
  const totals = useMemo(() => summarize(filtered), [filtered]);

  // Snap back to a valid page whenever the result set shrinks.
  useEffect(() => {
    if (page !== pageData.page) setPage(pageData.page);
  }, [page, pageData.page]);

  useEffect(() => {
    setSelectedIds([]);
  }, [filters, page]);

  const rangeLabel = useMemo(() => {
    const preset = DATE_PRESETS.find((p) => p.id === filters.datePreset)?.label ?? 'All time';
    if (filters.datePreset !== 'custom') return preset;
    const { from, to } = resolveDateRange('custom', filters);
    return `${from || 'start'} → ${to || 'today'}`;
  }, [filters]);

  const handleSort = (field) => {
    setFilters((current) => ({
      ...current,
      sortBy: field,
      sortDir: current.sortBy === field && current.sortDir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    if (pendingDelete.mode === 'single') {
      const removed = pendingDelete.tx;
      deleteTransaction(removed.id);
      toast.success(`Deleted “${removed.description}”.`, {
        action: { label: 'Undo', onClick: () => restoreTransactions([removed]) },
        duration: 6000,
      });
    } else {
      const removed = transactions.filter((tx) => selectedIds.includes(tx.id));
      deleteTransactions(selectedIds);
      setSelectedIds([]);
      toast.success(`Deleted ${removed.length} transactions.`, {
        action: { label: 'Undo', onClick: () => restoreTransactions(removed) },
        duration: 6000,
      });
    }
    setPendingDelete(null);
  };

  const handleDuplicate = (tx) => {
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = tx;
    addTransaction(rest);
    toast.info(`Duplicated “${tx.description}”.`);
  };

  const handleExportCSV = () => {
    if (!sorted.length) return toast.warning('Nothing to export with the current filters.');
    const name = exportCSV(sorted, categories);
    return toast.success(`Exported ${sorted.length} rows to ${name}.`);
  };

  const handleExportPDF = () => {
    if (!sorted.length) return toast.warning('Nothing to export with the current filters.');
    try {
      const name = exportPDF(sorted, categories, {
        currency: settings.currency,
        initialBalance: 0,
        rangeLabel,
        title: 'Transaction report',
      });
      return toast.success(`Saved ${name}.`);
    } catch {
      return toast.error('Could not generate the PDF. Please try again.');
    }
  };

  const openAddModal = () => {
    setEditing(null);
    setShowForm(true);
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1">Transactions</h2>
          <p className="text-body-secondary small mb-0">
            {rangeLabel} · Income {formatCurrency(totals.income, settings.currency)} · Expenses{' '}
            {formatCurrency(totals.expense, settings.currency)} · Net{' '}
            <span className={totals.net >= 0 ? 'text-success' : 'text-danger'}>
              {formatCurrency(totals.net, settings.currency)}
            </span>
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-success" onClick={handleExportCSV}>
            <i className="bi bi-filetype-csv me-1" aria-hidden="true" />
            CSV
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={handleExportPDF}>
            <i className="bi bi-filetype-pdf me-1" aria-hidden="true" />
            PDF
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add transaction
          </button>
        </div>
      </div>

      <TransactionFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        categories={categories}
        resultCount={filtered.length}
        totalCount={transactions.length}
      />

      {selectedIds.length ? (
        <div className="alert alert-secondary d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
          <span className="small">
            <strong>{selectedIds.length}</strong> selected
          </span>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedIds([])}>
              Clear selection
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={() => setPendingDelete({ mode: 'bulk' })}>
              <i className="bi bi-trash me-1" aria-hidden="true" />
              Delete selected
            </button>
          </div>
        </div>
      ) : null}

      <TransactionTable
        transactions={pageData.items}
        categories={categories}
        currency={settings.currency}
        sortBy={filters.sortBy}
        sortDir={filters.sortDir}
        onSort={handleSort}
        onEdit={(tx) => {
          setEditing(tx);
          setShowForm(true);
        }}
        onDelete={(tx) => setPendingDelete({ mode: 'single', tx })}
        onDuplicate={handleDuplicate}
        selectedIds={selectedIds}
        onToggleSelect={(id) =>
          setSelectedIds((current) =>
            current.includes(id) ? current.filter((existing) => existing !== id) : [...current, id],
          )
        }
        onToggleSelectAll={(checked) => setSelectedIds(checked ? pageData.items.map((tx) => tx.id) : [])}
        emptyAction={
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add transaction
          </button>
        }
      />

      <Pagination
        page={pageData.page}
        totalPages={pageData.totalPages}
        start={pageData.start}
        end={pageData.end}
        total={pageData.total}
        pageSize={settings.pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          updateSettings({ pageSize: size });
          setPage(1);
        }}
      />

      <TransactionFormModal
        show={showForm}
        onHide={() => {
          setShowForm(false);
          setEditing(null);
        }}
        transaction={editing}
        onSaved={(mode) => toast.success(mode === 'created' ? 'Transaction added.' : 'Transaction updated.')}
      />

      <ConfirmDialog
        show={Boolean(pendingDelete)}
        title="Delete transaction"
        message={
          pendingDelete?.mode === 'bulk'
            ? `Delete ${selectedIds.length} selected transactions? You can undo this right after.`
            : `Delete “${pendingDelete?.tx?.description}”? You can undo this right after.`
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default TransactionsView;
