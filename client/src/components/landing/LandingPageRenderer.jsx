import { useEffect } from 'react';
import { Calendar, Check, Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';
import SafeImage from '../common/SafeImage';
import { assetUrl, formatDate, isDarkColor, normalizeConfig } from '../workspace/workspaceUtils';

// Loads the chosen Google Font once.
function useGoogleFont(font) {
  useEffect(() => {
    if (!font) return;
    const id = `gf-${font.replace(/\s+/g, '-')}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/\s+/g, '+')}:wght@400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  }, [font]);
}

const hasContent = (section) => {
  const c = section.content || {};
  switch (section.type) {
    case 'about': return Boolean(c.text?.trim());
    case 'venue': return Boolean(c.address || c.notes || c.mapUrl);
    case 'contact': return Boolean(c.email || c.phone || c.notes);
    default: return (c.items || []).some((item) => Object.values(item).some((v) => String(v).trim()));
  }
};

function SectionBody({ section, ui }) {
  const c = section.content || {};
  const card = 'rounded-2xl p-5 ring-1 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg';

  switch (section.type) {
    case 'about':
      return <p className="whitespace-pre-line text-lg leading-relaxed opacity-90">{c.text}</p>;

    case 'schedule':
      return (
        <ol className="relative space-y-4 border-l-2 pl-6" style={{ borderColor: `${ui.primary}55` }}>
          {(c.items || []).filter((i) => i.title || i.time).map((item, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4" style={{ backgroundColor: ui.primary, borderColor: ui.bg }} />
              <div className={card} style={ui.surface}>
                <span className="inline-block rounded-full px-3 py-0.5 text-xs font-bold" style={{ backgroundColor: ui.primary, color: ui.onPrimary }}>{item.time}</span>
                <p className="mt-2 text-lg font-semibold">{item.title}</p>
                {item.description && <p className="mt-1 text-sm opacity-75">{item.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      );

    case 'speakers':
      return (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(c.items || []).filter((i) => i.name).map((item, i) => (
            <div key={i} className={`${card} text-center`} style={ui.surface}>
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold shadow-lg" style={{ background: `linear-gradient(135deg, ${ui.primary}, ${ui.primary}99)`, color: ui.onPrimary }}>
                {item.name.charAt(0).toUpperCase()}
              </div>
              <p className="text-lg font-semibold">{item.name}</p>
              {item.role && <p className="text-sm font-medium" style={{ color: ui.primary }}>{item.role}</p>}
              {item.bio && <p className="mt-2 text-sm opacity-75">{item.bio}</p>}
            </div>
          ))}
        </div>
      );

    case 'sponsors':
      return (
        <div className="flex flex-wrap gap-3">
          {(c.items || []).filter((i) => i.name).map((item, i) => {
            const chip = <span className="inline-block rounded-xl px-6 py-3.5 text-base font-semibold ring-1 transition hover:shadow-lg" style={ui.surface}>{item.name}</span>;
            return item.url ? <a key={i} href={item.url} target="_blank" rel="noreferrer">{chip}</a> : <span key={i}>{chip}</span>;
          })}
        </div>
      );

    case 'venue':
      return (
        <div className="space-y-3 rounded-2xl p-6 ring-1" style={ui.surface}>
          {c.address && <p className="flex items-start gap-3 text-lg"><MapPin className="mt-1 h-5 w-5 shrink-0" style={{ color: ui.primary }} />{c.address}</p>}
          {c.notes && <p className="whitespace-pre-line text-sm opacity-80">{c.notes}</p>}
          {c.mapUrl && (
            <a href={c.mapUrl} target="_blank" rel="noreferrer" className="inline-block rounded-lg px-4 py-2 text-sm font-semibold" style={{ backgroundColor: ui.primary, color: ui.onPrimary }}>
              Open in maps
            </a>
          )}
        </div>
      );

    case 'faq':
      return (
        <div className="space-y-3">
          {(c.items || []).filter((i) => i.question).map((item, i) => (
            <details key={i} className="group rounded-2xl p-5 ring-1" style={ui.surface}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {item.question}
                <span className="text-xl leading-none transition group-open:rotate-45" style={{ color: ui.primary }}>+</span>
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm opacity-80">{item.answer}</p>
            </details>
          ))}
        </div>
      );

    case 'contact':
      return (
        <div className="space-y-3 rounded-2xl p-6 ring-1" style={ui.surface}>
          {c.email && <p className="flex items-center gap-3"><Mail className="h-5 w-5" style={{ color: ui.primary }} />{c.email}</p>}
          {c.phone && <p className="flex items-center gap-3"><Phone className="h-5 w-5" style={{ color: ui.primary }} />{c.phone}</p>}
          {c.notes && <p className="text-sm opacity-80">{c.notes}</p>}
        </div>
      );

    default:
      return null;
  }
}

export default function LandingPageRenderer({ event, registrationSlot, isPreview = false }) {
  const config = normalizeConfig(event.landingPageConfig);
  const { theme, hero, sections } = config;
  useGoogleFont(theme.fontFamily);

  const dark = isDarkColor(theme.backgroundColor);
  const ringColor = dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';
  const ui = {
    primary: theme.primaryColor,
    bg: theme.backgroundColor,
    onPrimary: isDarkColor(theme.primaryColor) ? '#ffffff' : '#0f172a',
    surface: { backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.035)', '--tw-ring-color': ringColor },
  };

  const visibleSections = sections.filter((s) => s.isVisible && (isPreview || hasContent(s)));
  const scrollToRegister = () => document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });
  const centered = theme.template === 'classic';

  const chip = 'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1';
  const logo = (
    <SafeImage src={assetUrl(event.logoUrl)} className="h-10 w-10 rounded-xl object-cover" fallback={null} />
  );

  const textBlock = (
    <div className={`space-y-6 ${centered ? 'mx-auto max-w-3xl text-center' : ''}`}>
      <span className="inline-block rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest" style={{ backgroundColor: `${ui.primary}22`, color: ui.primary }}>
        {event.category || 'Event'}
      </span>
      <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">{hero.headline || event.title}</h1>
      {hero.subheadline && <p className="text-lg opacity-75 md:text-xl">{hero.subheadline}</p>}

      <div className={`flex flex-wrap gap-2.5 ${centered ? 'justify-center' : ''}`}>
        {event.date && <span className={chip} style={ui.surface}><Calendar className="h-4 w-4" style={{ color: ui.primary }} />{formatDate(event.date)}</span>}
        {event.startTime && <span className={chip} style={ui.surface}><Clock className="h-4 w-4" style={{ color: ui.primary }} />{event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}</span>}
        {(event.venue || event.mode) && (
          <span className={chip} style={ui.surface}>
            {event.mode === 'online' ? <Globe className="h-4 w-4" style={{ color: ui.primary }} /> : <MapPin className="h-4 w-4" style={{ color: ui.primary }} />}
            {event.mode === 'online' ? 'Online event' : event.venue}
          </span>
        )}
      </div>

      {(hero.highlights || []).length > 0 && (
        <ul className={`flex flex-wrap gap-x-6 gap-y-2 ${centered ? 'justify-center' : ''}`}>
          {hero.highlights.map((h, i) => (
            <li key={i} className="inline-flex items-center gap-2 text-sm font-medium">
              <span className="flex h-5 w-5 items-center justify-center rounded-full" style={{ backgroundColor: ui.primary, color: ui.onPrimary }}><Check className="h-3 w-3" /></span>{h}
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={scrollToRegister} className="rounded-xl px-8 py-4 text-base font-semibold shadow-xl transition hover:-translate-y-0.5 hover:opacity-95" style={{ backgroundColor: ui.primary, color: ui.onPrimary, boxShadow: `0 12px 30px -8px ${ui.primary}99` }}>
        Register now
      </button>
    </div>
  );

  const bannerFallback = (
    <div className="h-72 w-full rounded-3xl md:h-96" style={{ background: `linear-gradient(135deg, ${ui.primary}, ${ui.primary}55)` }} />
  );
  const banner = (
    <SafeImage
      src={assetUrl(event.bannerUrl)}
      alt={event.title}
      className="h-72 w-full rounded-3xl object-cover shadow-2xl ring-1 md:h-96"
      fallback={bannerFallback}
    />
  );

  return (
    <div style={{ backgroundColor: theme.backgroundColor, color: dark ? '#f8fafc' : '#0f172a', fontFamily: `'${theme.fontFamily}', sans-serif` }}>
      {/* Sticky top bar */}
      <nav className="sticky top-0 z-20 border-b backdrop-blur-md" style={{ backgroundColor: `${theme.backgroundColor}d9`, borderColor: ringColor }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {logo}
            <span className="truncate text-base font-bold">{event.title}</span>
          </div>
          <button type="button" onClick={scrollToRegister} className="rounded-lg px-4 py-2 text-sm font-semibold transition hover:opacity-90" style={{ backgroundColor: ui.primary, color: ui.onPrimary }}>
            Register
          </button>
        </div>
      </nav>

      {/* Hero with soft color glow */}
      <header className="relative overflow-hidden px-6 py-16 md:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl" style={{ backgroundColor: ui.primary }} />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full opacity-15 blur-3xl" style={{ backgroundColor: ui.primary }} />
        <div className="relative">
          {theme.template === 'modern' ? (
            <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
              {textBlock}
              {banner}
            </div>
          ) : (
            <div className="mx-auto max-w-5xl space-y-12">
              {textBlock}
              {banner}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-20 px-6 pb-20">
        {visibleSections.map((section) => (
          <section key={section.id}>
            <h2 className="mb-6 text-3xl font-bold tracking-tight">
              {section.title}
              <span className="mt-3 block h-1.5 w-14 rounded-full" style={{ backgroundColor: ui.primary }} />
            </h2>
            {hasContent(section) ? <SectionBody section={section} ui={ui} /> : <p className="text-sm italic opacity-60">This section is empty — add content in the builder.</p>}
          </section>
        ))}

        <section id="register" className="scroll-mt-20">
          <div className="rounded-3xl p-6 shadow-xl ring-1 sm:p-10" style={{ ...ui.surface, boxShadow: `0 25px 60px -25px ${ui.primary}55` }}>
            <h2 className="mb-1 text-3xl font-bold tracking-tight">Reserve your spot</h2>
            <p className="mb-8 opacity-70">Pick a ticket and fill in your details.</p>
            {registrationSlot}
          </div>
        </section>
      </main>

      <footer className="border-t px-6 py-8 text-center text-sm opacity-70" style={{ borderColor: ringColor }}>
        {event.organizerName ? `Organized by ${event.organizerName}` : event.title}
      </footer>
    </div>
  );
}
