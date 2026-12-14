const express = require('express');
const settingsController = require('../controllers/settingsController');
const protect = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', protect, settingsController.getWorkspaceSettings);
router.put('/', protect, verifyRole(['admin']), settingsController.updateWorkspaceSettings);

module.exports = router;
