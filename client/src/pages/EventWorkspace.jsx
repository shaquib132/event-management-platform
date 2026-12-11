import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Copy, Eye, EyeOff, FileText, ListChecks, Loader2, Palette, Ticket, Users } from 'lucide-react';
import { getEvent, getTickets } from '../services/eventService';
import BasicDetailsTab from '../components/workspace/BasicDetailsTab';
import LandingPageBuilderTab from '../components/workspace/LandingPageBuilderTab';
import FormBuilderTab from '../components/workspace/FormBuilderTab';
import TicketsPublishingTab from '../components/workspace/TicketsPublishingTab';
import ParticipantsTab from '../components/workspace/ParticipantsTab';
import LandingPageRenderer from '../components/landing/LandingPageRenderer';
import RegistrationForm from '../components/public/RegistrationForm';
import { ToastContainer, useToast } from '../components/workspace/Toast';
import {
  DETAIL_KEYS, btnSecondary, copyText, getApiError, getRegistrationState, normalizeConfig, publicUrlFor,
} from '../components/workspace/workspaceUtils';

const STEPS = [
  { id: 'details', label: 'Basic Details', icon: FileText },
  { id: 'landing', label: 'Landing Page', icon: Palette },
  { id: 'form', label: 'Registration Form', icon: ListChecks },
  { id: 'tickets', label: 'Tickets & Publishing', icon: Ticket },
  { id: 'participants', label: 'Participants', icon: Users },
];

const STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function EventWorkspace() {
  const { eventId } = useParams();
  const [searchParams] = useSearchParams();
  const { notify, toasts, dismiss } = useToast();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(STEPS.some((s) => s.id === searchParams.get('tab')) ? searchParams.get('tab') : 'details');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [eventData, ticketData] = await Promise.all([getEvent(eventId), getTickets(eventId)]);
        setEvent({
          ...eventData,
          landingPageConfig: normalizeConfig(eventData.landingPageConfig),
          formFields: eventData.formFields || [],
        });
        setTickets(Array.isArray(ticketData) ? ticketData : []);
      } catch (err) {
        setError(getApiError(err, 'Could not load this event'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId]);

  const refreshTickets = useCallback(async () => {
    try {
      const data = await getTickets(eventId);
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      notify(getApiError(err, 'Could not refresh tickets'), 'error');
    }
  }, [eventId, notify]);

  // Merge helpers: each tab only updates the part of the event it owns.
  const mergeEvent = (patch) => setEvent((prev) => ({ ...prev, ...patch }));

  const handleDetailsSaved = (updated) => {
    const patch = {};
    DETAIL_KEYS.forEach((key) => { if (updated[key] !== undefined) patch[key] = updated[key]; });
    mergeEvent(patch);
  };

  const handleCopyLink = async () => {
    await copyText(publicUrlFor(event.slug));
    notify('Public link copied');
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-700">{error || 'Event not found'}</p>
        <Link to="/dashboard" className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline">Back to dashboard</Link>
      </div>
    );
  }

  const theme = event.landingPageConfig.theme;
  const hiddenUnless = (id) => (activeTab === id ? '' : 'hidden');

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/dashboard" className="mb-1 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate text-2xl font-bold text-slate-900">{event.title}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[event.status]}`}>{event.status}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleCopyLink} className={btnSecondary}><Copy className="h-4 w-4" /> Copy link</button>
          <button onClick={() => setShowPreview(!showPreview)} className={showPreview ? 'inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white' : btnSecondary}>
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            Live preview
          </button>
        </div>
      </div>

      {/* STEP NAVIGATION */}
      <nav className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <ol className="flex min-w-max gap-1">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const active = activeTab === step.id;
            return (
              <li key={step.id} className="flex-1">
                <button
                  onClick={() => setActiveTab(step.id)}
                  className={`flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${active ? 'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-600/25' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{index + 1}</span>
                  <Icon className="hidden h-4 w-4 sm:block" />
                  {step.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className={showPreview ? 'grid items-start gap-6 xl:grid-cols-2' : ''}>
        {/* TABS — builder tabs stay mounted (just hidden) so unsaved edits survive tab switches */}
        <div className="min-w-0">
          <div className={hiddenUnless('details')}>
            <BasicDetailsTab event={event} onSaved={handleDetailsSaved} notify={notify} />
          </div>
          <div className={hiddenUnless('landing')}>
            <LandingPageBuilderTab
              eventId={event._id}
              config={event.landingPageConfig}
              onChange={(landingPageConfig) => mergeEvent({ landingPageConfig })}
              notify={notify}
            />
          </div>
          <div className={hiddenUnless('form')}>
            <FormBuilderTab
              eventId={event._id}
              fields={event.formFields}
              onChange={(formFields) => mergeEvent({ formFields })}
              notify={notify}
            />
          </div>
          <div className={hiddenUnless('tickets')}>
            <TicketsPublishingTab
              event={event}
              tickets={tickets}
              onTicketsSaved={setTickets}
              onEventUpdated={mergeEvent}
              notify={notify}
            />
          </div>
          {activeTab === 'participants' && (
            <ParticipantsTab event={event} tickets={tickets} refreshTickets={refreshTickets} notify={notify} />
          )}
        </div>

        {/* LIVE PREVIEW */}
        {showPreview && (
          <aside className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm xl:sticky xl:top-4">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">Live preview</span>
              <span className="text-xs text-slate-500">Includes unsaved landing page &amp; form edits</span>
            </div>
            <div className="max-h-[75vh] overflow-y-auto xl:max-h-[calc(100vh-8rem)]">
              <LandingPageRenderer
                event={event}
                isPreview
                registrationSlot={
                  <RegistrationForm
                    event={event}
                    tickets={tickets}
                    theme={theme}
                    registrationState={getRegistrationState(event, tickets)}
                    disabled
                    onSubmit={async () => {}}
                  />
                }
              />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
