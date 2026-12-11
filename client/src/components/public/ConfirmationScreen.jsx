import { CheckCircle2, Mail, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { isDarkColor } from '../workspace/workspaceUtils';

export default function ConfirmationScreen({ registrationId, email, emailQueued, eventTitle, theme, onReset }) {
  const dark = isDarkColor(theme.backgroundColor);
  const onPrimary = isDarkColor(theme.primaryColor) ? '#ffffff' : '#0f172a';

  return (
    <div className="animate-fade-up text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
      </div>
      <h3 className="mt-5 text-3xl font-bold tracking-tight">You're in!</h3>
      <p className="mx-auto mt-2 max-w-md opacity-75">
        Your registration for <strong>{eventTitle}</strong> is confirmed.
      </p>

      {/* Ticket-style card */}
      <div className="relative mx-auto mt-8 max-w-xs overflow-hidden rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
        <div className="absolute inset-x-0 top-0 h-2" style={{ backgroundColor: theme.primaryColor }} />
        <p className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500"><Ticket className="h-3.5 w-3.5" /> Entry pass</p>
        <div className="mx-auto mt-4 w-fit rounded-xl bg-white p-2 ring-1 ring-slate-200">
          <QRCodeSVG value={registrationId} size={140} />
        </div>
        <p className="mt-4 text-xs uppercase tracking-wide text-slate-500">Registration ID</p>
        <p className="font-mono text-xl font-bold tracking-wider">{registrationId}</p>
      </div>

      <p className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 text-sm opacity-75">
        <Mail className="h-4 w-4 shrink-0" />
        {emailQueued && email ? `A confirmation email is on its way to ${email}.` : 'Save your Registration ID or take a screenshot of this pass for check-in.'}
      </p>

      <button onClick={onReset} className="mt-6 rounded-xl px-6 py-3 text-sm font-semibold shadow-lg transition hover:-translate-y-0.5" style={{ backgroundColor: theme.primaryColor, color: onPrimary, opacity: dark ? 0.95 : 1 }}>
        Register another person
      </button>
    </div>
  );
}
