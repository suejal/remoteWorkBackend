// Workspace utility functions tests
describe('Workspace Utilities', () => {
  describe('Slug Generation', () => {
    const generateSlug = (name) => {
      return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
    };

    it('should generate slug from workspace name', () => {
      expect(generateSlug('My Test Workspace')).toBe('my-test-workspace');
    });

    it('should handle special characters', () => {
      expect(generateSlug('My Test! Workspace@ #123')).toBe('my-test-workspace-123');
    });

    it('should handle multiple spaces', () => {
      expect(generateSlug('My   Test   Workspace')).toBe('my-test-workspace');
    });

    it('should handle hyphens', () => {
      expect(generateSlug('My-Test-Workspace')).toBe('my-test-workspace');
    });

    it('should remove leading/trailing spaces', () => {
      expect(generateSlug('  My Test Workspace  ')).toBe('my-test-workspace');
    });
  });

  describe('Member Role Checks', () => {
    const mockWorkspace = {
      owner: '507f1f77bcf86cd799439011',
      members: [
        { user: '507f1f77bcf86cd799439011', role: 'owner' },
        { user: '507f1f77bcf86cd799439012', role: 'admin' },
        { user: '507f1f77bcf86cd799439013', role: 'member' }
      ]
    };

    const isMember = (workspace, userId) => {
      return workspace.members.some(member => member.user === userId);
    };

    const getUserRole = (workspace, userId) => {
      const member = workspace.members.find(member => member.user === userId);
      return member ? member.role : null;
    };

    const isAdmin = (workspace, userId) => {
      const role = getUserRole(workspace, userId);
      return role === 'owner' || role === 'admin';
    };

    it('should check if user is a member', () => {
      expect(isMember(mockWorkspace, '507f1f77bcf86cd799439011')).toBe(true);
      expect(isMember(mockWorkspace, '507f1f77bcf86cd799439012')).toBe(true);
      expect(isMember(mockWorkspace, '507f1f77bcf86cd799439013')).toBe(true);
      expect(isMember(mockWorkspace, '507f1f77bcf86cd799439014')).toBe(false);
    });

    it('should get user role correctly', () => {
      expect(getUserRole(mockWorkspace, '507f1f77bcf86cd799439011')).toBe('owner');
      expect(getUserRole(mockWorkspace, '507f1f77bcf86cd799439012')).toBe('admin');
      expect(getUserRole(mockWorkspace, '507f1f77bcf86cd799439013')).toBe('member');
      expect(getUserRole(mockWorkspace, '507f1f77bcf86cd799439014')).toBeNull();
    });

    it('should check if user is admin', () => {
      expect(isAdmin(mockWorkspace, '507f1f77bcf86cd799439011')).toBe(true); // owner
      expect(isAdmin(mockWorkspace, '507f1f77bcf86cd799439012')).toBe(true); // admin
      expect(isAdmin(mockWorkspace, '507f1f77bcf86cd799439013')).toBe(false); // member
      expect(isAdmin(mockWorkspace, '507f1f77bcf86cd799439014')).toBe(false); // non-member
    });
  });

  describe('Workspace Validation', () => {
    const validateWorkspaceName = (name) => {
      const errors = [];
      if (!name || name.trim() === '') {
        errors.push('Workspace name is required');
      }
      if (name && name.length > 100) {
        errors.push('Workspace name cannot exceed 100 characters');
      }
      return { isValid: errors.length === 0, errors };
    };

    const validateSlug = (slug) => {
      const errors = [];
      if (!slug || slug.trim() === '') {
        errors.push('Slug is required');
      }
      if (slug && !/^[a-z0-9-]+$/.test(slug)) {
        errors.push('Slug can only contain lowercase letters, numbers, and hyphens');
      }
      return { isValid: errors.length === 0, errors };
    };

    it('should validate workspace name', () => {
      expect(validateWorkspaceName('Test Workspace').isValid).toBe(true);
      expect(validateWorkspaceName('').isValid).toBe(false);
      expect(validateWorkspaceName('a'.repeat(101)).isValid).toBe(false);
    });

    it('should validate slug format', () => {
      expect(validateSlug('test-workspace').isValid).toBe(true);
      expect(validateSlug('test123').isValid).toBe(true);
      expect(validateSlug('Test-Workspace').isValid).toBe(false); // uppercase
      expect(validateSlug('test workspace').isValid).toBe(false); // spaces
      expect(validateSlug('test_workspace').isValid).toBe(false); // underscore
      expect(validateSlug('').isValid).toBe(false); // empty
    });
  });

  describe('Member Limit Checks', () => {
    it('should check if workspace can accept new members', () => {
      const canAddMember = (workspace) => {
        return workspace.members.length < workspace.settings.maxMembers;
      };

      const workspace1 = {
        members: new Array(49).fill({}),
        settings: { maxMembers: 50 }
      };
      expect(canAddMember(workspace1)).toBe(true);

      const workspace2 = {
        members: new Array(50).fill({}),
        settings: { maxMembers: 50 }
      };
      expect(canAddMember(workspace2)).toBe(false);
    });
  });

  describe('Invite Code Validation', () => {
    it('should check if invite code is expired', () => {
      const isInviteCodeExpired = (expiresAt) => {
        if (!expiresAt) return false;
        return new Date(expiresAt) < new Date();
      };

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);
      expect(isInviteCodeExpired(futureDate)).toBe(false);

      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 7);
      expect(isInviteCodeExpired(pastDate)).toBe(true);

      expect(isInviteCodeExpired(null)).toBe(false);
    });
  });

  describe('Role Validation', () => {
    it('should validate member roles', () => {
      const isValidRole = (role) => {
        return ['owner', 'admin', 'member'].includes(role);
      };

      expect(isValidRole('owner')).toBe(true);
      expect(isValidRole('admin')).toBe(true);
      expect(isValidRole('member')).toBe(true);
      expect(isValidRole('invalid')).toBe(false);
      expect(isValidRole('moderator')).toBe(false);
    });
  });
});
