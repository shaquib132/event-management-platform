import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CalendarCheck, CalendarDays, Copy, Loader2, Plus, Settings2, Sparkles, Users, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import SafeImage from '../components/common/SafeImage';
import { ToastContainer, useToast } from '../components/workspace/Toast';
import {
  assetUrl, btnPrimary, btnSecondary, cardClass, copyText, formatDate, formatDateTime, getApiError, inputClass, labelClass, publicUrlFor,
} from '../components/workspace/workspaceUtils';

const STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-700 ring-slate-200',
  published: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closed: 'bg-amber-50 text-amber-800 ring-amber-200',
  cancelled: 'bg-red-50 text-red-700 ring-red-200',
};

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
};

function StatCard({ icon: Icon, label, value, loading, tone }) {
  return (
    <div className={`${cardClass} animate-fade-up transition hover:shadow-md`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          {loading ? <div className="mt-2 h-8 w-16 animate-pulse rounded bg-slate-100" /> : <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{value ?? 0}</p>}
        </div>
        <div className={`rounded-xl p-3 ${TONES[tone]}`}><Icon className="h-6 w-6" /></div>
      </div>
    </div>
  );
}

function EventCard({ event, onCopy }) {
  const primary = event.landingPageConfig?.theme?.primaryColor || '#4f46e5';
  const placeholder = <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${primary}, ${primary}66)` }} />;

  return (
    <div className="group animate-fade-up overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative h-36 overflow-hidden">
        <SafeImage src={assetUrl(event.bannerUrl)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" fallback={placeholder} />
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 backdrop-blur ${STATUS_STYLES[event.status]}`}>{event.status}</span>
      </div>
      <div className="p-4">
        <Link to={`/dashboard/events/${event._id}`} className="line-clamp-1 text-base font-semibold text-slate-900 hover:text-indigo-600">{event.title}</Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{formatDate(event.date) || 'No date set'}</span>
          <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />{event.registrationCount} registered</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Link to={`/dashboard/events/${event._id}?tab=landing`} className={`${btnSecondary} px-2 text-xs`}><Settings2 className="h-3.5 w-3.5" /> Builder</Link>
          <Link to={`/dashboard/events/${event._id}?tab=participants`} className={`${btnSecondary} px-2 text-xs`}><Users className="h-3.5 w-3.5" /> Manage</Link>
          <button onClick={() => onCopy(event.slug)} className={`${btnSecondary} px-2 text-xs`}><Copy className="h-3.5 w-3.5" /> Link</button>
        </div>
      </div>
    </div>
  );
}

function CreateEventModal({ onClose, onCreated, notify }) {
  const [form, setForm] = useState({ title: '', date: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return notify('Give your event a title', 'error');
    if (!form.date) return notify('Pick the event date', 'error');
    setSaving(true);
    try {
      const { data } = await api.post('/events', form);
      onCreated(data.event);
    } catch (err) {
      notify(getApiError(err, 'Could not create event'), 'error');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="animate-fade-up w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Create new event</h3>
            <p className="text-sm text-slate-500">You can customize everything after this step.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div>
          <label className={labelClass}>Event title</label>
          <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} placeholder="TechFest 2026" />
        </div>
        <div>
          <label className={labelClass}>Date</label>
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputClass} />
        </div>
        <button type="submit" disabled={saving} className={`${btnPrimary} w-full`}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Create draft
        </button>
      </form>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { org } = useAuth();
  const { notify, toasts, dismiss } = useToast();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, eventsRes] = await Promise.all([api.get('/events/dashboard-stats'), api.get('/events')]);
        setStats(statsRes.data);
        setEvents(eventsRes.data.events);
      } catch (err) {
        notify(getApiError(err, 'Could not load dashboard'), 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [notify]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const isUpcoming = (e) => !e.date || new Date(e.date) >= startOfToday;
  const visibleEvents = events.filter((e) => (tab === 'upcoming' ? isUpcoming(e) : !isUpcoming(e)));

  const handleCopy = async (slug) => {
    await copyText(publicUrlFor(slug));
    notify('Public link copied');
  };

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-6 text-white shadow-lg shadow-indigo-600/20 sm:p-8">
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-violet-300/20 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/20"><Sparkles className="h-3.5 w-3.5" /> Organizer dashboard</p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {org?.name}</h1>
            <p className="mt-1 text-indigo-100">Here's what's happening with your events.</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50 active:scale-[0.98]">
            <Plus className="h-4 w-4" /> Create New Event
          </button>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarDays} label="Total events" value={stats?.totalEvents} loading={loading} tone="indigo" />
        <StatCard icon={CalendarCheck} label="Active events" value={stats?.activeEvents} loading={loading} tone="emerald" />
        <StatCard icon={Users} label="Total registrations" value={stats?.totalRegistrations} loading={loading} tone="amber" />
      </div>

      {/* Events */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Your events</h2>
          <div className="inline-flex rounded-xl bg-slate-200/60 p-1">
            {[['upcoming', `Upcoming · ${stats?.upcomingEvents ?? 0}`], ['past', `Past · ${stats?.pastEvents ?? 0}`]].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200/60" />)}
          </div>
        )}

        {!loading && visibleEvents.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><CalendarDays className="h-7 w-7" /></div>
            <p className="mt-4 text-base font-semibold text-slate-900">No {tab} events</p>
            <p className="mt-1 text-sm text-slate-500">{tab === 'upcoming' ? 'Create your first event and share its page in minutes.' : 'Events that have ended will show up here.'}</p>
            {tab === 'upcoming' && <button onClick={() => setShowCreate(true)} className={`${btnPrimary} mt-5`}><Plus className="h-4 w-4" /> Create event</button>}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {!loading && visibleEvents.map((e) => <EventCard key={e._id} event={e} onCopy={handleCopy} />)}
        </div>
      </section>

      {/* Recent registrations */}
      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Recent registrations</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Participant</th>
                <th className="py-2.5 pr-4 font-medium">Event</th>
                <th className="py-2.5 pr-4 font-medium">Ticket</th>
                <th className="py-2.5 font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {loading && [...Array(3)].map((_, i) => <tr key={i}><td colSpan={4} className="py-3"><div className="h-6 animate-pulse rounded bg-slate-100" /></td></tr>)}
              {!loading && (stats?.recentRegistrations || []).length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-slate-500">No registrations yet — share a published event link to get started.</td></tr>
              )}
              {(stats?.recentRegistrations || []).map((r) => (
                <tr key={r._id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-600">{r.participantName?.charAt(0).toUpperCase()}</span>
                      <div><p className="font-medium text-slate-900">{r.participantName}</p><p className="text-xs text-slate-500">{r.participantEmail}</p></div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{r.eventTitle}</td>
                  <td className="py-3 pr-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{r.ticketName}</span></td>
                  <td className="py-3 text-slate-600">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {showCreate && <CreateEventModal onClose={() => setShowCreate(false)} onCreated={(event) => navigate(`/dashboard/events/${event._id}`)} notify={notify} />}
    </div>
  );
}
