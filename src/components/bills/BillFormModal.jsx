import { useEffect, useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { TX_TYPES } from '../../constants';
import { useTransactions } from '../../hooks/useTransactions';
import { validateAmountField } from '../../utils/validation';

const emptyBill = () => ({ name: '', category: '', amount: '', dueDay: '1', note: '', active: true });

/** Add / edit a recurring monthly bill. */
export function BillFormModal({ show, onHide, bill = null, onSaved }) {
  const { categories, addBill, updateBill, settings } = useTransactions();
  const [form, setForm] = useState(emptyBill);
  const [errors, setErrors] = useState({});

  const isEdit = Boolean(bill);
  const expenseCategories = categories.filter((c) => c.type === TX_TYPES.EXPENSE);

  useEffect(() => {
    if (!show) return;
    setErrors({});
    setForm(() => {
      if (bill) return { ...emptyBill(), ...bill, amount: String(bill.amount), dueDay: String(bill.dueDay) };
      const firstExpense = categories.find((c) => c.type === TX_TYPES.EXPENSE);
      return { ...emptyBill(), category: firstExpense?.id ?? '' };
    });
  }, [show, bill, categories]);

  const setField = (field) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = {};

    if (!String(form.name).trim()) found.name = 'Give the bill a name.';
    if (!form.category) found.category = 'Pick a category.';
    const amountError = validateAmountField(form.amount, { allowZero: false });
    if (amountError) found.amount = amountError;
    const day = Number(form.dueDay);
    if (!Number.isFinite(day) || day < 1 || day > 28) found.dueDay = 'Choose a day between 1 and 28.';

    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }

    const payload = { ...form, amount: Number(form.amount), dueDay: day };
    if (isEdit) updateBill(bill.id, payload);
    else addBill(payload);

    onSaved?.(isEdit ? 'updated' : 'created', payload);
    onHide();
  };

  return (
    <Modal show={show} onHide={onHide} centered scrollable>
      <Form onSubmit={handleSubmit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h5">
            <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-plus-circle'} me-2`} aria-hidden="true" />
            {isEdit ? 'Edit bill' : 'New monthly bill'}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form.Group className="mb-3" controlId="bill-name">
            <Form.Label>Name</Form.Label>
            <Form.Control
              type="text"
              value={form.name}
              onChange={setField('name')}
              isInvalid={Boolean(errors.name)}
              placeholder="e.g. Rent"
              autoFocus
            />
            <Form.Control.Feedback type="invalid">{errors.name}</Form.Control.Feedback>
          </Form.Group>

          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <Form.Group controlId="bill-amount">
                <Form.Label>Usual amount ({settings.currency})</Form.Label>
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
                <Form.Text muted>You can adjust it for any single month later.</Form.Text>
              </Form.Group>
            </div>

            <div className="col-12 col-sm-6">
              <Form.Group controlId="bill-due-day">
                <Form.Label>Due day of month</Form.Label>
                <Form.Select value={form.dueDay} onChange={setField('dueDay')} isInvalid={Boolean(errors.dueDay)}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.dueDay}</Form.Control.Feedback>
              </Form.Group>
            </div>

            <div className="col-12">
              <Form.Group controlId="bill-category">
                <Form.Label>Category</Form.Label>
                <Form.Select value={form.category} onChange={setField('category')} isInvalid={Boolean(errors.category)}>
                  <option value="">Select a category…</option>
                  {expenseCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.category}</Form.Control.Feedback>
              </Form.Group>
            </div>

            <div className="col-12">
              <Form.Group controlId="bill-note">
                <Form.Label>
                  Note <span className="text-body-secondary">(optional)</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={form.note}
                  onChange={setField('note')}
                  placeholder="Account number, plan, provider…"
                />
              </Form.Group>
            </div>

            {isEdit ? (
              <div className="col-12">
                <Form.Check
                  type="switch"
                  id="bill-active"
                  label="Active — include this bill every month"
                  checked={form.active !== false}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                />
              </div>
            ) : null}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onHide}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            {isEdit ? 'Save bill' : 'Add bill'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default BillFormModal;
