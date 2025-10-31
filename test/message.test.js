const Message = require('../models/Message');

describe('Message Model Tests', () => {
  describe('Message Validation', () => {
    test('should require content', () => {
      const message = new Message({
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012',
        channel: 'general'
      });

      const error = message.validateSync();
      expect(error.errors.content).toBeDefined();
    });

    test('should require author', () => {
      const message = new Message({
        content: 'Test message',
        workspace: '507f1f77bcf86cd799439012',
        channel: 'general'
      });

      const error = message.validateSync();
      expect(error.errors.author).toBeDefined();
    });

    test('should require workspace', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        channel: 'general'
      });

      const error = message.validateSync();
      expect(error.errors.workspace).toBeDefined();
    });

    test('should have default channel as general', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      expect(message.channel).toBe('general');
    });

    test('should have default type as text', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      expect(message.type).toBe('text');
    });

    test('should enforce max content length', () => {
      const longContent = 'a'.repeat(2001);
      const message = new Message({
        content: longContent,
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      const error = message.validateSync();
      expect(error.errors.content).toBeDefined();
    });

    test('should accept valid message types', () => {
      const types = ['text', 'file', 'image', 'system'];
      
      types.forEach(type => {
        const message = new Message({
          content: 'Test message',
          author: '507f1f77bcf86cd799439011',
          workspace: '507f1f77bcf86cd799439012',
          type
        });

        const error = message.validateSync();
        expect(error).toBeUndefined();
      });
    });

    test('should reject invalid message type', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012',
        type: 'invalid'
      });

      const error = message.validateSync();
      expect(error.errors.type).toBeDefined();
    });
  });

  describe('Message Methods', () => {
    test('isReadBy should return true if user has read the message', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        readBy: [{ user: userId, readAt: new Date() }]
      });

      expect(message.isReadBy(userId)).toBe(true);
    });

    test('isReadBy should return false if user has not read the message', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        readBy: []
      });

      expect(message.isReadBy(userId)).toBe(false);
    });

    test('addReaction should add new reaction', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        reactions: []
      });

      message.addReaction('👍', userId);

      expect(message.reactions).toHaveLength(1);
      expect(message.reactions[0].emoji).toBe('👍');
      expect(message.reactions[0].users.map(u => u.toString())).toContain(userId);
    });

    test('addReaction should add user to existing reaction', () => {
      const userId1 = '507f1f77bcf86cd799439011';
      const userId2 = '507f1f77bcf86cd799439012';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439013',
        workspace: '507f1f77bcf86cd799439014',
        reactions: [{ emoji: '👍', users: [userId1] }]
      });

      message.addReaction('👍', userId2);

      expect(message.reactions).toHaveLength(1);
      expect(message.reactions[0].users).toHaveLength(2);
      expect(message.reactions[0].users.map(u => u.toString())).toContain(userId1);
      expect(message.reactions[0].users.map(u => u.toString())).toContain(userId2);
    });

    test('addReaction should not add duplicate user to reaction', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        reactions: [{ emoji: '👍', users: [userId] }]
      });

      message.addReaction('👍', userId);

      expect(message.reactions).toHaveLength(1);
      expect(message.reactions[0].users).toHaveLength(1);
    });

    test('removeReaction should remove user from reaction', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        reactions: [{ emoji: '👍', users: [userId] }]
      });

      message.removeReaction('👍', userId);

      expect(message.reactions).toHaveLength(0);
    });

    test('removeReaction should keep reaction if other users remain', () => {
      const userId1 = '507f1f77bcf86cd799439011';
      const userId2 = '507f1f77bcf86cd799439012';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439013',
        workspace: '507f1f77bcf86cd799439014',
        reactions: [{ emoji: '👍', users: [userId1, userId2] }]
      });

      message.removeReaction('👍', userId1);

      expect(message.reactions).toHaveLength(1);
      expect(message.reactions[0].users).toHaveLength(1);
      expect(message.reactions[0].users.map(u => u.toString())).toContain(userId2);
    });

    test('removeReaction should do nothing if reaction does not exist', () => {
      const userId = '507f1f77bcf86cd799439011';
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439012',
        workspace: '507f1f77bcf86cd799439013',
        reactions: []
      });

      message.removeReaction('👍', userId);

      expect(message.reactions).toHaveLength(0);
    });
  });

  describe('Message Defaults', () => {
    test('should set isEdited to false by default', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      expect(message.isEdited).toBe(false);
    });

    test('should set isDeleted to false by default', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      expect(message.isDeleted).toBe(false);
    });

    test('should initialize empty arrays for reactions, mentions, and readBy', () => {
      const message = new Message({
        content: 'Test message',
        author: '507f1f77bcf86cd799439011',
        workspace: '507f1f77bcf86cd799439012'
      });

      expect(message.reactions).toEqual([]);
      expect(message.mentions).toEqual([]);
      expect(message.readBy).toEqual([]);
    });
  });
});

