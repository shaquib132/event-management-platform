import { useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { updateEvent } from '../../services/eventService';
import {
  FIELD_TYPES, OPTION_FIELD_TYPES, btnPrimary, btnSecondary, cardClass, getApiError, inputClass, labelClass, makeId,
} from './workspaceUtils';

const parseOptions = (text) =>
  text.split(/[\n,]/).map((o) => o.trim()).filter(Boolean);

// Keeps the raw textarea text locally so typing commas / new lines never feels laggy,
// while pushing the parsed array up to the parent on every change.
function OptionsEditor({ options = [], onChange }) {
  const [text, setText] = useState(options.join('\n'));
  return (
    <div className="sm:col-span-2">
      <label className={labelClass}>Options (one per line, or comma separated)</label>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => { setText(e.target.value); onChange(parseOptions(e.target.value)); }}
        className={inputClass}
        placeholder={'Option A\nOption B'}
      />
    </div>
  );
}

export default function FormBuilderTab({ eventId, fields, onChange, notify }) {
  const [saving, setSaving] = useState(false);

  const updateField = (fieldId, patch) => onChange(fields.map((f) => (f.fieldId === fieldId ? { ...f, ...patch } : f)));

  const addField = () =>
    onChange([...fields, { fieldId: makeId('field'), label: 'New field', type: 'text', required: false, options: [], placeholder: '' }]);

  const removeField = (field) => {
    const emailCount = fields.filter((f) => f.type === 'email').length;
    if (field.type === 'email' && emailCount === 1) {
      return notify('Keep at least one Email field — confirmation emails are sent to it', 'error');
    }
    onChange(fields.filter((f) => f.fieldId !== field.fieldId));
  };

  const moveField = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };

  const handleSave = async () => {
    for (const f of fields) {
      if (!f.label.trim()) return notify('Every field needs a label', 'error');
      if ((f.type === 'select' || f.type === 'radio') && (!f.options || f.options.length === 0)) {
        return notify(`"${f.label}" needs at least one option`, 'error');
      }
    }
    setSaving(true);
    try {
      await updateEvent(eventId, { formFields: fields });
      notify('Registration form saved');
    } catch (err) {
      notify(getApiError(err, 'Could not save form'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Design the form participants fill in. Checkbox with no options renders as a single tick box (e.g. "I agree to the terms").
      </p>

      {fields.map((field, index) => (
        <div key={field.fieldId} className={cardClass}>
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Field {index + 1}</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => moveField(index, 1)} disabled={index === fields.length - 1} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => removeField(field)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Remove field">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Label</label>
              <input value={field.label} onChange={(e) => updateField(field.fieldId, { label: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Field type</label>
              <select value={field.type} onChange={(e) => updateField(field.fieldId, { type: e.target.value })} className={inputClass}>
                {FIELD_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Placeholder</label>
              <input value={field.placeholder || ''} onChange={(e) => updateField(field.fieldId, { placeholder: e.target.value })} className={inputClass} />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.fieldId, { required: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
              Required
            </label>
            {OPTION_FIELD_TYPES.includes(field.type) && (
              <OptionsEditor key={`${field.fieldId}-${field.type}`} options={field.options} onChange={(options) => updateField(field.fieldId, { options })} />
            )}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={addField} className={btnSecondary}>
          <Plus className="h-4 w-4" /> Add field
        </button>
        <button type="button" onClick={handleSave} disabled={saving} className={btnPrimary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save form
        </button>
      </div>
    </div>
  );
}
