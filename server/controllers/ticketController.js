const TicketCategory = require('../models/TicketCategory');
const { getOwnedEvent } = require('../utils/ownership');

// GET /api/events/:eventId/tickets
const getTickets = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);
    const tickets = await TicketCategory.find({ eventId: event._id }).sort({ createdAt: 1 });
    res.json({ tickets });
  } catch (error) {
    next(error);
  }
};

// POST /api/events/:eventId/tickets   body: { tickets: [{ _id?, name, description, capacity }] }
// Creates new categories, updates existing ones, and removes categories left out of the list
// (only if nobody has registered for them yet).
const saveTickets = async (req, res, next) => {
  try {
    const event = await getOwnedEvent(req.params.eventId, req.org);
    const incoming = req.body.tickets;
    if (!Array.isArray(incoming)) return res.status(400).json({ message: 'tickets must be an array' });

    const existing = await TicketCategory.find({ eventId: event._id });
    const existingById = new Map(existing.map((t) => [t._id.toString(), t]));

    for (const item of incoming) {
      const capacity = Number(item.capacity);
      if (!item.name || !item.name.trim()) return res.status(400).json({ message: 'Every ticket needs a name' });
      if (!Number.isInteger(capacity) || capacity < 1) {
        return res.status(400).json({ message: `Capacity for "${item.name}" must be a whole number of at least 1` });
      }

      if (item._id) {
        const ticket = existingById.get(item._id);
        if (!ticket) return res.status(404).json({ message: 'Ticket category not found for this event' });
        if (capacity < ticket.registeredCount) {
          return res.status(400).json({ message: `"${ticket.name}" already has ${ticket.registeredCount} registrations` });
        }
        ticket.name = item.name.trim();
        ticket.description = item.description || '';
        ticket.capacity = capacity;
        await ticket.save();
      } else {
        await TicketCategory.create({
          eventId: event._id,
          name: item.name.trim(),
          description: item.description || '',
          capacity,
        });
      }
    }

    const keptIds = incoming.filter((i) => i._id).map((i) => i._id);
    const removable = existing.filter((t) => !keptIds.includes(t._id.toString()) && t.registeredCount === 0);
    await TicketCategory.deleteMany({ _id: { $in: removable.map((t) => t._id) } });

    const tickets = await TicketCategory.find({ eventId: event._id }).sort({ createdAt: 1 });
    res.json({ tickets });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTickets, saveTickets };
