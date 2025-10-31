const mongoose = require('mongoose');

const workspaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Workspace name is required'],
    trim: true,
    maxlength: [100, 'Workspace name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens']
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  settings: {
    isPublic: {
      type: Boolean,
      default: false
    },
    allowInvites: {
      type: Boolean,
      default: true
    },
    maxMembers: {
      type: Number,
      default: 50
    }
  },
  features: {
    chat: {
      type: Boolean,
      default: true
    },
    tasks: {
      type: Boolean,
      default: true
    },
    documents: {
      type: Boolean,
      default: true
    },
    videoCall: {
      type: Boolean,
      default: false
    }
  },
  avatar: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  inviteCode: {
    type: String,
    unique: true,
    sparse: true
  },
  inviteCodeExpires: {
    type: Date
  }
}, {
  timestamps: true
});

workspaceSchema.index({ slug: 1 });
workspaceSchema.index({ owner: 1 });
workspaceSchema.index({ 'members.user': 1 });
workspaceSchema.index({ inviteCode: 1 });

workspaceSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

workspaceSchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
  }
  next();
});

workspaceSchema.methods.isMember = function(userId) {
  return this.members.some(member => {
    const memberId = member.user._id || member.user;
    return memberId.toString() === userId.toString();
  });
};

workspaceSchema.methods.getUserRole = function(userId) {
  const member = this.members.find(member => {
    const memberId = member.user._id || member.user;
    return memberId.toString() === userId.toString();
  });
  return member ? member.role : null;
};

workspaceSchema.methods.isAdmin = function(userId) {
  const role = this.getUserRole(userId);
  return role === 'owner' || role === 'admin';
};

module.exports = mongoose.model('Workspace', workspaceSchema);
