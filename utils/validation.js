// Email validation
const isValidEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

// Password validation
const isValidPassword = (password) => {
  // At least 6 characters
  return password && password.length >= 6;
};

// Username validation
const isValidUsername = (username) => {
  // 3-30 characters, alphanumeric and underscores only
  const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
  return usernameRegex.test(username);
};

// Name validation
const isValidName = (name) => {
  // 1-50 characters, letters, spaces, hyphens, apostrophes
  const nameRegex = /^[a-zA-Z\s\-']{1,50}$/;
  return nameRegex.test(name);
};

// Validate registration data
const validateRegistration = (data) => {
  const errors = [];
  
  if (!data.username) {
    errors.push('Username is required');
  } else if (!isValidUsername(data.username)) {
    errors.push('Username must be 3-30 characters and contain only letters, numbers, and underscores');
  }
  
  if (!data.email) {
    errors.push('Email is required');
  } else if (!isValidEmail(data.email)) {
    errors.push('Please enter a valid email address');
  }
  
  if (!data.password) {
    errors.push('Password is required');
  } else if (!isValidPassword(data.password)) {
    errors.push('Password must be at least 6 characters long');
  }
  
  if (!data.firstName) {
    errors.push('First name is required');
  } else if (!isValidName(data.firstName)) {
    errors.push('First name must be 1-50 characters and contain only letters, spaces, hyphens, and apostrophes');
  }
  
  if (!data.lastName) {
    errors.push('Last name is required');
  } else if (!isValidName(data.lastName)) {
    errors.push('Last name must be 1-50 characters and contain only letters, spaces, hyphens, and apostrophes');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Validate login data
const validateLogin = (data) => {
  const errors = [];
  
  if (!data.email) {
    errors.push('Email is required');
  } else if (!isValidEmail(data.email)) {
    errors.push('Please enter a valid email address');
  }
  
  if (!data.password) {
    errors.push('Password is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidUsername,
  isValidName,
  validateRegistration,
  validateLogin
};
