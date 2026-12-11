const mongoose = require('mongoose');
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { sendEmail, isEmailEnabled } = require('../utils/sendEmail');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s\-()]{7,15}$/;

const isEmptyValue = (v) =>
  v === undefined || v === null || v === false || (Array.isArray(v) ? v.length === 0 : String(v).trim() === '');

// Checks the submitted answers against the event's own form definition.
// Returns an object { fieldId: 'message' }; empty means everything is valid.
const validateResponses = (formFields, responses) => {
  const errors = {};

  for (const field of formFields) {
    const value = responses[field.fieldId];

    if (isEmptyValue(value)) {
      if (field.required) errors[field.fieldId] = `${field.label} is required`;
      continue;
    }

    if (field.type === 'email' && !EMAIL_REGEX.test(value)) errors[field.fieldId] = `${field.label} must be a valid email`;
    if (field.type === 'phone' && !PHONE_REGEX.test(value)) errors[field.fieldId] = `${field.label} must be a valid phone number`;
    if (field.type === 'number' && Number.isNaN(Number(value))) errors[field.fieldId] = `${field.label} must be a number`;
    if (field.type === 'date' && Number.isNaN(new Date(value).getTime())) errors[field.fieldId] = `${field.label} must be a valid date`;

    if ((field.type === 'select' || field.type === 'radio') && !field.options.includes(value)) {
      errors[field.fieldId] = `${field.label}: choose one of the listed options`;
    }
    if (field.type === 'checkbox' && field.options.length > 0) {
      const picked = Array.isArray(value) ? value : [value];
      if (!picked.every((v) => field.options.includes(v))) errors[field.fieldId] = `${field.label}: invalid option selected`;
    }
  }
  return errors;
};

const failure = (status, message, errors) => {
  const err = new Error(message);
  err.status = status;
  err.errors = errors;
  return err;
};

// GET /api/public/events/:slug
const getPublicEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug.toLowerCase() }).select('-organizationId -registeredCount');
    if (!event || event.status === 'draft' || event.status === 'cancelled') {
      return res.status(404).json({ message: 'Event not found' });
    }

    const tickets = await TicketCategory.find({ eventId: event._id }).sort({ createdAt: 1 });
    const ticketCategories = tickets.map((t) => ({
      _id: t._id,
      name: t.name,
      description: t.description,
      capacity: t.capacity,
      registeredCount: t.registeredCount,
      remainingSeats: Math.max(0, t.capacity - t.registeredCount),
    }));

    res.json({ event, ticketCategories });
  } catch (error) {
    next(error);
  }
};

const confirmationHtml = (event, registration, ticketName) => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#4f46e5;color:#fff;padding:20px 24px"><h2 style="margin:0">You're registered!</h2></div>
    <div style="padding:24px;color:#0f172a">
      <p>Hi ${registration.participantName}, your spot for <strong>${event.title}</strong> is confirmed.</p>
      <table style="width:100%;font-size:14px;border-collapse:collapse">
        <tr><td style="padding:6px 0;color:#64748b">Registration ID</td><td><strong>${registration.registrationId}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#64748b">Ticket</td><td>${ticketName}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b">Date</td><td>${event.date ? new Date(event.date).toDateString() : 'To be announced'}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b">Time</td><td>${event.startTime || '—'}${event.endTime ? ' – ' + event.endTime : ''}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b">${event.mode === 'online' ? 'Link' : 'Venue'}</td><td>${event.venue || '—'}</td></tr>
      </table>
      <p style="color:#64748b;font-size:13px">Keep this ID handy — you will need it at check-in.</p>
    </div>
  </div>`;

// Builds a readable unique id such as REG-48213907 and retries if it already exists.
const generateRegistrationId = async () => {
  for (let i = 0; i < 5; i += 1) {
    const id = `REG-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;
    if (!(await Registration.exists({ registrationId: id }))) return id;
  }
  return `REG-${Date.now()}`;
};

// POST /api/public/events/:slug/register   body: { ticketCategoryId, responses }
const registerForEvent = async (req, res, next) => {
  // Track what we reserved so we can undo it if a later step fails.
  let eventSeatReserved = false;
  let ticketSeatReserved = false;
  let event = null;
  let ticketId = null;

  try {
    const { ticketCategoryId, responses } = req.body;

    event = await Event.findOne({ slug: req.params.slug.toLowerCase() });
    if (!event || event.status === 'draft' || event.status === 'cancelled') throw failure(404, 'Event not found');
    if (event.status !== 'published') throw failure(400, 'Registrations are closed for this event');

    const now = new Date();
    if (!event.registrationStart || !event.registrationEnd) throw failure(400, 'Registration is not open yet');
    if (now < event.registrationStart) throw failure(400, 'Registration has not started yet');
    if (now > event.registrationEnd) throw failure(400, 'The registration window has ended');

    if (!mongoose.isValidObjectId(ticketCategoryId)) throw failure(400, 'Please select a ticket');
    const ticket = await TicketCategory.findOne({ _id: ticketCategoryId, eventId: event._id });
    if (!ticket) throw failure(400, 'Selected ticket does not exist for this event');
    ticketId = ticket._id;

    if (!responses || typeof responses !== 'object') throw failure(400, 'Form responses are required');
    const errors = validateResponses(event.formFields, responses);
    if (Object.keys(errors).length > 0) throw failure(400, Object.values(errors)[0], errors);

    // Pull the searchable fields out of the dynamic answers.
    const emailField = event.formFields.find((f) => f.type === 'email');
    const phoneField = event.formFields.find((f) => f.type === 'phone');
    const nameField = event.formFields.find((f) => f.fieldId === 'fullName') || event.formFields.find((f) => f.type === 'text');
    const participantEmail = String(responses[emailField.fieldId]).trim().toLowerCase();
    const participantName = nameField ? String(responses[nameField.fieldId] || '').trim() : '';
    const participantPhone = phoneField ? String(responses[phoneField.fieldId] || '').trim() : '';
    if (!participantName) throw failure(400, 'Name is required');

    if (await Registration.exists({ eventId: event._id, participantEmail })) {
      throw failure(409, 'This email is already registered for the event');
    }

    // ---- ATOMIC SEAT RESERVATION ----
    // 1) Overall event capacity. The condition and the increment happen in ONE database operation,
    //    so two people can never both take the last seat.
    const eventFilter = { _id: event._id };
    if (event.maxCapacity > 0) eventFilter.$expr = { $lt: ['$registeredCount', '$maxCapacity'] };
    const reservedEvent = await Event.findOneAndUpdate(eventFilter, { $inc: { registeredCount: 1 } });
    if (!reservedEvent) throw failure(409, 'Sorry, this event is sold out');
    eventSeatReserved = true;

    // 2) Ticket category capacity, same idea.
    const reservedTicket = await TicketCategory.findOneAndUpdate(
      { _id: ticket._id, $expr: { $lt: ['$registeredCount', '$capacity'] } },
      { $inc: { registeredCount: 1 } }
    );
    if (!reservedTicket) throw failure(409, `Sorry, "${ticket.name}" tickets are sold out`);
    ticketSeatReserved = true;

    const registration = await Registration.create({
      registrationId: await generateRegistrationId(),
      eventId: event._id,
      ticketCategoryId: ticket._id,
      participantName,
      participantEmail,
      participantPhone,
      responses,
    });

    // Fire-and-forget: the registration is already saved, so the email must never delay or fail the response.
    const emailQueued = isEmailEnabled();
    if (emailQueued) {
      sendEmail({
        to: participantEmail,
        subject: `Registration confirmed: ${event.title}`,
        html: confirmationHtml(event, registration, ticket.name),
      }).catch((emailError) => console.error('Confirmation email failed:', emailError.message));
    }

    res.status(201).json({
      message: 'Registration successful',
      registrationId: registration.registrationId,
      emailQueued,
      registration,
    });
  } catch (error) {
    // Give back any seat we reserved before the failure.
    if (ticketSeatReserved) await TicketCategory.updateOne({ _id: ticketId }, { $inc: { registeredCount: -1 } });
    if (eventSeatReserved) await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } });

    if (error.errors && !(error instanceof mongoose.Error)) {
      return res.status(error.status || 400).json({ message: error.message, errors: error.errors });
    }
    next(error);
  }
};

module.exports = { getPublicEvent, registerForEvent };
