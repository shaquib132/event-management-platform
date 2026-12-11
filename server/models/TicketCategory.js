const mongoose = require('mongoose');

const ticketCategorySchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: [true, 'Ticket name is required'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, default: '' },
    capacity: { type: Number, required: [true, 'Ticket capacity is required'], min: [1, 'Capacity must be at least 1'] },
    registeredCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TicketCategory', ticketCategorySchema);
