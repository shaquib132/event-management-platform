import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2, SearchX } from 'lucide-react';
import { getPublicEvent, registerForEvent } from '../services/eventService';
import LandingPageRenderer from '../components/landing/LandingPageRenderer';
import RegistrationForm from '../components/public/RegistrationForm';
import ConfirmationScreen from '../components/public/ConfirmationScreen';
import { getRegistrationState, normalizeConfig } from '../components/workspace/workspaceUtils';

const POLL_INTERVAL_MS = 15000;

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const load = useCallback(
    async (silent = false) => {
      try {
        const data = await getPublicEvent(slug);
        setEvent(data.event);
        setTickets(data.tickets);
        setNotFound(false);
      } catch (err) {
        // A failed background refresh should not replace a page that is already showing.
        if (!silent) setNotFound(true);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [slug]
  );

  // Initial load, then refresh seat counts every 15 seconds so "seats left" stays current.
  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (event?.title) document.title = event.title;
  }, [event?.title]);

  const handleRegister = async (payload) => {
    const result = await registerForEvent(slug, payload);
    const emailField = (event.formFields || []).find((f) => f.type === 'email');
    setConfirmation({
      registrationId: result.registrationId || result.registration?.registrationId,
      email: emailField ? payload.responses[emailField.fieldId] : '',
      emailQueued: Boolean(result.emailQueued),
    });
    load(true); // seats changed, refresh immediately
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <SearchX className="h-12 w-12 text-slate-400" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Event not found</h1>
        <p className="mt-1 text-slate-500">This event doesn't exist, isn't published yet, or was cancelled.</p>
        <Link to="/" className="mt-6 text-sm font-semibold text-indigo-600 hover:underline">Go home</Link>
      </div>
    );
  }

  const theme = normalizeConfig(event.landingPageConfig).theme;
  const registrationState = getRegistrationState(event, tickets);

  const registrationSlot = confirmation ? (
    <ConfirmationScreen
      registrationId={confirmation.registrationId}
      email={confirmation.email}
      emailQueued={confirmation.emailQueued}
      eventTitle={event.title}
      theme={theme}
      onReset={() => setConfirmation(null)}
    />
  ) : (
    <RegistrationForm event={event} tickets={tickets} theme={theme} registrationState={registrationState} onSubmit={handleRegister} />
  );

  return <LandingPageRenderer event={event} registrationSlot={registrationSlot} />;
}
