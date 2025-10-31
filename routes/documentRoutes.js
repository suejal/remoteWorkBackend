const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/auth');
const {
  getDocuments,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  addCollaborator,
  removeCollaborator,
  toggleFavorite
} = require('../controllers/documentController');

// All routes are protected
router.use(protect);

// Document CRUD routes
router.route('/')
  .get(getDocuments)
  .post(createDocument);

router.route('/:documentId')
  .get(getDocument)
  .put(updateDocument)
  .delete(deleteDocument);

// Collaborator management
router.route('/:documentId/collaborators')
  .post(addCollaborator);

router.route('/:documentId/collaborators/:userId')
  .delete(removeCollaborator);

// Favorite toggle
router.route('/:documentId/favorite')
  .post(toggleFavorite);

module.exports = router;

