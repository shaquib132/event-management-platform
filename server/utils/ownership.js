const Event = require('../models/Event');

// Multi-tenant guard used by EVERY protected event route.
// Loads the event and makes sure it belongs to the logged-in organization.
const getOwnedEvent = async (eventId, org) => {
  const event = await Event.findById(eventId);
  if (!event) {
    const err = new Error('Event not found');
    err.status = 404;
    throw err;
  }
  if (event.organizationId.toString() !== org._id.toString()) {
    const err = new Error('You do not have access to this event');
    err.status = 403;
    throw err;
  }
  return event;
};

module.exports = { getOwnedEvent };
