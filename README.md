# Remote Work Platform - Backend

A robust Node.js/Express backend for a real-time remote work collaboration platform with MongoDB, Socket.io, and JWT authentication.

## ✨ Features

### Core Features
- 🔐 **Authentication**: JWT-based authentication with bcrypt password hashing
- 🏢 **Workspaces**: Multi-workspace support with role-based permissions
- 👥 **Members**: Owner, Admin, and Member roles with invite codes
- 💬 **Real-time Chat**: Socket.io-based messaging with typing indicators
- ✅ **Task Management**: Kanban-style task boards with lists and cards
- 📄 **Document Collaboration**: Real-time document editing and sharing
- 🎨 **Whiteboard**: Collaborative drawing with real-time synchronization
- 📹 **Video Conferencing**: WebRTC signaling for peer-to-peer video calls
- 🔔 **Notifications**: Real-time notification system with 7 types
- 🔍 **Search**: Global and workspace-specific search across content

### API Features
- RESTful API design
- MongoDB with Mongoose ODM
- Real-time updates via Socket.io
- File upload support
- Error handling and validation
- CORS enabled
- Environment-based configuration

## 🚀 Tech Stack

- **Node.js**: JavaScript runtime
- **Express 5.1.0**: Web framework
- **MongoDB Atlas**: Cloud database
- **Mongoose 8.19.1**: ODM for MongoDB
- **Socket.io 4.8.1**: Real-time bidirectional communication
- **JWT**: Token-based authentication
- **bcryptjs**: Password hashing
- **multer**: File upload handling
- **cors**: Cross-origin resource sharing

## 📦 Installation

1. Clone the repository:
```bash
git clone <your-backend-repo-url>
cd <repo-name>
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
NODE_ENV=development
```

4. Start the server:
```bash
npm start
```

The server will run at [http://localhost:5000](http://localhost:5000)

## 🔧 Available Scripts

- `npm start` - Start the server with nodemon (auto-restart on changes)
- `npm run dev` - Same as start (development mode)
- `npm test` - Run tests (if configured)

## 📁 Project Structure

```
remoteWorkBackend/
├── controllers/           # Request handlers
│   ├── authController.js
│   ├── chatController.js
│   ├── documentController.js
│   ├── notificationController.js
│   ├── searchController.js
│   ├── taskController.js
│   └── workspaceController.js
├── models/               # Mongoose schemas
│   ├── Chat.js
│   ├── Document.js
│   ├── Message.js
│   ├── Notification.js
│   ├── Task.js
│   ├── TaskList.js
│   ├── User.js
│   └── Workspace.js
├── routes/               # API routes
│   ├── authRoutes.js
│   ├── chatRoutes.js
│   ├── documentRoutes.js
│   ├── notificationRoutes.js
│   ├── searchRoutes.js
│   ├── taskRoutes.js
│   └── workspaceRoutes.js
├── socket/               # Socket.io handlers
│   ├── chatHandlers.js
│   ├── documentHandlers.js
│   ├── notificationHandlers.js
│   ├── taskHandlers.js
│   ├── videoHandlers.js
│   └── whiteboardHandlers.js
├── middleware/           # Custom middleware
│   └── auth.js          # JWT authentication
├── app.js               # Express app configuration
├── server.js            # Server entry point
├── .env                 # Environment variables (not in git)
├── .gitignore
└── package.json
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Workspaces
- `GET /api/workspaces` - Get user's workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace details
- `PUT /api/workspaces/:id` - Update workspace
- `DELETE /api/workspaces/:id` - Delete workspace
- `POST /api/workspaces/:id/members` - Add member
- `DELETE /api/workspaces/:id/members/:userId` - Remove member
- `PUT /api/workspaces/:id/members/:userId/role` - Update member role

### Chat
- `GET /api/chat/:workspaceId` - Get workspace chat
- `POST /api/chat/:workspaceId/messages` - Send message
- `PUT /api/chat/:workspaceId/messages/:messageId` - Update message
- `DELETE /api/chat/:workspaceId/messages/:messageId` - Delete message
- `POST /api/chat/:workspaceId/messages/:messageId/reactions` - Add reaction

### Tasks
- `GET /api/tasks/:workspaceId` - Get task lists
- `POST /api/tasks/:workspaceId/lists` - Create task list
- `POST /api/tasks/:workspaceId/lists/:listId/tasks` - Create task
- `PUT /api/tasks/:workspaceId/tasks/:taskId` - Update task
- `DELETE /api/tasks/:workspaceId/tasks/:taskId` - Delete task

### Documents
- `GET /api/documents/:workspaceId` - Get documents
- `POST /api/documents/:workspaceId` - Create document
- `GET /api/documents/:workspaceId/:documentId` - Get document
- `PUT /api/documents/:workspaceId/:documentId` - Update document
- `DELETE /api/documents/:workspaceId/:documentId` - Delete document

### Notifications
- `GET /api/notifications` - Get user notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/mark-all-read` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification
- `DELETE /api/notifications/clear-read` - Clear read notifications

### Search
- `GET /api/search?q=query` - Global search
- `GET /api/search/workspace/:workspaceId?q=query` - Workspace search

## 🔌 Socket.io Events

### Chat Events
- `join_workspace` - Join workspace room
- `leave_workspace` - Leave workspace room
- `send_message` - Send chat message
- `typing` - User typing indicator
- `stop_typing` - Stop typing indicator

### Task Events
- `task_created` - New task created
- `task_updated` - Task updated
- `task_deleted` - Task deleted
- `task_moved` - Task moved between lists

### Document Events
- `join_document` - Join document editing session
- `leave_document` - Leave document session
- `document_change` - Document content changed
- `cursor_position` - User cursor position

### Whiteboard Events
- `join_whiteboard` - Join whiteboard session
- `leave_whiteboard` - Leave whiteboard session
- `draw` - Drawing action
- `clear_whiteboard` - Clear whiteboard

### Video Events
- `join_video_call` - Join video call
- `leave_video_call` - Leave video call
- `signal` - WebRTC signaling

### Notification Events
- `notification` - New notification
- `notification_read` - Notification marked as read
- `notification_deleted` - Notification deleted

## 🌐 Environment Variables

Required environment variables:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority

# Authentication
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production

# Optional
CORS_ORIGIN=http://localhost:3000
```

## 🔒 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Protected routes require a valid token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

Socket.io connections also require authentication via the `auth` object:

```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});
```

## 🗄️ Database Schema

### User
- firstName, lastName, username, email, password
- createdAt, updatedAt

### Workspace
- name, description, owner, members (with roles)
- inviteCode, createdAt, updatedAt

### Message
- workspace, sender, content, type
- reactions, isEdited, isDeleted
- createdAt, updatedAt

### Task & TaskList
- Kanban-style task management
- Lists contain tasks with priorities and assignees

### Document
- title, content, workspace, owner
- collaborators, favorites
- createdAt, updatedAt

### Notification
- user, type, title, message, link
- read, createdAt

## 🔗 Frontend Repository

This backend is designed to work with the frontend application. Find the frontend repository here:
**[Frontend Repository URL]** _(Update this with your frontend repo URL)_

## 📝 License

MIT License - feel free to use this project for learning or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Contact

For questions or support, please open an issue in the repository.

---

Built with ❤️ using Node.js, Express, and MongoDB

