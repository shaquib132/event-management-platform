import { useState } from 'react';
import { AlertCircle, Check, Loader2, Ticket } from 'lucide-react';
import { getRemainingSeats, isDarkColor } from '../workspace/workspaceUtils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s\-()]{7,15}$/;

const initialValue = (field) => {
  if (field.type === 'checkbox') return field.options?.length > 0 ? [] : false;
  return '';
};

const isEmpty = (value) =>
  Array.isArray(value) ? value.length === 0 : value === false || value === undefined || value === null || String(value).trim() === '';

// Returns an object like { fieldId: 'error message' } — empty object means the form is valid.
const validateForm = (fields, values, ticketId) => {
  const errors = {};
  if (!ticketId) errors.ticket = 'Please select a ticket';

  fields.forEach((f) => {
    const value = values[f.fieldId];
    if (isEmpty(value)) {
      if (f.required) errors[f.fieldId] = `${f.label} is required`;
      return;
    }
    if (f.type === 'email' && !EMAIL_REGEX.test(value)) errors[f.fieldId] = 'Enter a valid email address';
    if (f.type === 'phone' && !PHONE_REGEX.test(value)) errors[f.fieldId] = 'Enter a valid phone number';
    if (f.type === 'number' && Number.isNaN(Number(value))) errors[f.fieldId] = 'Enter a valid number';
  });
  return errors;
};

function FieldInput({ field, value, onChange, disabled, inputStyle }) {
  const base = 'w-full rounded-xl border px-4 py-3 text-sm shadow-sm transition focus:outline-none focus:ring-4 focus:ring-slate-300/40 disabled:opacity-60';
  const common = { id: field.fieldId, disabled, placeholder: field.placeholder || '', className: base, style: inputStyle };

  switch (field.type) {
    case 'textarea':
      return <textarea rows={4} {...common} value={value} onChange={(e) => onChange(e.target.value)} />;

    case 'select':
      return (
        <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.placeholder || 'Select an option'}</option>
          {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );

    case 'radio':
      return (
        <div className="space-y-2">
          {(field.options || []).map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.fieldId} disabled={disabled} checked={value === o} onChange={() => onChange(o)} />
              {o}
            </label>
          ))}
        </div>
      );

    case 'checkbox':
      if (!field.options || field.options.length === 0) {
        return (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" disabled={disabled} checked={value === true} onChange={(e) => onChange(e.target.checked)} />
            {field.placeholder || field.label}
          </label>
        );
      }
      return (
        <div className="space-y-2">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={disabled}
                checked={value.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((v) => v !== o))}
              />
              {o}
            </label>
          ))}
        </div>
      );

    default: {
      const htmlType = { email: 'email', number: 'number', date: 'date', phone: 'tel' }[field.type] || 'text';
      return <input type={htmlType} {...common} value={value} onChange={(e) => onChange(e.target.value)} />;
    }
  }
}

export default function RegistrationForm({ event, tickets, theme, registrationState, onSubmit, disabled = false }) {
  const fields = event.formFields || [];
  const [ticketId, setTicketId] = useState('');
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const dark = isDarkColor(theme.backgroundColor);
  const primary = theme.primaryColor;
  const onPrimary = isDarkColor(primary) ? '#ffffff' : '#0f172a';
  const surfaceStyle = { backgroundColor: dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.04)' };
  const inputStyle = {
    backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#ffffff',
    borderColor: dark ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
    color: dark ? '#f8fafc' : '#0f172a',
  };

  const isClosed = !registrationState.open;
  const locked = disabled || isClosed;

  const getValue = (f) => (values[f.fieldId] === undefined ? initialValue(f) : values[f.fieldId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (disabled) return;

    // Fill in defaults so untouched fields (e.g. an empty checkbox) are validated too.
    const allValues = Object.fromEntries(fields.map((f) => [f.fieldId, getValue(f)]));
    const found = validateForm(fields, allValues, ticketId);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length > 0) return;

    const responses = {};
    fields.forEach((f) => {
      const v = allValues[f.fieldId];
      responses[f.fieldId] = typeof v === 'string' ? v.trim() : v;
    });

    setSubmitting(true);
    try {
      await onSubmit({ ticketCategoryId: ticketId, responses });
    } catch (err) {
      setSubmitError(err?.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {isClosed && !disabled && (
        <div className="flex items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">{registrationState.message}</p>
        </div>
      )}

      {/* TICKETS */}
      <div>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Ticket className="h-4 w-4" /> Select your ticket</p>
        {tickets.length === 0 && <p className="text-sm opacity-70">No tickets available yet.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {tickets.map((t) => {
            const remaining = getRemainingSeats(t);
            const soldOut = remaining === 0;
            const selected = ticketId === t._id;
            return (
              <button
                key={t._id}
                type="button"
                disabled={soldOut || locked}
                onClick={() => setTicketId(t._id)}
                className="relative rounded-2xl border-2 p-4 pr-12 text-left transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                style={{ ...surfaceStyle, borderColor: selected ? primary : 'transparent', boxShadow: selected ? `0 8px 24px -8px ${primary}88` : undefined }}
              >
                <span className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2" style={{ borderColor: selected ? primary : 'rgba(148,163,184,0.6)', backgroundColor: selected ? primary : 'transparent', color: onPrimary }}>
                  {selected && <Check className="h-3.5 w-3.5" />}
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold">{t.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${soldOut ? 'bg-red-100 text-red-700' : remaining <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {soldOut ? 'Sold out' : `${remaining} left`}
                  </span>
                </div>
                {t.description && <p className="mt-1 text-sm opacity-75">{t.description}</p>}
              </button>
            );
          })}
        </div>
        {errors.ticket && <p className="mt-2 text-sm text-red-500">{errors.ticket}</p>}
      </div>

      {/* DYNAMIC FIELDS */}
      {!isClosed && (
        <div className="space-y-5">
          {fields.map((f) => {
            const isSingleCheckbox = f.type === 'checkbox' && (!f.options || f.options.length === 0);
            return (
              <div key={f.fieldId}>
                {!isSingleCheckbox && (
                  <label htmlFor={f.fieldId} className="mb-1.5 block text-sm font-medium">
                    {f.label}{f.required && <span className="text-red-500"> *</span>}
                  </label>
                )}
                <FieldInput
                  field={f}
                  value={getValue(f)}
                  disabled={locked}
                  inputStyle={{ ...inputStyle, borderColor: errors[f.fieldId] ? '#ef4444' : inputStyle.borderColor }}
                  onChange={(v) => {
                    setValues((prev) => ({ ...prev, [f.fieldId]: v }));
                    if (errors[f.fieldId]) setErrors((prev) => ({ ...prev, [f.fieldId]: undefined }));
                  }}
                />
                {errors[f.fieldId] && <p className="mt-1 text-sm text-red-500">{errors[f.fieldId]}</p>}
              </div>
            );
          })}

          {submitError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

          <button
            type="submit"
            disabled={locked || submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-semibold shadow-lg transition hover:-translate-y-0.5 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            style={{ backgroundColor: primary, color: onPrimary }}
          >
            {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
            {disabled ? 'Submit registration (preview only)' : 'Complete registration'}
          </button>
        </div>
      )}
    </form>
  );
}
