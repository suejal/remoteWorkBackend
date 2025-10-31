const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/auth');
const {
  getTaskLists,
  createTaskList,
  updateTaskList,
  deleteTaskList,
  reorderTaskLists
} = require('../controllers/taskListController');

// All routes are protected
router.use(protect);

router.route('/')
  .get(getTaskLists)
  .post(createTaskList);

router.put('/reorder', reorderTaskLists);

router.route('/:listId')
  .put(updateTaskList)
  .delete(deleteTaskList);

module.exports = router;

