import { useEffect, useMemo, useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { TX_TYPES } from '../../constants';
import { useTransactions } from '../../hooks/useTransactions';
import { todayISO } from '../../utils/format';
import { validateTransaction } from '../../utils/validation';

const emptyForm = () => ({
  type: TX_TYPES.EXPENSE,
  description: '',
  amount: '',
  category: '',
  date: todayISO(),
  note: '',
});

/** Add / edit form used for both create and update flows. */
export function TransactionFormModal({ show, onHide, transaction = null, onSaved }) {
  const { categories, addTransaction, updateTransaction, settings } = useTransactions();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [addAnother, setAddAnother] = useState(false);

  const isEdit = Boolean(transaction);

  useEffect(() => {
    if (!show) return;
    setErrors({});
    setForm(() => {
      if (transaction) {
        // Keep the saved category even if it belongs to the other type.
        return { ...emptyForm(), ...transaction, amount: String(transaction.amount) };
      }
      const defaults = emptyForm();
      const firstMatch = categories.find((c) => c.type === defaults.type);
      return { ...defaults, category: firstMatch?.id ?? '' };
    });
  }, [show, transaction, categories]);

  const availableCategories = useMemo(() => {
    const matching = categories.filter((c) => c.type === form.type);
    const current = categories.find((c) => c.id === form.category);
    // Surface the current selection even when it sits under the other type.
    return current && !matching.some((c) => c.id === current.id) ? [current, ...matching] : matching;
  }, [categories, form.type, form.category]);

  const setField = (field) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // Switching type re-points the category in the same update, so no effect can
  // race with the freshly loaded form values.
  const handleTypeChange = (type) => {
    setForm((current) => {
      const matching = categories.filter((c) => c.type === type);
      const keepCurrent = matching.some((c) => c.id === current.category);
      return { ...current, type, category: keepCurrent ? current.category : (matching[0]?.id ?? '') };
    });
    setErrors((current) => ({ ...current, type: undefined, category: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const { valid, errors: found } = validateTransaction(form);
    if (!valid) {
      setErrors(found);
      return;
    }

    const payload = { ...form, amount: Number(form.amount) };
    if (isEdit) {
      updateTransaction(transaction.id, payload);
      onSaved?.('updated', payload);
      onHide();
      return;
    }

    addTransaction(payload);
    onSaved?.('created', payload);

    if (addAnother) {
      setForm((current) => ({
        ...emptyForm(),
        type: current.type,
        category: current.category,
        date: current.date,
      }));
      setErrors({});
    } else {
      onHide();
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered scrollable backdrop="static">
      <Form onSubmit={handleSubmit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h5">
            <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-plus-circle'} me-2`} aria-hidden="true" />
            {isEdit ? 'Edit transaction' : 'New transaction'}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="btn-group w-100 mb-3" role="group" aria-label="Transaction type">
            {[TX_TYPES.EXPENSE, TX_TYPES.INCOME].map((type) => (
              <button
                key={type}
                type="button"
                className={`btn ${
                  form.type === type
                    ? type === TX_TYPES.INCOME
                      ? 'btn-success'
                      : 'btn-danger'
                    : 'btn-outline-secondary'
                }`}
                aria-pressed={form.type === type}
                onClick={() => handleTypeChange(type)}
              >
                <i
                  className={`bi ${type === TX_TYPES.INCOME ? 'bi-arrow-down-circle' : 'bi-arrow-up-circle'} me-2`}
                  aria-hidden="true"
                />
                {type === TX_TYPES.INCOME ? 'Income' : 'Expense'}
              </button>
            ))}
          </div>

          <Form.Group className="mb-3" controlId="tx-description">
            <Form.Label>Description</Form.Label>
            <Form.Control
              type="text"
              value={form.description}
              onChange={setField('description')}
              isInvalid={Boolean(errors.description)}
              placeholder="e.g. Groceries at Naivas"
              autoFocus
            />
            <Form.Control.Feedback type="invalid">{errors.description}</Form.Control.Feedback>
          </Form.Group>

          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <Form.Group controlId="tx-amount">
                <Form.Label>Amount ({settings.currency})</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.amount}
                  onChange={setField('amount')}
                  isInvalid={Boolean(errors.amount)}
                  placeholder="0.00"
                />
                <Form.Control.Feedback type="invalid">{errors.amount}</Form.Control.Feedback>
              </Form.Group>
            </div>

            <div className="col-12 col-sm-6">
              <Form.Group controlId="tx-date">
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date}
                  onChange={setField('date')}
                  isInvalid={Boolean(errors.date)}
                />
                <Form.Control.Feedback type="invalid">{errors.date}</Form.Control.Feedback>
              </Form.Group>
            </div>

            <div className="col-12">
              <Form.Group controlId="tx-category">
                <Form.Label>Category</Form.Label>
                <Form.Select value={form.category} onChange={setField('category')} isInvalid={Boolean(errors.category)}>
                  <option value="">Select a category…</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.category}</Form.Control.Feedback>
                <Form.Text muted>Manage categories from the Settings tab.</Form.Text>
              </Form.Group>
            </div>

            <div className="col-12">
              <Form.Group controlId="tx-note">
                <Form.Label>
                  Note <span className="text-body-secondary">(optional)</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.note}
                  onChange={setField('note')}
                  isInvalid={Boolean(errors.note)}
                  placeholder="Anything worth remembering about this entry"
                />
                <Form.Control.Feedback type="invalid">{errors.note}</Form.Control.Feedback>
              </Form.Group>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer className="justify-content-between flex-wrap gap-2">
          {!isEdit ? (
            <Form.Check
              type="switch"
              id="tx-add-another"
              label="Keep adding"
              checked={addAnother}
              onChange={(event) => setAddAnother(event.target.checked)}
            />
          ) : (
            <span />
          )}
          <div className="d-flex gap-2">
            <Button variant="outline-secondary" onClick={onHide}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {isEdit ? 'Save changes' : 'Add transaction'}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default TransactionFormModal;
