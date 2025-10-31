const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/auth');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  updateChecklistItem
} = require('../controllers/taskController');

// All routes are protected
router.use(protect);

router.route('/')
  .get(getTasks)
  .post(createTask);

router.route('/:taskId')
  .get(getTask)
  .put(updateTask)
  .delete(deleteTask);

router.post('/:taskId/comments', addComment);
router.put('/:taskId/checklist/:itemId', updateChecklistItem);

module.exports = router;

