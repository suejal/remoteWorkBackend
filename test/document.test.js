const mongoose = require('mongoose');
const Document = require('../models/Document');

describe('Document Model Tests', () => {

  describe('Document Validation', () => {
    test('should create a valid document', () => {
      const document = new Document({
        title: 'Test Document',
        content: { text: 'Hello World' },
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = document.validateSync();
      expect(error).toBeUndefined();
      expect(document.title).toBe('Test Document');
      expect(document.content.text).toBe('Hello World');
    });

    test('should require title', () => {
      const document = new Document({
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = document.validateSync();
      expect(error.errors.title).toBeDefined();
    });

    test('should require workspace', () => {
      const document = new Document({
        title: 'Test Document',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = document.validateSync();
      expect(error.errors.workspace).toBeDefined();
    });

    test('should require creator', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011'
      });

      const error = document.validateSync();
      expect(error.errors.creator).toBeDefined();
    });

    test('should enforce max title length', () => {
      const longTitle = 'a'.repeat(201);
      const document = new Document({
        title: longTitle,
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = document.validateSync();
      expect(error.errors.title).toBeDefined();
    });

    test('should trim title', () => {
      const document = new Document({
        title: '  Test Document  ',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.title).toBe('Test Document');
    });

    test('should enforce max tag length', () => {
      const longTag = 'a'.repeat(51);
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        tags: [longTag]
      });

      const error = document.validateSync();
      expect(error.errors['tags.0']).toBeDefined();
    });

    test('should accept valid permission levels', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [{
          user: '507f1f77bcf86cd799439013',
          permission: 'read'
        }]
      });

      const error = document.validateSync();
      expect(error).toBeUndefined();
      expect(document.collaborators[0].permission).toBe('read');
    });

    test('should reject invalid permission levels', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [{
          user: '507f1f77bcf86cd799439013',
          permission: 'invalid'
        }]
      });

      const error = document.validateSync();
      expect(error.errors['collaborators.0.permission']).toBeDefined();
    });
  });

  describe('Document Defaults', () => {
    test('should default content to empty object', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.content).toEqual({});
    });

    test('should default isPublic to false', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.isPublic).toBe(false);
    });

    test('should default version to 1', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.version).toBe(1);
    });

    test('should default isArchived to false', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.isArchived).toBe(false);
    });

    test('should initialize empty arrays', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.collaborators).toEqual([]);
      expect(document.tags).toEqual([]);
      expect(document.isFavorite).toEqual([]);
    });

    test('should set default permission to write', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [{
          user: '507f1f77bcf86cd799439013'
        }]
      });

      expect(document.collaborators[0].permission).toBe('write');
    });
  });

  describe('Document Methods', () => {
    test('hasAccess should return true for creator', () => {
      const creatorId = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: creatorId
      });

      expect(document.hasAccess(creatorId)).toBe(true);
    });

    test('hasAccess should return true for public documents', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        isPublic: true
      });

      expect(document.hasAccess(otherUser)).toBe(true);
    });

    test('hasAccess should return true for collaborators', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [{
          user: otherUser,
          permission: 'read'
        }]
      });

      expect(document.hasAccess(otherUser)).toBe(true);
    });

    test('hasAccess should return false for non-collaborators', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.hasAccess(otherUser)).toBe(false);
    });

    test('getUserPermission should return admin for creator', () => {
      const creatorId = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: creatorId
      });

      expect(document.getUserPermission(creatorId)).toBe('admin');
    });

    test('getUserPermission should return collaborator permission', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [{
          user: otherUser,
          permission: 'write'
        }]
      });

      expect(document.getUserPermission(otherUser)).toBe('write');
    });

    test('getUserPermission should return read for public documents', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        isPublic: true
      });

      expect(document.getUserPermission(otherUser)).toBe('read');
    });

    test('getUserPermission should return null for non-collaborators', () => {
      const otherUser = new mongoose.Types.ObjectId();
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.getUserPermission(otherUser)).toBeNull();
    });
  });

  describe('Document Virtual Fields', () => {
    test('collaboratorCount should return correct count', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        collaborators: [
          { user: new mongoose.Types.ObjectId(), permission: 'read' },
          { user: new mongoose.Types.ObjectId(), permission: 'write' }
        ]
      });

      expect(document.collaboratorCount).toBe(2);
    });

    test('collaboratorCount should return 0 for no collaborators', () => {
      const document = new Document({
        title: 'Test Document',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(document.collaboratorCount).toBe(0);
    });
  });
});

