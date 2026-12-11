const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

const randomSuffix = () => Math.random().toString(36).slice(2, 6);

// e.g. "TechFest 2026" -> "techfest-2026-a1b2". Retries until the slug is unused.
const generateUniqueSlug = async (Event, title) => {
  const base = slugify(title) || 'event';
  let slug = `${base}-${randomSuffix()}`;
  while (await Event.exists({ slug })) slug = `${base}-${randomSuffix()}`;
  return slug;
};

const defaultFormFields = () => [
  { fieldId: 'fullName', label: 'Full Name', type: 'text', required: true, options: [], placeholder: 'Your full name' },
  { fieldId: 'email', label: 'Email', type: 'email', required: true, options: [], placeholder: 'you@example.com' },
  { fieldId: 'phone', label: 'Phone', type: 'phone', required: true, options: [], placeholder: '+91 98765 43210' },
];

const defaultLandingPageConfig = (title) => ({
  theme: { primaryColor: '#4f46e5', backgroundColor: '#ffffff', fontFamily: 'Inter', template: 'modern' },
  hero: { headline: title, subheadline: '', highlights: [] },
  sections: [
    { id: 'about-1', type: 'about', title: 'About', isVisible: true, order: 0, content: { text: '' } },
    { id: 'schedule-1', type: 'schedule', title: 'Schedule', isVisible: true, order: 1, content: { items: [] } },
    { id: 'speakers-1', type: 'speakers', title: 'Speakers', isVisible: true, order: 2, content: { items: [] } },
    { id: 'sponsors-1', type: 'sponsors', title: 'Sponsors', isVisible: false, order: 3, content: { items: [] } },
    { id: 'venue-1', type: 'venue', title: 'Venue', isVisible: true, order: 4, content: { address: '', mapUrl: '', notes: '' } },
    { id: 'faq-1', type: 'faq', title: 'FAQs', isVisible: true, order: 5, content: { items: [] } },
    { id: 'contact-1', type: 'contact', title: 'Contact', isVisible: true, order: 6, content: { email: '', phone: '', notes: '' } },
  ],
});

module.exports = { generateUniqueSlug, defaultFormFields, defaultLandingPageConfig };
