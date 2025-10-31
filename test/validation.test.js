const { 
  isValidEmail, 
  isValidPassword, 
  isValidUsername, 
  isValidName,
  validateRegistration,
  validateLogin 
} = require('../utils/validation');

describe('Validation Utilities', () => {
  describe('isValidEmail', () => {
    it('should validate correct email formats', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('test123@example.org')).toBe(true);
    });

    it('should reject invalid email formats', () => {
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test.example.com')).toBe(false);
      expect(isValidEmail('')).toBe(false);
      expect(isValidEmail('test+tag@example.org')).toBe(false); // + not supported by current regex
    });
  });

  describe('isValidPassword', () => {
    it('should validate passwords with minimum length', () => {
      expect(isValidPassword('password123')).toBe(true);
      expect(isValidPassword('123456')).toBe(true);
      expect(isValidPassword('abcdef')).toBe(true);
    });

    it('should reject passwords that are too short', () => {
      expect(isValidPassword('12345')).toBe(false);
      expect(isValidPassword('abc')).toBe(false);
      expect(isValidPassword('')).toBeFalsy();
      expect(isValidPassword(null)).toBeFalsy();
      expect(isValidPassword(undefined)).toBeFalsy();
    });
  });

  describe('isValidUsername', () => {
    it('should validate correct usernames', () => {
      expect(isValidUsername('testuser')).toBe(true);
      expect(isValidUsername('user123')).toBe(true);
      expect(isValidUsername('test_user')).toBe(true);
      expect(isValidUsername('a'.repeat(30))).toBe(true); // 30 chars
    });

    it('should reject invalid usernames', () => {
      expect(isValidUsername('ab')).toBe(false); // Too short
      expect(isValidUsername('a'.repeat(31))).toBe(false); // Too long
      expect(isValidUsername('test-user')).toBe(false); // Contains hyphen
      expect(isValidUsername('test user')).toBe(false); // Contains space
      expect(isValidUsername('test@user')).toBe(false); // Contains special char
      expect(isValidUsername('')).toBe(false);
    });
  });

  describe('isValidName', () => {
    it('should validate correct names', () => {
      expect(isValidName('John')).toBe(true);
      expect(isValidName('Mary Jane')).toBe(true);
      expect(isValidName("O'Connor")).toBe(true);
      expect(isValidName('Jean-Pierre')).toBe(true);
      expect(isValidName('a'.repeat(50))).toBe(true); // 50 chars
    });

    it('should reject invalid names', () => {
      expect(isValidName('')).toBe(false);
      expect(isValidName('a'.repeat(51))).toBe(false); // Too long
      expect(isValidName('John123')).toBe(false); // Contains numbers
      expect(isValidName('John@')).toBe(false); // Contains special chars
    });
  });

  describe('validateRegistration', () => {
    const validData = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User'
    };

    it('should validate complete registration data', () => {
      const result = validateRegistration(validData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should require all fields', () => {
      const result = validateRegistration({});
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Username is required');
      expect(result.errors).toContain('Email is required');
      expect(result.errors).toContain('Password is required');
      expect(result.errors).toContain('First name is required');
      expect(result.errors).toContain('Last name is required');
    });

    it('should validate email format', () => {
      const result = validateRegistration({
        ...validData,
        email: 'invalid-email'
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Please enter a valid email address');
    });

    it('should validate password length', () => {
      const result = validateRegistration({
        ...validData,
        password: '123'
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 6 characters long');
    });

    it('should validate username format', () => {
      const result = validateRegistration({
        ...validData,
        username: 'ab'
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Username must be 3-30 characters and contain only letters, numbers, and underscores');
    });
  });

  describe('validateLogin', () => {
    const validData = {
      email: 'test@example.com',
      password: 'password123'
    };

    it('should validate complete login data', () => {
      const result = validateLogin(validData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should require email and password', () => {
      const result = validateLogin({});
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Email is required');
      expect(result.errors).toContain('Password is required');
    });

    it('should validate email format', () => {
      const result = validateLogin({
        ...validData,
        email: 'invalid-email'
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Please enter a valid email address');
    });
  });
});
