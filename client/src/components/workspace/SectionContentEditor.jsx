import { Plus, Trash2 } from 'lucide-react';
import { btnSecondary, inputClass, labelClass } from './workspaceUtils';

// Generic editor for "list of items" sections (schedule, speakers, sponsors, FAQs).
// `fields` describes the inputs for each item, e.g. [{ key: 'name', label: 'Name' }].
function ItemList({ items = [], fields, onChange, addLabel }) {
  const emptyItem = Object.fromEntries(fields.map((f) => [f.key, '']));

  const updateItem = (index, key, value) =>
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  const removeItem = (index) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.wide ? 'sm:col-span-2' : ''}>
                <label className={labelClass}>{f.label}</label>
                {f.textarea ? (
                  <textarea rows={2} value={item[f.key] || ''} onChange={(e) => updateItem(index, f.key, e.target.value)} className={inputClass} placeholder={f.placeholder} />
                ) : (
                  <input value={item[f.key] || ''} onChange={(e) => updateItem(index, f.key, e.target.value)} className={inputClass} placeholder={f.placeholder} />
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => removeItem(index)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700">
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, { ...emptyItem }])} className={btnSecondary}>
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  );
}

export default function SectionContentEditor({ type, content, onChange }) {
  const c = content || {};
  const set = (patch) => onChange({ ...c, ...patch });

  switch (type) {
    case 'about':
      return (
        <div>
          <label className={labelClass}>About text</label>
          <textarea rows={5} value={c.text || ''} onChange={(e) => set({ text: e.target.value })} className={inputClass} placeholder="Tell attendees what this event is about..." />
        </div>
      );

    case 'schedule':
      return (
        <ItemList
          items={c.items}
          onChange={(items) => set({ items })}
          addLabel="Add schedule slot"
          fields={[
            { key: 'time', label: 'Time', placeholder: '10:00 AM' },
            { key: 'title', label: 'Session title', placeholder: 'Opening keynote' },
            { key: 'description', label: 'Description', textarea: true, wide: true },
          ]}
        />
      );

    case 'speakers':
      return (
        <ItemList
          items={c.items}
          onChange={(items) => set({ items })}
          addLabel="Add speaker"
          fields={[
            { key: 'name', label: 'Name', placeholder: 'Jane Doe' },
            { key: 'role', label: 'Role', placeholder: 'CTO, Acme' },
            { key: 'bio', label: 'Short bio', textarea: true, wide: true },
          ]}
        />
      );

    case 'sponsors':
      return (
        <ItemList
          items={c.items}
          onChange={(items) => set({ items })}
          addLabel="Add sponsor"
          fields={[
            { key: 'name', label: 'Sponsor name' },
            { key: 'url', label: 'Website (optional)', placeholder: 'https://' },
          ]}
        />
      );

    case 'faq':
      return (
        <ItemList
          items={c.items}
          onChange={(items) => set({ items })}
          addLabel="Add question"
          fields={[
            { key: 'question', label: 'Question', wide: true },
            { key: 'answer', label: 'Answer', textarea: true, wide: true },
          ]}
        />
      );

    case 'venue':
      return (
        <div className="grid gap-3">
          <div>
            <label className={labelClass}>Address</label>
            <input value={c.address || ''} onChange={(e) => set({ address: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Map link (optional)</label>
            <input value={c.mapUrl || ''} onChange={(e) => set({ mapUrl: e.target.value })} className={inputClass} placeholder="https://maps.google.com/..." />
          </div>
          <div>
            <label className={labelClass}>Directions / notes</label>
            <textarea rows={3} value={c.notes || ''} onChange={(e) => set({ notes: e.target.value })} className={inputClass} />
          </div>
        </div>
      );

    case 'contact':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Email</label>
            <input value={c.email || ''} onChange={(e) => set({ email: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input value={c.phone || ''} onChange={(e) => set({ phone: e.target.value })} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Extra note</label>
            <textarea rows={2} value={c.notes || ''} onChange={(e) => set({ notes: e.target.value })} className={inputClass} />
          </div>
        </div>
      );

    default:
      return null;
  }
}
