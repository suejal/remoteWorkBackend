const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Document title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  content: {
    type: mongoose.Schema.Types.Mixed, 
    default: {}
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
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    permission: {
      type: String,
      enum: ['read', 'write', 'admin'],
      default: 'write'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  version: {
    type: Number,
    default: 1
  },
  lastEditedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastEditedAt: {
    type: Date,
    default: Date.now
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
  folder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DocumentFolder',
    default: null
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  isFavorite: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  yjsState: {
    type: Buffer
  },
  yjsStateVector: {
    type: Buffer
  }
}, {
  timestamps: true
});

documentSchema.index({ workspace: 1 });
documentSchema.index({ creator: 1 });
documentSchema.index({ 'collaborators.user': 1 });
documentSchema.index({ lastEditedAt: -1 });
documentSchema.index({ tags: 1 });
documentSchema.index({ folder: 1 });

documentSchema.virtual('collaboratorCount').get(function() {
  return this.collaborators.length;
});

documentSchema.methods.hasAccess = function(userId) {
  if (this.creator.toString() === userId.toString()) return true;
  if (this.isPublic) return true;
  return this.collaborators.some(collab => collab.user.toString() === userId.toString());
};

documentSchema.methods.getUserPermission = function(userId) {
  if (this.creator.toString() === userId.toString()) return 'admin';
  const collaborator = this.collaborators.find(collab => collab.user.toString() === userId.toString());
  return collaborator ? collaborator.permission : (this.isPublic ? 'read' : null);
};

documentSchema.pre('save', function(next) {
  if (this.isModified('content') || this.isModified('yjsState')) {
    this.lastEditedAt = new Date();
    this.version += 1;
  }
  next();
});

module.exports = mongoose.model('Document', documentSchema);
