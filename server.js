const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/remotework')
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/workspaces', require('./routes/workspaceRoutes'));
app.use('/api/workspaces/:workspaceId/messages', require('./routes/messageRoutes'));
app.use('/api/workspaces/:workspaceId/tasklists', require('./routes/taskListRoutes'));
app.use('/api/workspaces/:workspaceId/tasks', require('./routes/taskRoutes'));
app.use('/api/workspaces/:workspaceId/documents', require('./routes/documentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/search', require('./routes/searchRoutes'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Remote Work Backend is running',
    timestamp: new Date().toISOString()
  });
});

// Initialize Socket.io handlers
const { initializeChatHandlers } = require('./socket/chatHandlers');
const { initializeTaskHandlers } = require('./socket/taskHandlers');
const videoHandlers = require('./socket/videoHandlers');
const whiteboardHandlers = require('./socket/whiteboardHandlers');
const notificationHandlers = require('./socket/notificationHandlers');
initializeChatHandlers(io);
initializeTaskHandlers(io);

// Initialize video, whiteboard, and notification handlers for each connection
io.on('connection', (socket) => {
  videoHandlers(io, socket);
  whiteboardHandlers(io, socket);
  notificationHandlers(io, socket);
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server, io }; 

