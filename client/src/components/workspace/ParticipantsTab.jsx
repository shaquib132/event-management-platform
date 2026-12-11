import { useEffect, useState } from 'react';
import { Download, Loader2, Search, Users, X } from 'lucide-react';
import { exportParticipantsCsv, getParticipants } from '../../services/eventService';
import { btnSecondary, cardClass, formatDateTime, getApiError, getRemainingSeats, inputClass } from './workspaceUtils';

const formatValue = (v) => (Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v || '—');

function ParticipantModal({ participant, ticketName, formFields, onClose }) {
  const responses = participant.responses || {};
  const knownIds = formFields.map((f) => f.fieldId);
  // Answers for fields that were later deleted from the form are still shown, under their raw id.
  const extraKeys = Object.keys(responses).filter((k) => !knownIds.includes(k));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{participant.participantName}</h3>
            <p className="font-mono text-xs text-slate-500">{participant.registrationId}</p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        <dl className="space-y-3 text-sm">
          {[
            ['Email', participant.participantEmail],
            ['Phone', participant.participantPhone],
            ['Ticket', ticketName],
            ['Registered on', formatDateTime(participant.createdAt)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
            </div>
          ))}
        </dl>

        <h4 className="mb-2 mt-5 text-sm font-semibold text-slate-900">Form responses</h4>
        <dl className="space-y-3 text-sm">
          {formFields.map((f) => (
            <div key={f.fieldId}>
              <dt className="text-slate-500">{f.label}</dt>
              <dd className="whitespace-pre-line font-medium text-slate-900">{formatValue(responses[f.fieldId])}</dd>
            </div>
          ))}
          {extraKeys.map((k) => (
            <div key={k}>
              <dt className="text-slate-500">{k}</dt>
              <dd className="font-medium text-slate-900">{formatValue(responses[k])}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export default function ParticipantsTab({ event, tickets, refreshTickets, notify }) {
  const [filters, setFilters] = useState({ search: '', ticketCategoryId: '', date: '' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState(null);

  // Seat counts may have changed since the workspace loaded, so refresh them when this tab opens.
  useEffect(() => {
    refreshTickets();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Wait 400ms after the user stops typing before calling the API.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 400);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = {};
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (filters.ticketCategoryId) params.ticketCategoryId = filters.ticketCategoryId;
        if (filters.date) params.date = filters.date;
        const list = await getParticipants(event._id, params);
        if (!cancelled) setParticipants(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!cancelled) notify(getApiError(err, 'Could not load participants'), 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [event._id, debouncedSearch, filters.ticketCategoryId, filters.date]); // eslint-disable-line react-hooks/exhaustive-deps

  const ticketNameOf = (p) => {
    if (p.ticketCategoryId && typeof p.ticketCategoryId === 'object') return p.ticketCategoryId.name;
    return tickets.find((t) => t._id === p.ticketCategoryId)?.name || '—';
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportParticipantsCsv(event._id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${event.slug || 'event'}-participants.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify(getApiError(err, 'Export failed'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const totalRegistered = tickets.reduce((sum, t) => sum + (t.registeredCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* SEAT BREAKDOWN */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tickets.length === 0 && (
          <p className={`${cardClass} text-sm text-slate-500 sm:col-span-2 xl:col-span-3`}>No ticket categories yet — add some in the Tickets & Publishing tab.</p>
        )}
        {tickets.map((t) => {
          const percent = t.capacity ? Math.min(100, Math.round(((t.registeredCount || 0) / t.capacity) * 100)) : 0;
          return (
            <div key={t._id} className={cardClass}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{t.name}</h3>
                <span className="text-xs text-slate-500">{getRemainingSeats(t)} left</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {t.registeredCount || 0}<span className="text-sm font-medium text-slate-400"> / {t.capacity}</span>
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${percent >= 90 ? 'bg-red-500' : 'bg-indigo-600'}`} style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* FILTERS */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Participants <span className="text-sm font-normal text-slate-500">({totalRegistered} total)</span></h2>
          <button onClick={handleExport} disabled={exporting} className={btnSecondary}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export CSV
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className={`${inputClass} pl-9`} placeholder="Search name, email or phone" />
          </div>
          <select value={filters.ticketCategoryId} onChange={(e) => setFilters({ ...filters, ticketCategoryId: e.target.value })} className={inputClass}>
            <option value="">All ticket categories</option>
            {tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
          </select>
          <div className="flex gap-2">
            <input type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} className={inputClass} />
            {(filters.search || filters.ticketCategoryId || filters.date) && (
              <button onClick={() => setFilters({ search: '', ticketCategoryId: '', date: '' })} className={btnSecondary}>Clear</button>
            )}
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4 font-medium">Reg. ID</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Ticket</th>
                <th className="py-2 font-medium">Registered</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [...Array(4)].map((_, i) => (
                  <tr key={i}><td colSpan={5} className="py-3"><div className="h-5 animate-pulse rounded bg-slate-100" /></td></tr>
                ))}
              {!loading && participants.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    No participants found
                  </td>
                </tr>
              )}
              {!loading &&
                participants.map((p) => (
                  <tr key={p._id} onClick={() => setSelected(p)} className="cursor-pointer border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{p.registrationId}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900">{p.participantName}</td>
                    <td className="py-3 pr-4 text-slate-600">{p.participantEmail}</td>
                    <td className="py-3 pr-4 text-slate-600">{ticketNameOf(p)}</td>
                    <td className="py-3 text-slate-600">{formatDateTime(p.createdAt)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <ParticipantModal participant={selected} ticketName={ticketNameOf(selected)} formFields={event.formFields || []} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
