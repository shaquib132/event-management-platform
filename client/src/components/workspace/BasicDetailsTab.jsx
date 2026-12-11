import { useMemo, useState } from 'react';
import { ImagePlus, Loader2, Save } from 'lucide-react';
import { updateEventDetails } from '../../services/eventService';
import SafeImage from '../common/SafeImage';
import { assetUrl, btnPrimary, cardClass, getApiError, inputClass, labelClass, toDateInput } from './workspaceUtils';

const CATEGORIES = ['Conference', 'Workshop', 'Hackathon', 'Meetup', 'Webinar', 'Festival', 'Other'];

const buildForm = (e) => ({
  title: e.title || '',
  description: e.description || '',
  category: e.category || '',
  date: toDateInput(e.date),
  startTime: e.startTime || '',
  endTime: e.endTime || '',
  mode: e.mode || 'offline',
  venue: e.venue || '',
  organizerName: e.organizerName || '',
  contactEmail: e.contactEmail || '',
  contactPhone: e.contactPhone || '',
});

function ImagePicker({ label, hint, currentUrl, file, onPick, wide }) {
  // Show the newly picked file if there is one, otherwise the saved image.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : assetUrl(currentUrl)), [file, currentUrl]);

  return (
    <div>
      <span className={labelClass}>{label}</span>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-3 text-center transition hover:border-indigo-400">
        <SafeImage
          src={preview}
          alt={label}
          className={`${wide ? 'h-36 w-full' : 'h-24 w-24'} rounded-lg object-cover`}
          fallback={
            <div className="flex flex-col items-center py-6 text-slate-400">
              <ImagePlus className="h-8 w-8" />
              <span className="mt-1 text-xs">Click to upload</span>
            </div>
          }
        />
        <input type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files[0] || null)} />
      </label>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export default function BasicDetailsTab({ event, onSaved, notify }) {
  const [form, setForm] = useState(() => buildForm(event));
  const [banner, setBanner] = useState(null);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return notify('Event title is required', 'error');
    if (!form.date) return notify('Please choose the event date', 'error');
    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      return notify('End time must be after start time', 'error');
    }

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    if (banner) formData.append('banner', banner);
    if (logo) formData.append('logo', logo);

    setSaving(true);
    try {
      const updated = await updateEventDetails(event._id, formData);
      onSaved(updated);
      setBanner(null);
      setLogo(null);
      notify('Event details saved');
    } catch (err) {
      notify(getApiError(err, 'Could not save details'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Event information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Event title *</label>
            <input name="title" value={form.title} onChange={handleChange} className={inputClass} placeholder="TechFest 2026" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Description</label>
            <textarea name="description" rows={4} value={form.description} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Mode</label>
            <select name="mode" value={form.mode} onChange={handleChange} className={inputClass}>
              <option value="offline">Offline (in person)</option>
              <option value="online">Online</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Date *</label>
            <input type="date" name="date" value={form.date} onChange={handleChange} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start time</label>
              <input type="time" name="startTime" value={form.startTime} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>End time</label>
              <input type="time" name="endTime" value={form.endTime} onChange={handleChange} className={inputClass} />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>{form.mode === 'online' ? 'Meeting link / platform' : 'Venue'}</label>
            <input
              name="venue"
              value={form.venue}
              onChange={handleChange}
              className={inputClass}
              placeholder={form.mode === 'online' ? 'https://meet.example.com/techfest' : 'Convention Center, Bengaluru'}
            />
          </div>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Organizer</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Organizer name</label>
            <input name="organizerName" value={form.organizerName} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Contact email</label>
            <input type="email" name="contactEmail" value={form.contactEmail} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Contact phone</label>
            <input name="contactPhone" value={form.contactPhone} onChange={handleChange} className={inputClass} />
          </div>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-base font-semibold text-slate-900">Media</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <ImagePicker label="Banner image" hint="Wide image, shown in the landing page hero" currentUrl={event.bannerUrl} file={banner} onPick={setBanner} wide />
          </div>
          <ImagePicker label="Event logo" hint="Square logo works best" currentUrl={event.logoUrl} file={logo} onPick={setLogo} />
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save details
        </button>
      </div>
    </form>
  );
}
