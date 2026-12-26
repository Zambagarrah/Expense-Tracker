import { useRef, useState } from 'react';
import { useTransactions } from '../../hooks/useTransactions';
import { useToast } from '../../hooks/useToast';
import { csvToTransactions, exportCSV, exportJSON, exportPDF } from '../../utils/exporters';
import { ConfirmDialog } from '../ui/ConfirmDialog';

/** Backup, restore, import and reset controls. */
export function DataManager() {
  const {
    transactions,
    categories,
    budgets,
    settings,
    theme,
    addTransactions,
    replaceState,
    resetState,
  } = useTransactions();
  const toast = useToast();

  const jsonInput = useRef(null);
  const csvInput = useRef(null);
  const [confirm, setConfirm] = useState(null);

  const snapshot = () => ({ version: 2, transactions, categories, budgets, settings, theme });

  const handleJSONImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const payload = JSON.parse(await file.text());
      setConfirm({
        title: 'Restore backup',
        message: `This replaces your current data with ${payload?.transactions?.length ?? 0} transactions from the backup. Continue?`,
        confirmLabel: 'Restore',
        onConfirm: () => {
          replaceState(payload);
          toast.success('Backup restored.');
        },
      });
    } catch {
      toast.error('That file is not a valid backup.');
    }
  };

  const handleCSVImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const rows = csvToTransactions(await file.text()).filter((row) => Number(row.amount) > 0);
      if (!rows.length) {
        toast.warning('No importable rows found. Expected columns: Date, Type, Description, Category, Amount.');
        return;
      }
      setConfirm({
        title: 'Import transactions',
        message: `Add ${rows.length} transaction(s) from ${file.name} to your existing data?`,
        confirmLabel: 'Import',
        variant: 'primary',
        onConfirm: () => {
          addTransactions(rows);
          toast.success(`Imported ${rows.length} transactions.`);
        },
      });
    } catch {
      toast.error('Could not read that CSV file.');
    }
  };

  const guardEmpty = () => {
    if (transactions.length) return false;
    toast.warning('There is nothing to export yet.');
    return true;
  };

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-transparent">
        <h3 className="h6 mb-0">Data</h3>
      </div>
      <div className="card-body">
        <p className="small text-body-secondary">
          Your data is saved to your account. Export a backup regularly to keep your own copy.
        </p>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => {
              const name = exportJSON(snapshot());
              toast.success(`Backup saved as ${name}.`);
            }}
          >
            <i className="bi bi-download me-1" aria-hidden="true" />
            Backup (JSON)
          </button>

          <button
            type="button"
            className="btn btn-outline-success"
            onClick={() => {
              if (guardEmpty()) return;
              const name = exportCSV(transactions, categories);
              toast.success(`Exported ${transactions.length} rows to ${name}.`);
            }}
          >
            <i className="bi bi-filetype-csv me-1" aria-hidden="true" />
            Export all (CSV)
          </button>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => {
              if (guardEmpty()) return;
              try {
                const name = exportPDF(transactions, categories, {
                  currency: settings.currency,
                  initialBalance: settings.initialBalance,
                  title: 'Full expense report',
                });
                toast.success(`Saved ${name}.`);
              } catch {
                toast.error('Could not generate the PDF.');
              }
            }}
          >
            <i className="bi bi-filetype-pdf me-1" aria-hidden="true" />
            Full report (PDF)
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <button type="button" className="btn btn-outline-secondary" onClick={() => jsonInput.current?.click()}>
            <i className="bi bi-upload me-1" aria-hidden="true" />
            Restore backup
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => csvInput.current?.click()}>
            <i className="bi bi-file-earmark-arrow-up me-1" aria-hidden="true" />
            Import CSV
          </button>
          <input ref={jsonInput} type="file" accept="application/json,.json" hidden onChange={handleJSONImport} />
          <input ref={csvInput} type="file" accept="text/csv,.csv" hidden onChange={handleCSVImport} />
        </div>

        <hr />

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <p className="mb-0 fw-semibold">Reset everything</p>
            <p className="small text-body-secondary mb-0">
              Deletes {transactions.length} transaction(s), budgets and custom categories.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() =>
              setConfirm({
                title: 'Reset all data',
                message: 'This permanently deletes every transaction, budget and custom category. This cannot be undone.',
                confirmLabel: 'Delete everything',
                onConfirm: () => {
                  resetState();
                  toast.success('All data cleared.');
                },
              })
            }
          >
            <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <ConfirmDialog
        show={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        variant={confirm?.variant ?? 'danger'}
        onConfirm={() => {
          confirm?.onConfirm?.();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

export default DataManager;
