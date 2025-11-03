const { body, validationResult } = require('express-validator');

// Middleware to handle validation results
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => error.msg);
    return res.status(400).json({
      status: 'error',
      message: 'The provided data is invalid',
      errors: errorMessages
    });
  }
  next();
};

// Validation for signup
const validateSignup = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[\u0600-\u06FFa-zA-Z\s]+$/)
    .withMessage('Name may only contain Persian or English letters and spaces'),
    
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username may only contain letters, numbers and underscore')
    .toLowerCase(),
    
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),
    
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number and one special character'),
    
  body('passwordConfirm')
    .notEmpty()
    .withMessage('Password confirmation is required')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Password and confirmation do not match');
      }
      return true;
    }),
    
  body('termsAccepted')
    .custom((value) => {
      if (value !== 'true' && value !== true) {
        throw new Error('You must accept the terms and conditions');
      }
      return true;
    })
    .withMessage('You must accept the terms and conditions'),

  // security questions: array of 3 items {question, answer}
  body('securityQuestions')
    .isArray({ min: 3, max: 3 })
    .withMessage('Exactly 3 security questions must be provided'),
  body('securityQuestions.*.question')
    .trim()
    .notEmpty()
    .withMessage('Security question text is required')
    .isLength({ min: 5, max: 200 })
    .withMessage('Security question text length is invalid'),
  body('securityQuestions.*.answer')
    .trim()
    .notEmpty()
    .withMessage('Security question answer is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Security question answer length is invalid'),

  body('birthDate')
    .optional()
    .isISO8601()
    .withMessage('Birth date must be a valid date'),

  body('phone')
    .optional()
    .trim()
    .matches(/^[0-9]+$/)
    .withMessage('Phone number may only contain digits'),
    
  handleValidationErrors
];

// Validation for login
const validateLogin = [
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),

  body('username')
    .optional()
    .trim()
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username may only contain letters, numbers and underscore')
    .toLowerCase(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  body().custom((body) => {
    if (!body.email && !body.username) {
      throw new Error('Either email or username must be provided');
    }
    return true;
  }),

  handleValidationErrors
];

// Validation for Username
const validateUsername = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username may only contain letters, numbers and underscore')
    .toLowerCase(),

  handleValidationErrors,
];

// Validation for Email
const validateEmail = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),

  handleValidationErrors,
];

// Validation for email verification
const validateEmailVerification = [
  body('token')
    .notEmpty()
    .withMessage('Activation token is required')
    .isLength({ min: 64, max: 64 })
    .withMessage('Activation token is invalid'),
    
  handleValidationErrors
];

// Validation for password reset request
const validatePasswordReset = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),
    
  handleValidationErrors
];

// Validation for password reset confirmation
const validatePasswordResetConfirm = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required')
    .isLength({ min: 64, max: 64 })
    .withMessage('Reset token is invalid'),
    
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number and one special character'),
    
  body('passwordConfirm')
    .notEmpty()
    .withMessage('Password confirmation is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password and confirmation do not match');
      }
      return true;
    }),
    
  handleValidationErrors
];

// Validation for changing password
const validateChangePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
    
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number and one special character'),
    
  body('newPasswordConfirm')
    .notEmpty()
    .withMessage('New password confirmation is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password and confirmation do not match');
      }
      return true;
    }),
    
  handleValidationErrors
];

// Validation for quick signup
const validateQuickSignup = [
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),

  body('phone')
    .optional()
    .trim()
    .matches(/^[0-9]+$/)
    .withMessage('Phone number may only contain digits'),

  body().custom((body) => {
    if (!body.email && !body.phone) {
      throw new Error('Either email or phone number must be provided');
    }
    return true;
  }),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number and one special character'),

  // security questions: array of 3 items {question, answer}
  body('securityQuestions')
    .isArray({ min: 3, max: 3 })
    .withMessage('Exactly 3 security questions must be provided'),
  body('securityQuestions.*.question')
    .trim()
    .notEmpty()
    .withMessage('Security question text is required')
    .isLength({ min: 5, max: 200 })
    .withMessage('Security question text length is invalid'),
  body('securityQuestions.*.answer')
    .trim()
    .notEmpty()
    .withMessage('Security question answer is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Security question answer length is invalid'),
    
  handleValidationErrors
];

// Validation for resend email verification
const validateResendEmailVerification = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),
    
  handleValidationErrors
];

// Validation for admin login
const validateAdminLogin = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Admin username is required'),
    
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
    
  body('mfaCode')
    .optional()
    .isLength({ min: 6, max: 6 })
    .withMessage('MFA code must be 6 digits')
    .isNumeric()
    .withMessage('MFA code must be numeric'),
    
  handleValidationErrors
];

module.exports = {
  validateSignup,
  validateQuickSignup,
  validateEmail,
  validateUsername,
  validateLogin,
  validateEmailVerification,
  validateResendEmailVerification,
  validatePasswordReset,
  validatePasswordResetConfirm,
  validateChangePassword,
  validateAdminLogin,
  handleValidationErrors
};
