const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { globalSearch, workspaceSearch } = require('../controllers/searchController');

// Global search across all user's workspaces
router.get('/', protect, globalSearch);

// Search within a specific workspace
router.get('/workspace/:workspaceId', protect, workspaceSearch);

module.exports = router;

