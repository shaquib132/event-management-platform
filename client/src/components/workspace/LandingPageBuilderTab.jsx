import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Eye, EyeOff, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { updateEvent } from '../../services/eventService';
import SectionContentEditor from './SectionContentEditor';
import {
  BACKGROUND_PRESETS, FONT_OPTIONS, SECTION_TYPES, TEMPLATE_OPTIONS, btnPrimary, btnSecondary, cardClass,
  defaultSectionContent, getApiError, inputClass, labelClass, makeId,
} from './workspaceUtils';

// `config` is the (normalized) landingPageConfig held by EventWorkspace.
// Every edit calls onChange(newConfig), which is also what drives the Live Preview.
export default function LandingPageBuilderTab({ eventId, config, onChange, notify }) {
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [newType, setNewType] = useState('about');
  const [newHighlight, setNewHighlight] = useState('');

  const { theme, hero, sections } = config;

  const setTheme = (patch) => onChange({ ...config, theme: { ...theme, ...patch } });
  const setHero = (patch) => onChange({ ...config, hero: { ...hero, ...patch } });

  // Re-number `order` every time the list changes so it always matches the array position.
  const setSections = (list) => onChange({ ...config, sections: list.map((s, i) => ({ ...s, order: i })) });

  const updateSection = (id, patch) => setSections(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setSections(copy);
  };

  const addSection = () => {
    const meta = SECTION_TYPES.find((t) => t.type === newType);
    const section = {
      id: makeId(newType),
      type: newType,
      title: meta.label,
      isVisible: true,
      order: sections.length,
      content: defaultSectionContent(newType),
    };
    setSections([...sections, section]);
    setOpenId(section.id);
  };

  const removeSection = (id) => {
    if (!window.confirm('Remove this section?')) return;
    setSections(sections.filter((s) => s.id !== id));
  };

  const addHighlight = () => {
    const value = newHighlight.trim();
    if (!value) return;
    setHero({ highlights: [...(hero.highlights || []), value] });
    setNewHighlight('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateEvent(eventId, { landingPageConfig: config });
      notify('Landing page saved');
    } catch (err) {
      notify(getApiError(err, 'Could not save landing page'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* THEME */}
      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Theme</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Primary color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={theme.primaryColor} onChange={(e) => setTheme({ primaryColor: e.target.value })} className="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white p-1" />
              <input value={theme.primaryColor} onChange={(e) => setTheme({ primaryColor: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Font family</label>
            <select value={theme.fontFamily} onChange={(e) => setTheme({ fontFamily: e.target.value })} className={inputClass}>
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Background</label>
            <div className="flex flex-wrap items-center gap-2">
              {BACKGROUND_PRESETS.map((bg) => (
                <button
                  key={bg.value}
                  type="button"
                  title={bg.label}
                  onClick={() => setTheme({ backgroundColor: bg.value })}
                  className={`h-9 w-9 rounded-full border-2 ${theme.backgroundColor === bg.value ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-slate-300'}`}
                  style={{ backgroundColor: bg.value }}
                />
              ))}
              <input type="color" value={theme.backgroundColor} onChange={(e) => setTheme({ backgroundColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-1" title="Custom color" />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Template layout</label>
            <div className="grid gap-3 sm:grid-cols-2">
              {TEMPLATE_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTheme({ template: t.value })}
                  className={`rounded-lg border-2 p-3 text-left transition ${theme.template === t.value ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <p className="text-sm font-semibold text-slate-900">{t.label}</p>
                  <p className="text-xs text-slate-500">{t.hint}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HERO */}
      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Hero</h2>
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Headline</label>
            <input value={hero.headline} onChange={(e) => setHero({ headline: e.target.value })} className={inputClass} placeholder="Build. Learn. Connect." />
          </div>
          <div>
            <label className={labelClass}>Subheadline</label>
            <textarea rows={2} value={hero.subheadline} onChange={(e) => setHero({ subheadline: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Highlights (bullet points)</label>
            <ul className="mb-2 space-y-2">
              {(hero.highlights || []).map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input
                    value={h}
                    onChange={(e) => setHero({ highlights: hero.highlights.map((x, idx) => (idx === i ? e.target.value : x)) })}
                    className={inputClass}
                  />
                  <button type="button" onClick={() => setHero({ highlights: hero.highlights.filter((_, idx) => idx !== i) })} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove highlight">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                value={newHighlight}
                onChange={(e) => setNewHighlight(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHighlight(); } }}
                className={inputClass}
                placeholder="e.g. 20+ expert speakers"
              />
              <button type="button" onClick={addHighlight} className={btnSecondary}>
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION MANAGER */}
      <section className={cardClass}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Page sections</h2>
          <div className="flex items-center gap-2">
            <select value={newType} onChange={(e) => setNewType(e.target.value)} className={`${inputClass} w-auto`}>
              {SECTION_TYPES.map((t) => (
                <option key={t.type} value={t.type}>{t.label}</option>
              ))}
            </select>
            <button type="button" onClick={addSection} className={btnSecondary}>
              <Plus className="h-4 w-4" /> Add section
            </button>
          </div>
        </div>

        {sections.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No sections yet. Add one above to build your page.
          </p>
        )}

        <ul className="space-y-3">
          {sections.map((section, index) => {
            const isOpen = openId === section.id;
            return (
              <li key={section.id} className="rounded-lg border border-slate-200">
                <div className="flex flex-wrap items-center gap-2 p-3">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">{section.type}</span>
                  <input
                    value={section.title}
                    onChange={(e) => updateSection(section.id, { title: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-transparent px-2 py-1 text-sm font-medium text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => moveSection(index, 1)} disabled={index === sections.length - 1} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => updateSection(section.id, { isVisible: !section.isVisible })} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Toggle visibility" title={section.isVisible ? 'Visible' : 'Hidden'}>
                      {section.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                    </button>
                    <button type="button" onClick={() => removeSection(section.id)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Remove section">
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setOpenId(isOpen ? null : section.id)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Edit content">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {isOpen && (
                  <div className="border-t border-slate-200 p-4">
                    <SectionContentEditor type={section.type} content={section.content} onChange={(content) => updateSection(section.id, { content })} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex justify-end">
        <button type="button" onClick={handleSave} disabled={saving} className={btnPrimary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save landing page
        </button>
      </div>
    </div>
  );
}
