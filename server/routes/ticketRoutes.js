const express = require('express');
const { getTickets, saveTickets } = require('../controllers/ticketController');

// mergeParams lets this router read :eventId from the parent path /api/events/:eventId/tickets
const router = express.Router({ mergeParams: true });

router.route('/').get(getTickets).post(saveTickets);

module.exports = router;
