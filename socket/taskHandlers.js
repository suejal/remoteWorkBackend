const Task = require('../models/Task');
const TaskList = require('../models/TaskList');
const Workspace = require('../models/Workspace');

const initializeTaskHandlers = (io) => {
  io.on('connection', (socket) => {
    
    // Join workspace for task updates
    socket.on('task:join-workspace', async (workspaceId) => {
      try {
        socket.join(`tasks:${workspaceId}`);
        console.log(`User ${socket.user.username} joined task workspace: ${workspaceId}`);
      } catch (error) {
        console.error('Error joining task workspace:', error);
      }
    });

    // Leave workspace
    socket.on('task:leave-workspace', (workspaceId) => {
      socket.leave(`tasks:${workspaceId}`);
      console.log(`User ${socket.user.username} left task workspace: ${workspaceId}`);
    });

    // Task created
    socket.on('task:created', async (data) => {
      try {
        const { workspaceId, task } = data;
        
        // Broadcast to all users in the workspace
        socket.to(`tasks:${workspaceId}`).emit('task:new', task);
      } catch (error) {
        console.error('Error broadcasting task created:', error);
      }
    });

    // Task updated
    socket.on('task:updated', async (data) => {
      try {
        const { workspaceId, task } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('task:changed', task);
      } catch (error) {
        console.error('Error broadcasting task updated:', error);
      }
    });

    // Task deleted
    socket.on('task:deleted', async (data) => {
      try {
        const { workspaceId, taskId } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('task:removed', { taskId });
      } catch (error) {
        console.error('Error broadcasting task deleted:', error);
      }
    });

    // Task moved (drag and drop)
    socket.on('task:moved', async (data) => {
      try {
        const { workspaceId, taskId, sourceListId, targetListId, newPosition } = data;
        
        // Update task in database
        const task = await Task.findById(taskId);
        if (!task) return;

        task.list = targetListId;
        task.position = newPosition;
        await task.save();

        const populatedTask = await Task.findById(taskId)
          .populate('creator', 'username firstName lastName avatar')
          .populate('assignees', 'username firstName lastName avatar')
          .populate('list', 'name color');

        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('task:changed', populatedTask);
      } catch (error) {
        console.error('Error moving task:', error);
      }
    });

    // Task list created
    socket.on('tasklist:created', async (data) => {
      try {
        const { workspaceId, taskList } = data;
        
        // Broadcast to all users in the workspace
        socket.to(`tasks:${workspaceId}`).emit('tasklist:new', taskList);
      } catch (error) {
        console.error('Error broadcasting task list created:', error);
      }
    });

    // Task list updated
    socket.on('tasklist:updated', async (data) => {
      try {
        const { workspaceId, taskList } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('tasklist:changed', taskList);
      } catch (error) {
        console.error('Error broadcasting task list updated:', error);
      }
    });

    // Task list deleted
    socket.on('tasklist:deleted', async (data) => {
      try {
        const { workspaceId, listId } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('tasklist:removed', { listId });
      } catch (error) {
        console.error('Error broadcasting task list deleted:', error);
      }
    });

    // Task lists reordered
    socket.on('tasklists:reordered', async (data) => {
      try {
        const { workspaceId, taskLists } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('tasklists:order-changed', taskLists);
      } catch (error) {
        console.error('Error broadcasting task lists reordered:', error);
      }
    });

    // Comment added
    socket.on('task:comment-added', async (data) => {
      try {
        const { workspaceId, taskId, comment } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('task:comment-new', { taskId, comment });
      } catch (error) {
        console.error('Error broadcasting comment added:', error);
      }
    });

    // Checklist item updated
    socket.on('task:checklist-updated', async (data) => {
      try {
        const { workspaceId, taskId, checklist } = data;
        
        // Broadcast to all users in the workspace
        io.to(`tasks:${workspaceId}`).emit('task:checklist-changed', { taskId, checklist });
      } catch (error) {
        console.error('Error broadcasting checklist updated:', error);
      }
    });
  });
};

module.exports = { initializeTaskHandlers };

