// Shared constants and small helpers used by the workspace tabs and the public page.

export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

// Uploaded files are served by Express from /uploads, so relative URLs need the server origin.
export const assetUrl = (url) => {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const FONT_OPTIONS = ['Inter', 'Poppins', 'Playfair Display', 'Merriweather', 'Space Grotesk', 'Roboto Mono'];

export const BACKGROUND_PRESETS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Soft Slate', value: '#f1f5f9' },
  { label: 'Warm Cream', value: '#fffbeb' },
  { label: 'Midnight', value: '#0f172a' },
  { label: 'Deep Indigo', value: '#1e1b4b' },
];

export const TEMPLATE_OPTIONS = [
  { value: 'modern', label: 'Modern Split', hint: 'Text on the left, banner on the right' },
  { value: 'classic', label: 'Centered Hero', hint: 'Centered text with the banner below' },
];

export const SECTION_TYPES = [
  { type: 'about', label: 'About' },
  { type: 'schedule', label: 'Schedule' },
  { type: 'speakers', label: 'Speakers' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue' },
  { type: 'faq', label: 'FAQs' },
  { type: 'contact', label: 'Contact' },
];

export const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'date'];
export const OPTION_FIELD_TYPES = ['select', 'radio', 'checkbox'];

// Keys that belong to the "Basic Details" tab (so saving it never overwrites unsaved builder edits).
export const DETAIL_KEYS = [
  'title', 'slug', 'description', 'category', 'date', 'startTime', 'endTime', 'mode', 'venue',
  'organizerName', 'contactEmail', 'contactPhone', 'bannerUrl', 'logoUrl',
];

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50';
export const labelClass =
  'mb-1.5 block text-sm font-medium text-slate-700';
export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:from-indigo-600 hover:to-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
export const cardClass =
  'rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6';

export const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const defaultSectionContent = (type) => {
  switch (type) {
    case 'about': return { text: '' };
    case 'schedule': return { items: [{ time: '', title: '', description: '' }] };
    case 'speakers': return { items: [{ name: '', role: '', bio: '' }] };
    case 'sponsors': return { items: [{ name: '', url: '' }] };
    case 'venue': return { address: '', mapUrl: '', notes: '' };
    case 'faq': return { items: [{ question: '', answer: '' }] };
    case 'contact': return { email: '', phone: '', notes: '' };
    default: return {};
  }
};

// Fills in any missing parts of landingPageConfig so the UI never crashes on partial data.
export const normalizeConfig = (config = {}) => ({
  theme: {
    primaryColor: '#4f46e5',
    backgroundColor: '#ffffff',
    fontFamily: 'Inter',
    template: 'modern',
    ...(config.theme || {}),
  },
  hero: { headline: '', subheadline: '', highlights: [], ...(config.hero || {}) },
  sections: [...(config.sections || [])].sort((a, b) => a.order - b.order),
});

// Used to pick readable text colors on top of a user-chosen background / primary color.
export const isDarkColor = (hex = '#ffffff') => {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
};

export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

// <input type="datetime-local"> wants local time without a timezone suffix.
export const toDateTimeInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
    : '';

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';

export const getApiError = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || err?.message || fallback;

export const publicUrlFor = (slug) => `${window.location.origin}/event/${slug}`;

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
  }
};

export const getRemainingSeats = (ticket) =>
  typeof ticket.remainingSeats === 'number'
    ? ticket.remainingSeats
    : Math.max(0, (ticket.capacity || 0) - (ticket.registeredCount || 0));

// Decides whether the public form should accept registrations (the server re-checks all of this).
export const getRegistrationState = (event, tickets) => {
  if (event.status === 'draft') return { open: true, message: '' }; // only reachable from the builder preview
  if (event.status === 'cancelled') return { open: false, message: 'This event has been cancelled' };
  if (event.status === 'closed') return { open: false, message: 'Registrations Closed' };

  const now = new Date();
  if (event.registrationStart && now < new Date(event.registrationStart)) {
    return { open: false, message: `Registration opens on ${formatDateTime(event.registrationStart)}` };
  }
  if (event.registrationEnd && now > new Date(event.registrationEnd)) {
    return { open: false, message: 'Registrations Closed — the registration window has ended' };
  }
  const totalRegistered = tickets.reduce((sum, t) => sum + (t.registeredCount || 0), 0);
  if (event.maxCapacity > 0 && totalRegistered >= event.maxCapacity) {
    return { open: false, message: 'Sold Out — Registrations Closed' };
  }
  if (tickets.length > 0 && tickets.every((t) => getRemainingSeats(t) === 0)) {
    return { open: false, message: 'Sold Out — Registrations Closed' };
  }
  return { open: true, message: '' };
};
