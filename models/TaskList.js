const mongoose = require('mongoose');

const taskListSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'List name is required'],
    trim: true,
    maxlength: [100, 'List name cannot exceed 100 characters']
  },
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  position: {
    type: Number,
    required: true,
    default: 0
  },
  color: {
    type: String,
    default: '#3B82F6',
    match: [/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color']
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

taskListSchema.index({ workspace: 1, position: 1 });
taskListSchema.index({ creator: 1 });

taskListSchema.virtual('taskCount', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'list',
  count: true
});

module.exports = mongoose.model('TaskList', taskListSchema);
