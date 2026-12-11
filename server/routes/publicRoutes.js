const express = require('express');
const { getPublicEvent, registerForEvent } = require('../controllers/publicController');

const router = express.Router();

router.get('/events/:slug', getPublicEvent);
router.post('/events/:slug/register', registerForEvent);

module.exports = router;
