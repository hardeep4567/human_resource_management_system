const express = require('express');
const protect = require('../middleware/authMiddleware');
const limitPublicAssistant = require('../middleware/publicAssistantRateLimit');
const { chatWithAssistant } = require('../controllers/assistantController');

const router = express.Router();

router.post('/public-chat', limitPublicAssistant, chatWithAssistant);
router.post('/chat', protect, chatWithAssistant);

module.exports = router;
