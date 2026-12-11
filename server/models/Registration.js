const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    ticketCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketCategory', required: true },
    // Extracted from the answers so we can search / filter quickly.
    participantName: { type: String, required: true, trim: true },
    participantEmail: { type: String, required: true, lowercase: true, trim: true },
    participantPhone: { type: String, trim: true, default: '' },
    responses: { type: mongoose.Schema.Types.Mixed, default: {} }, // { [fieldId]: value }
  },
  { timestamps: true, minimize: false }
);

// One email can only register once per event.
registrationSchema.index({ eventId: 1, participantEmail: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
