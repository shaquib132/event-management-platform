const express = require('express');
const {
  createEvent, listEvents, getEvent, updateEvent, getDashboardStats, getParticipants, exportCsv,
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const { uploadEventImages } = require('../middleware/uploadMiddleware');
const ticketRoutes = require('./ticketRoutes');

const router = express.Router();

router.use(protect); // every event route requires a logged-in organization

router.route('/').get(listEvents).post(createEvent);

// Must be declared BEFORE '/:eventId' or "dashboard-stats" would be treated as an id.
router.get('/dashboard-stats', getDashboardStats);

router.route('/:eventId').get(getEvent).put(uploadEventImages, updateEvent);
router.get('/:eventId/participants', getParticipants);
router.get('/:eventId/export-csv', exportCsv);
router.use('/:eventId/tickets', ticketRoutes);

module.exports = router;
