const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { getOwnedEvent } = require('../utils/ownership');
const { generateUniqueSlug, defaultFormFields, defaultLandingPageConfig } = require('../utils/eventDefaults');

// Fields an organization is allowed to change through PUT /api/events/:eventId
const UPDATABLE_FIELDS = [
  'title', 'description', 'category', 'date', 'startTime', 'endTime', 'mode', 'venue',
  'organizerName', 'contactEmail', 'contactPhone', 'maxCapacity', 'registrationStart',
  'registrationEnd', 'landingPageConfig', 'formFields', 'status',
];
const DATE_FIELDS = ['date', 'registrationStart', 'registrationEnd'];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/events  -> creates a DRAFT event with default sections + form fields
const createEvent = async (req, res, next) => {
  try {
    const { title, date } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: 'Event title is required' });

    const slug = await generateUniqueSlug(Event, title);

    const event = await Event.create({
      organizationId: req.org._id,
      title: title.trim(),
      slug,
      date: date || undefined,
      organizerName: req.org.name,
      contactEmail: req.org.email,
      contactPhone: req.org.phone,
      landingPageConfig: defaultLandingPageConfig(title.trim()),
      formFields: defaultFormFields(),
    });

    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
};

// GET /api/events  -> only this organization's events
const listEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ organizationId: req.org._id }).sort({ date: -1, createdAt: -1 });

    // Attach a registration count per event for the dashboard list.
    const counts = await Registration.aggregate([
      { $match: { eventId: { $in: events.map((e) => e._id) } } },
      { $group: { _id: '$eventId', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));

    const result = events.map((e) => ({ ...e.toObject(), registrationCount: countMap[e._id.toString()] || 0 }));
    res.json({ events: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:eventId
const getEvent = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);
    res.json({ event });
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:eventId  (JSON, or multipart when uploading banner / logo)
const updateEvent = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);

    for (const field of UPDATABLE_FIELDS) {
      const value = req.body[field];
      if (value === undefined) continue;
      if (value === '' && DATE_FIELDS.includes(field)) continue; // empty date input = leave unchanged
      event[field] = value;
    }

    if (req.files?.banner?.[0]) event.bannerUrl = req.files.banner[0].url;
    if (req.files?.logo?.[0]) event.logoUrl = req.files.logo[0].url;

    if (req.body.formFields !== undefined) {
      const fields = req.body.formFields;
      const ids = fields.map((f) => f.fieldId);
      if (new Set(ids).size !== ids.length) return res.status(400).json({ message: 'Form field ids must be unique' });
      if (!fields.some((f) => f.type === 'email')) {
        return res.status(400).json({ message: 'The form needs at least one Email field' });
      }
    }

    if (event.registrationStart && event.registrationEnd && event.registrationEnd <= event.registrationStart) {
      return res.status(400).json({ message: 'Registration end must be after the start' });
    }

    // Publishing rules, enforced on the server (the UI check is only a convenience).
    if (req.body.status === 'published') {
      const ticketCount = await TicketCategory.countDocuments({ eventId: event._id });
      if (ticketCount === 0) return res.status(400).json({ message: 'Add at least one ticket category before publishing' });
      if (!event.registrationStart || !event.registrationEnd) {
        return res.status(400).json({ message: 'Set the registration start and end dates before publishing' });
      }
    }

    await event.save(); // save() runs schema validators (enums, required, etc.)
    res.json({ event });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/dashboard-stats
const getDashboardStats = async (req, res, next) => {
  try {
    const events = await Event.find({ organizationId: req.org._id }).select('_id title status date');
    const eventIds = events.map((e) => e._id);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const totalRegistrations = await Registration.countDocuments({ eventId: { $in: eventIds } });

    const recent = await Registration.find({ eventId: { $in: eventIds } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('eventId', 'title')
      .populate('ticketCategoryId', 'name');

    res.json({
      totalEvents: events.length,
      activeEvents: events.filter((e) => e.status === 'published').length,
      totalRegistrations,
      upcomingEvents: events.filter((e) => e.date && e.date >= startOfToday).length,
      pastEvents: events.filter((e) => e.date && e.date < startOfToday).length,
      recentRegistrations: recent.map((r) => ({
        _id: r._id,
        registrationId: r.registrationId,
        participantName: r.participantName,
        participantEmail: r.participantEmail,
        eventTitle: r.eventId?.title,
        ticketName: r.ticketCategoryId?.name,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:eventId/participants?search=&ticketCategoryId=&date=YYYY-MM-DD
const getParticipants = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);
    const { search, ticketCategoryId, date } = req.query;

    const filter = { eventId: event._id };

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ participantName: regex }, { participantEmail: regex }, { participantPhone: regex }];
    }
    if (ticketCategoryId) filter.ticketCategoryId = ticketCategoryId;
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      if (Number.isNaN(start.getTime())) return res.status(400).json({ message: 'Invalid date filter' });
      filter.createdAt = { $gte: start, $lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
    }

    const participants = await Registration.find(filter).sort({ createdAt: -1 }).populate('ticketCategoryId', 'name');
    res.json({ participants, total: participants.length });
  } catch (error) {
    next(error);
  }
};

// Wraps a value in quotes and doubles inner quotes so commas / new lines never break the CSV.
const csvCell = (value) => {
  if (value === undefined || value === null) return '""';
  const text = Array.isArray(value) ? value.join('; ') : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

// GET /api/events/:eventId/export-csv  -> streams rows one by one
const exportCsv = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);

    const headers = ['Registration ID', 'Name', 'Email', 'Phone', 'Ticket', 'Registered At', ...event.formFields.map((f) => f.label)];
    res.write('\uFEFF' + headers.map(csvCell).join(',') + '\n'); // BOM so Excel reads UTF-8 correctly

    const cursor = Registration.find({ eventId: event._id })
      .sort({ createdAt: 1 })
      .populate('ticketCategoryId', 'name')
      .cursor();

    for await (const reg of cursor) {
      const row = [
        reg.registrationId,
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone,
        reg.ticketCategoryId?.name,
        reg.createdAt.toISOString(),
        ...event.formFields.map((f) => reg.responses?.[f.fieldId]),
      ];
      res.write(row.map(csvCell).join(',') + '\n');
    }
    res.end();
  } catch (error) {
    next(error);
  }
};

module.exports = { createEvent, listEvents, getEvent, updateEvent, getDashboardStats, getParticipants, exportCsv };
