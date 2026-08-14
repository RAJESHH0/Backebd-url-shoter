const express = require('express');
const { createLink, listLinks, deleteLink } = require('../controllers/linkController');
const { getLinkStats } = require('../controllers/analyticsController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { createLinkLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', createLinkLimiter, optionalAuth, createLink);
router.get('/', requireAuth, listLinks);
router.delete('/:id', requireAuth, deleteLink);
router.get('/:id/stats', requireAuth, getLinkStats);

module.exports = router;
