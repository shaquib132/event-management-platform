import { useState } from 'react';
import { Copy, ExternalLink, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { saveTickets, updateEvent } from '../../services/eventService';
import {
  btnPrimary, btnSecondary, cardClass, copyText, getApiError, inputClass, labelClass, publicUrlFor, toDateTimeInput,
} from './workspaceUtils';

const toRows = (tickets) =>
  tickets.map((t) => ({
    _id: t._id,
    name: t.name,
    description: t.description || '',
    capacity: t.capacity,
    registeredCount: t.registeredCount || 0,
  }));

export default function TicketsPublishingTab({ event, tickets, onTicketsSaved, onEventUpdated, notify }) {
  const [rows, setRows] = useState(() => toRows(tickets));
  const [settings, setSettings] = useState({
    maxCapacity: event.maxCapacity ?? '',
    registrationStart: toDateTimeInput(event.registrationStart),
    registrationEnd: toDateTimeInput(event.registrationEnd),
  });
  const [savingTickets, setSavingTickets] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const publicUrl = publicUrlFor(event.slug);
  const totalCapacity = rows.reduce((sum, r) => sum + (Number(r.capacity) || 0), 0);

  /* ---------- Ticket categories ---------- */
  const updateRow = (index, patch) => setRows(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  const addRow = () => setRows([...rows, { name: '', description: '', capacity: 50, registeredCount: 0 }]);

  const removeRow = (index) => {
    if (rows[index].registeredCount > 0) return notify('Cannot remove a category that already has registrations', 'error');
    setRows(rows.filter((_, i) => i !== index));
  };

  const handleSaveTickets = async () => {
    const names = new Set();
    for (const r of rows) {
      const name = r.name.trim().toLowerCase();
      const capacity = Number(r.capacity);
      if (!name) return notify('Every ticket needs a name', 'error');
      if (names.has(name)) return notify(`Duplicate ticket name: ${r.name}`, 'error');
      names.add(name);
      if (!Number.isInteger(capacity) || capacity < 1) return notify(`Capacity for "${r.name}" must be a whole number ≥ 1`, 'error');
      if (capacity < r.registeredCount) return notify(`"${r.name}" already has ${r.registeredCount} registrations — capacity can't be lower`, 'error');
    }

    setSavingTickets(true);
    try {
      const saved = await saveTickets(event._id, rows.map((r) => ({ ...r, name: r.name.trim(), capacity: Number(r.capacity) })));
      setRows(toRows(saved));
      onTicketsSaved(saved);
      notify('Ticket categories saved');
    } catch (err) {
      notify(getApiError(err, 'Could not save tickets'), 'error');
    } finally {
      setSavingTickets(false);
    }
  };

  /* ---------- Capacity + registration window ---------- */
  const handleSaveSettings = async () => {
    const maxCapacity = Number(settings.maxCapacity);
    if (!settings.registrationStart || !settings.registrationEnd) return notify('Set both registration start and end', 'error');
    if (new Date(settings.registrationEnd) <= new Date(settings.registrationStart)) {
      return notify('Registration end must be after the start', 'error');
    }
    if (!Number.isInteger(maxCapacity) || maxCapacity < 1) return notify('Max capacity must be a whole number ≥ 1', 'error');

    const registered = tickets.reduce((sum, t) => sum + (t.registeredCount || 0), 0);
    if (maxCapacity < registered) return notify(`Max capacity can't be below current registrations (${registered})`, 'error');

    setSavingSettings(true);
    try {
      const updated = await updateEvent(event._id, {
        maxCapacity,
        registrationStart: new Date(settings.registrationStart).toISOString(),
        registrationEnd: new Date(settings.registrationEnd).toISOString(),
      });
      onEventUpdated({
        maxCapacity: updated.maxCapacity ?? maxCapacity,
        registrationStart: updated.registrationStart,
        registrationEnd: updated.registrationEnd,
      });
      notify('Capacity and dates saved');
    } catch (err) {
      notify(getApiError(err, 'Could not save settings'), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  /* ---------- Publishing ---------- */
  const changeStatus = async (status) => {
    if (status === 'published' && event.status === 'draft') {
      if (tickets.length === 0) return notify('Save at least one ticket category before publishing', 'error');
      if (!event.registrationStart || !event.registrationEnd) return notify('Save the registration start and end dates before publishing', 'error');
    }
    if (status === 'draft' && !window.confirm('Unpublish this event? The public page will stop working.')) return;

    setStatusLoading(true);
    try {
      await updateEvent(event._id, { status });
      onEventUpdated({ status });
      notify(`Event is now ${status}`);
    } catch (err) {
      notify(getApiError(err, 'Could not change status'), 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleCopy = async () => {
    await copyText(publicUrl);
    notify('Public link copied');
  };

  return (
    <div className="space-y-6">
      {/* TICKETS */}
      <section className={cardClass}>
        <h2 className="mb-1 text-base font-semibold text-slate-900">Ticket categories</h2>
        <p className="mb-4 text-sm text-slate-500">Total ticket capacity: <strong>{totalCapacity}</strong></p>

        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={row._id || index} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label className={labelClass}>Name</label>
                <input value={row.name} onChange={(e) => updateRow(index, { name: e.target.value })} className={inputClass} placeholder="General" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Capacity</label>
                <input type="number" min="1" value={row.capacity} onChange={(e) => updateRow(index, { capacity: e.target.value })} className={inputClass} />
              </div>
              <div className="sm:col-span-5">
                <label className={labelClass}>Description</label>
                <input value={row.description} onChange={(e) => updateRow(index, { description: e.target.value })} className={inputClass} placeholder="Access to all sessions" />
              </div>
              <div className="flex items-end justify-end sm:col-span-1">
                <button type="button" onClick={() => removeRow(index)} className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Remove ticket">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {row.registeredCount > 0 && (
                <p className="text-xs text-slate-500 sm:col-span-12">{row.registeredCount} already registered</p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={addRow} className={btnSecondary}><Plus className="h-4 w-4" /> Add ticket</button>
          <button type="button" onClick={handleSaveTickets} disabled={savingTickets} className={btnPrimary}>
            {savingTickets ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save tickets
          </button>
        </div>
      </section>

      {/* CAPACITY & DATES */}
      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Capacity & registration window</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Max event capacity</label>
            <input type="number" min="1" value={settings.maxCapacity} onChange={(e) => setSettings({ ...settings, maxCapacity: e.target.value })} className={inputClass} />
            {Number(settings.maxCapacity) > 0 && totalCapacity > Number(settings.maxCapacity) && (
              <p className="mt-1 text-xs text-amber-600">Ticket capacity ({totalCapacity}) is higher than the overall limit — the overall limit wins.</p>
            )}
          </div>
          <div>
            <label className={labelClass}>Registration opens</label>
            <input type="datetime-local" value={settings.registrationStart} onChange={(e) => setSettings({ ...settings, registrationStart: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Registration closes</label>
            <input type="datetime-local" value={settings.registrationEnd} onChange={(e) => setSettings({ ...settings, registrationEnd: e.target.value })} className={inputClass} />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={handleSaveSettings} disabled={savingSettings} className={btnPrimary}>
            {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save settings
          </button>
        </div>
      </section>

      {/* PUBLISHING */}
      <section className={cardClass}>
        <h2 className="mb-1 text-base font-semibold text-slate-900">Publishing</h2>
        <p className="mb-4 text-sm text-slate-500">
          Current status: <strong className="capitalize">{event.status}</strong>
        </p>

        <div className="flex flex-wrap gap-2">
          {event.status === 'draft' && (
            <button onClick={() => changeStatus('published')} disabled={statusLoading} className={btnPrimary}>Publish event</button>
          )}
          {event.status === 'published' && (
            <>
              <button onClick={() => changeStatus('closed')} disabled={statusLoading} className={btnPrimary}>Close registration</button>
              <button onClick={() => changeStatus('draft')} disabled={statusLoading} className={btnSecondary}>Unpublish</button>
            </>
          )}
          {event.status === 'closed' && (
            <>
              <button onClick={() => changeStatus('published')} disabled={statusLoading} className={btnPrimary}>Reopen registration</button>
              <button onClick={() => changeStatus('draft')} disabled={statusLoading} className={btnSecondary}>Unpublish</button>
            </>
          )}
          {event.status === 'cancelled' && <p className="text-sm text-slate-500">This event was cancelled.</p>}
        </div>

        <div className="mt-5">
          <label className={labelClass}>Public event link</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input readOnly value={publicUrl} className={`${inputClass} bg-slate-50`} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={handleCopy} className={btnSecondary}><Copy className="h-4 w-4" /> Copy</button>
            <a href={publicUrl} target="_blank" rel="noreferrer" className={btnSecondary}><ExternalLink className="h-4 w-4" /> Open</a>
          </div>
          {event.status === 'draft' && <p className="mt-1 text-xs text-slate-500">The link returns "not found" until the event is published.</p>}
        </div>
      </section>
    </div>
  );
}
