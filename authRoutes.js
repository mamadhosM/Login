



const express = require('express');
const authController = require('../Controllers/authController');
const upload = require('../middleware/multer');
const { 
  validateSignup, 
  validateQuickSignup,
  validateLogin, 
  validateEmailVerification,
  validateResendEmailVerification,
  validatePasswordReset,
  validatePasswordResetConfirm,
  validateChangePassword,
  validateEmail,
  validateUsername,
} = require('../middleware/validation');
const { 
  loginLimiter, 
  signupLimiter, 
  emailVerificationLimiter,
  passwordResetLimiter 
} = require('../middleware/security');
const { protect } = require('../middleware/auth');
const { checkIPBan, logSuspiciousActivity } = require('../middleware/ipBanning');

const router = express.Router();

// =======================
// PUBLIC ROUTES
// =======================

// Signup with photo upload
router.post('/signup', 
  checkIPBan, 
  signupLimiter,
  upload.single('photo'),
  validateSignup, 
  authController.signup
);

// Quick Signup - فقط ایمیل/شماره، پسورد و سؤالات
router.post('/quick-signup', 
  checkIPBan,
  signupLimiter,
  validateQuickSignup,
  authController.quickSignup
);

router.post('/check-username',
  validateUsername,
  authController.checkUsername);

router.post('/check-email',
  validateEmail,
  authController.checkEmail);

// OAuth Google Sign In
router.post('/oauth/google', authController.googleSignIn);

// Login
router.post('/login', 
  checkIPBan, 
  loginLimiter, 
  validateLogin, 
  logSuspiciousActivity, 
  authController.login
);

// Email Verification with link (GET request with token in query)
router.get('/verify-email', 
  authController.verifyEmail
);

// Resend Email Verification
router.post('/resend-email-verification',
  checkIPBan,
  emailVerificationLimiter,
  validateResendEmailVerification,
  authController.resendEmailVerification
);

// Password Recovery - Request code
router.post('/forgot-password', 
  passwordResetLimiter, 
  authController.forgotPassword
);

router.post('/resend-forgot-password-code',
  passwordResetLimiter,
  authController.resendForgotPasswordCode); 


// Verify forgot password code and get security questions
router.post('/verify-forgot-password-code',
  passwordResetLimiter,
  authController.verifyForgotPasswordCode
);

// Verify security answers and get password hint
router.post('/verify-security-answers',
  passwordResetLimiter,
  authController.verifySecurityAnswers
);

// Reset password after verification
router.post('/reset-password', 
  passwordResetLimiter,
  validatePasswordResetConfirm,
  authController.resetPassword
);

// Session
router.post('/logout', authController.logout);

// =======================
// PROTECTED ROUTES
// =======================

// Apply authentication to all routes below
router.use(protect);

// User Profile
router.get('/me', authController.getMe);
router.patch('/update-me', authController.updateMe);

// Complete Profile (بعد از quick signup)
router.patch('/complete-profile',
  upload.single('photo'),
  authController.completeProfile
);

// Password Management
router.patch('/update-password', 
  validateChangePassword, 
  authController.updatePassword
);

module.exports = router;