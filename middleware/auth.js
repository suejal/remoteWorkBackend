const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }

      if (!req.user.isActive) {
        return res.status(401).json({ message: 'User account is deactivated' });
      }

      next();
    } catch (error) {
      console.error('Token verification error:', error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as admin' });
  }
};

const workspaceMember = async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId || req.body.workspace;
    
    if (!workspaceId) {
      return res.status(400).json({ message: 'Workspace ID is required' });
    }

    const Workspace = require('../models/Workspace');
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found' });
    }

    if (!workspace.isMember(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to access this workspace' });
    }

    req.workspace = workspace;
    next();
  } catch (error) {
    console.error('Workspace member check error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const workspaceAdmin = async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId || req.body.workspace;
    
    if (!workspaceId) {
      return res.status(400).json({ message: 'Workspace ID is required' });
    }

    const Workspace = require('../models/Workspace');
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found' });
    }

    if (!workspace.isAdmin(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to perform this action' });
    }

    req.workspace = workspace;
    next();
  } catch (error) {
    console.error('Workspace admin check error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  protect,
  admin,
  workspaceMember,
  workspaceAdmin
};
