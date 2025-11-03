const crypto = require("crypto");
const User = require("../Models/User");
const IPBan = require("../Models/IPBan");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const emailService = require("../services/emailService");
const smsService = require("../services/smsService");
const { createSendToken } = require("../middleware/auth");
const {
  getClientIP,
  recordFailedAttempt,
  resetFailedAttempts,
} = require("../middleware/ipBanning");

const { Stats } = require("fs");
const multer = require("multer");
const { OAuth2Client } = require("google-auth-library");

// Google OAuth Client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ============================================
// SIGNUP & OAUTH
// ============================================

/**
 * Normal Signup - Full registration with all fields
 */
const signup = catchAsync(async (req, res, next) => {
  let {
    name,
    username,
    email,
    password,
    passwordConfirm,
    termsAccepted,
    securityQuestions,
    birthDate,
    phone,
  } = req.body;

  // Parse security questions if it's a JSON string
  if (typeof securityQuestions === 'string') {
    try {
      securityQuestions = JSON.parse(securityQuestions);
    } catch (e) {
      return next(new AppError("Security questions format is invalid.", 400));
    }
  }

  if (!name || !username || !email || !password || !passwordConfirm) {
    return next(new AppError("Fill in all fields.", 400));
  }

  if (password !== passwordConfirm) {
    return next(new AppError("password and confirmpassword not match.", 400));
  }

  const existingUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existingUser) {
    if (existingUser.email === email) {
      return next(new AppError("This email has been used.", 400));
    }
    if (existingUser.username === username) {
      return next(new AppError("This username has been used", 400));
    }
  }

  // Handle photo upload - use uploaded photo or default
  const photo = req.file ? req.file.filename : 'default.jpg';

  const newUser = new User({
    name,
    username,
    email,
    password,
    passwordConfirm,
    termsAccepted,
    photo,
    birthDate: birthDate || undefined,
    phone: phone || undefined,
  });

  if (Array.isArray(securityQuestions) && securityQuestions.length === 3) {
    newUser.setSecurityQuestions(securityQuestions);
  }

  // Create verification token and send via email
  const verificationToken = newUser.createEmailVerificationToken();
  await newUser.save({ validateBeforeSave: false });

  try {
    await emailService.sendEmailVerification(newUser, verificationToken);
  } catch (error) {
    await User.findByIdAndDelete(newUser._id);
    return next(
      new AppError("Error sending activation email. Please try again.", 500)
    );
  }

  res.status(201).json({
    status: "success",
    message: "Registration was successful. Please check your email for verification code.",
    data: {
      user: {
        id: newUser._id,
        name: newUser.name,
        username: newUser.username,
        email: newUser.email,
        isActive: newUser.isActive,
        role: newUser.role,
        photo: newUser.photo,
      },
    },
  });
});

/**
 * Quick Signup - Minimal registration with email/phone, password, security questions
 */
const quickSignup = catchAsync(async (req, res, next) => {
  let { email, phone, password, securityQuestions } = req.body;

  // Parse security questions if it's a JSON string
  if (typeof securityQuestions === 'string') {
    try {
      securityQuestions = JSON.parse(securityQuestions);
    } catch (e) {
      return next(new AppError("Security questions format is invalid.", 400));
    }
  }

  if (!email && !phone) {
    return next(new AppError("Email or phone number is required.", 400));
  }

  if (!password) {
    return next(new AppError("Password is required.", 400));
  }

  if (!Array.isArray(securityQuestions) || securityQuestions.length !== 3) {
    return next(new AppError("Three security questions are required.", 400));
  }

  // Validate each security question has question and answer
  for (let i = 0; i < securityQuestions.length; i++) {
    if (!securityQuestions[i].question || !securityQuestions[i].answer) {
      return next(new AppError(`Security question ${i + 1} must have both question and answer.`, 400));
    }
  }

  const existingUser = await User.findOne({
    $or: email ? [{ email }] : [{ phone }],
  });

  if (existingUser) {
    const field = existingUser.email ? 'email' : 'phone';
    return next(new AppError(`This ${field} is already in use.`, 400));
  }

  // Generate unique username
  const username = email 
    ? email.split('@')[0] + Math.floor(Date.now() / 1000)
    : 'user' + Math.floor(Date.now() / 1000);

  const newUser = new User({
    email: email || undefined,
    phone: phone || undefined,
    password: password,
    passwordConfirm: password, // Set passwordConfirm for quick signup
    username,
    name: 'کاربر جدید',
    isProfileCompleted: false,
    termsAccepted: true,
  });

  // Set security questions
  newUser.setSecurityQuestions(securityQuestions);

  // Create verification token and send via email (only if email exists)
  let verificationToken;
  if (email) {
    verificationToken = newUser.createEmailVerificationToken();
  }
  
  await newUser.save({ validateBeforeSave: false });

  // Send verification email only if email exists
  if (email && verificationToken) {
    try {
      await emailService.sendEmailVerification(newUser, verificationToken);
    } catch (error) {
      await User.findByIdAndDelete(newUser._id);
      return next(new AppError("Error sending activation email.", 500));
    }
  }

  res.status(201).json({
    status: "success",
    message: email 
      ? "Registration successful. Please check your email and click the activation button."
      : "Registration successful. Please complete your profile.",
    data: {
      userId: newUser._id,
      isActive: false,
      isProfileCompleted: false,
      email: newUser.email || null,
      phone: newUser.phone || null,
    },
  });
});

/**
 * Google OAuth Sign In
 */
const googleSignIn = catchAsync(async (req, res, next) => {
  const { token } = req.body;

  if (!token) {
    return next(new AppError("Google token is required.", 400));
  }

  // Verify Google token
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (error) {
    return next(new AppError("Invalid Google token.", 401));
  }

  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;

  // Check if user exists with this Google ID
  let user = await User.findOne({ googleId }).select("+email +securitySalt");

  if (user) {
    // User exists, just log them in
    if (!user.isActive) {
      user.isActive = true;
      await user.save({ validateBeforeSave: false });
    }
    
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    return createSendToken(user, 200, res);
  }

  // Check if user exists with this email
  user = await User.findOne({ email }).select("+email +securitySalt");

  if (user) {
    // User exists but registered with email, link Google account
    user.googleId = googleId;
    user.googleEmail = email;
    
    if (!user.photo || user.photo === "default.jpg") {
      user.photo = picture;
    }
    
    user.isActive = true;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    
    return createSendToken(user, 200, res);
  }

  // New user, create account
  user = await User.create({
    googleId,
    googleEmail: email,
    email,
    name: name || "Google User",
    photo: picture || "default.jpg",
    isActive: true,
    lastLogin: new Date(),
    isProfileCompleted: true,
  });

  createSendToken(user, 201, res);
});

// ============================================
// AUTHENTICATION
// ============================================

// check username
const checkUsername = catchAsync(async (req, res, next) => {
  const { username } = req.body;

  if (!username) {
    return next(new AppError("Username is required.", 400));
  }

  const existingUser = await User.findOne({ username });

  if (existingUser) {
    return res.status(200).json({
      status: "fail",
      message: "This username has been used.",
      exists: true,
    });
  }

  res.status(200).json({
    status: "success",
    message: "This username is available.",
    exists: false,
  });
});


// check email
const checkEmail = catchAsync(async (req, res, next) => {
  const {email} = req.body;

    if (!email) {
    return next(new AppError("Email is required.", 400));
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(200).json({
      status: "fail",
      message: "This email has been used.",
      exists: true,
    });
  }

  res.status(200).json({
    status: "success",
    message: "This email is available.",
    exists: false,
  });

})




// login user
const login = catchAsync(async (req, res, next) => {
  const { email, username, password } = req.body;
  const clientIP = getClientIP(req);

  if ((!email && !username) || !password) {
    return next(new AppError("Please enter your email/username and password.", 400));
  }

  const user = await User.findOne({
    $or: [
      { email: email?.toLowerCase() || "" }, 
      { username: username?.toLowerCase() || "" }
    ]
  }).select("+password +failedLoginAttempts +lockUntil +securitySalt +isActive");

  if (!user) {
    await recordFailedAttempt(req, res, next);
    // res.('The username/email or password is incorrect.');
    return next(new AppError("The username/email or password is incorrect.", 401));
  }

  if (user.isAccountLocked) {
    const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
    return next(
      new AppError(
        `Your account has been temporarily locked. Please try again after ${lockTimeRemaining} minutes.`,
        423
      )
    );
  }

  if (!user.isActive) {
    return next(
      new AppError("Your account is not active. Please activate your account first.", 401)
    );
  }

  if (!(await user.correctPassword(password))) {
    await user.incLoginAttempts();
    await recordFailedAttempt(req, res, next);

    const updatedUser = await User.findById(user._id);
    if (updatedUser && updatedUser.isAccountLocked) {
      try {
        await emailService.sendAccountLockedNotification(
          updatedUser,
          "The number of failed attempts exceeded the allowed limit."
        );
      } catch (e) {
      }
    }

    return next(new AppError("The username/email or password is incorrect.", 401));
  }

  await user.resetLoginAttempts();
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  await resetFailedAttempts(req, res, next);

  createSendToken(user, 200, res);
});






// password hint and 3 question
const getPasswordHint = catchAsync(async (req, res, next) => {
  const { email, answers } = req.body;

  if (!email || !Array.isArray(answers) || answers.length !== 3) {
    return next(new AppError("Email and three responses are required.", 400));
  }

  const user = await User.findOne({ email }).select(
    "+securityQuestions +securitySalt +passwordLastThree"
  );
  if (!user) {
    return next(new AppError("No user with this email was found.", 404));
  }

  if (!user.securityQuestions || user.securityQuestions.length !== 3) {
    return next(
      new AppError("Security questions have not been set for this user.", 400)
    );
  }

  const valid = user.verifySecurityAnswers(answers);
  if (!valid) {
    return next(new AppError("The answers are not correct.", 401));
  }

  res.status(200).json({
    status: "success",
    data: {
      hint: user.passwordLastThree,
    },
  });
});





// verify the account with email using token (link)
const verifyEmail = catchAsync(async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).send(`
      <html dir="rtl">
        <head>
          <title>خطا</title>
          <style>
            body { font-family: Tahoma; text-align: center; padding: 50px; }
            .error { color: red; }
          </style>
        </head>
        <body>
          <h1 class="error">لینک تأیید نامعتبر است</h1>
          <p>لطفا لینک صحیح را از ایمیل خود کپی کنید.</p>
        </body>
      </html>
    `);
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).send(`
      <html dir="rtl">
        <head>
          <title>خطا</title>
          <style>
            body { font-family: Tahoma; text-align: center; padding: 50px; }
            .error { color: red; }
          </style>
        </head>
        <body>
          <h1 class="error">لینک تأیید نامعتبر یا منقضی شده است</h1>
          <p>لطفا ایمیل فعالسازی جدید درخواست کنید.</p>
        </body>
      </html>
    `);
  }

  // Activate the account
  await user.activateAccount();

  return res.status(200).send(`
    <html dir="rtl">
      <head>
        <title>فعالسازی موفق</title>
        <style>
          body { font-family: Tahoma; text-align: center; padding: 50px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; }
          .success-box { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); max-width: 500px; }
          .success { color: #27ae60; font-size: 24px; margin-bottom: 20px; }
          .btn { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; border-radius: 5px; text-decoration: none; display: inline-block; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="success-box">
          <div class="success">✅ حساب کاربری شما با موفقیت فعال شد!</div>
          <p>حالا می‌توانید وارد حساب خود شوید.</p>
          <a href="/login.html" class="btn">ورود به حساب</a>
        </div>
      </body>
    </html>
  `);
});

// Resend email verification
const resendEmailVerification = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new AppError("Email is required.", 400));
  }

  const user = await User.findOne({ email }).select("+emailVerificationToken +emailVerificationExpires");

  if (!user) {
    return next(new AppError("No user found with this email.", 404));
  }

  if (user.isActive) {
    return next(new AppError("Your account is already activated.", 400));
  }

  // Check if there's an existing token that hasn't expired yet
  // We'll allow resending even if token exists (more user-friendly)
  
  // Create new verification token
  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  try {
    await emailService.sendEmailVerification(user, verificationToken);
  } catch (error) {
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError("Error sending verification email. Please try again.", 500));
  }

  res.status(200).json({
    status: "success",
    message: "Verification email has been sent. Please check your email.",
  });
});




// forget password - send 5-digit code
const forgotPassword = catchAsync(async (req, res, next) => {
  const { email, phone } = req.body;

  if (!email && !phone) {
    return next(new AppError("Email or phone number is required.", 400));
  }

  const query = email ? { email } : { phone };
  const user = await User.findOne(query);
  
  if (!user) {
    return next(new AppError("No user found with this email or phone.", 404));
  }

  const code = user.createVerificationCode();
  await user.save({ validateBeforeSave: false });

  try {
    if (user.email) {
      await emailService.sendPasswordReset(user);
    }

    if (user.phone) {
      await smsService.sendPasswordResetCode(user.phone, code);
    }
  } catch (error) {
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new AppError("Error sending verification code. Please try again.", 500));
  }

  res.status(200).json({
    status: "success",
    message: "Verification code has been sent to your email/phone.",
  });
});

// Verify code and show security questions
const verifyForgotPasswordCode = catchAsync(async (req, res, next) => {
  const { email, phone, code } = req.body;

  if (!code) {
    return next(new AppError("Verification code is required.", 400));
  }

  if (!email && !phone) {
    return next(new AppError("Email or phone number is required.", 400));
  }

  const query = email ? { email } : { phone };
  const user = await User.findOne(query).select("+verificationCode +verificationCodeExpires +verificationCodeAttempts +securityQuestions +forgotPasswordSessionToken +forgotPasswordSessionExpires +securityAnswersAttempts");

  if (!user) {
    return next(new AppError("No user found with this email or phone.", 404));
  }

  if (!user.securityQuestions || user.securityQuestions.length !== 3) {
    return next(new AppError("Security questions have not been set for this user.", 400));
  }

  if (!(await user.verifyCode(code))) {
    return next(new AppError("The verification code is invalid, expired, or maximum attempts exceeded.", 400));
  }

  // Create session token for 10 minutes (user has 10 minutes to complete the flow)
  // Reset security answers attempts when starting new session
  user.securityAnswersAttempts = 0;
  const sessionToken = user.createForgotPasswordSessionToken();
  await user.save({ validateBeforeSave: false });

  // Return security questions (without answers) and session token
  const questions = user.securityQuestions.map(q => ({ question: q.question }));

  res.status(200).json({
    status: "success",
    message: "Code verified successfully. You have 10 minutes to complete the process.",
    data: {
      questions,
      sessionToken, // Token to use in next step
      expiresIn: 600, // 10 minutes in seconds
    },
  });
});

// Verify security answers and show last password digit
const verifySecurityAnswers = catchAsync(async (req, res, next) => {
  const { sessionToken, email, phone, answers } = req.body;

  if (!sessionToken) {
    return next(new AppError("Session token is required. Please verify the code first.", 400));
  }

  if (!email && !phone) {
    return next(new AppError("Email or phone number is required.", 400));
  }

  if (!Array.isArray(answers) || answers.length !== 3) {
    return next(new AppError("Three answers are required.", 400));
  }

  const query = email ? { email } : { phone };
  const user = await User.findOne(query).select("+securityQuestions +securitySalt +passwordLastThree +passwordResetToken +forgotPasswordSessionToken +forgotPasswordSessionExpires +securityAnswersAttempts");

  if (!user) {
    return next(new AppError("No user found with this email or phone.", 404));
  }

  // Verify session token (must be verified within 10 minutes)
  if (!user.verifyForgotPasswordSession(sessionToken)) {
    return next(new AppError("Session expired. Please start the forgot password process again.", 401));
  }

  if (!user.securityQuestions || user.securityQuestions.length !== 3) {
    return next(new AppError("Security questions have not been set for this user.", 400));
  }

  // Check if too many failed attempts (max 5 attempts)
  if (user.securityAnswersAttempts >= 5) {
    // Clear session token after too many failed attempts
    user.forgotPasswordSessionToken = undefined;
    user.forgotPasswordSessionExpires = undefined;
    user.securityAnswersAttempts = 0;
    await user.save({ validateBeforeSave: false });
    return next(new AppError("Too many failed attempts. Please start the forgot password process again.", 429));
  }

  const valid = user.verifySecurityAnswers(answers);
  
  // Always create reset token (even if answers are wrong)
  // User might have forgotten security answers but still needs to reset password
  const resetToken = user.createPasswordResetToken();
  
  if (!valid) {
    // Increment failed attempts
    user.securityAnswersAttempts = (user.securityAnswersAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });
    
    // Return reset token but without hint
    return res.status(200).json({
      status: "success",
      message: "Security answers were incorrect, but you can still reset your password.",
      data: {
        resetToken: resetToken, // Token to use for reset password (without hint)
        expiresIn: 600, // 10 minutes in seconds
        hint: null, // No hint if answers are wrong
        attemptsRemaining: 5 - user.securityAnswersAttempts,
      },
    });
  }

  // Answers are correct - reset attempts counter and show hint
  user.securityAnswersAttempts = 0;
  // Clear session token
  user.forgotPasswordSessionToken = undefined;
  user.forgotPasswordSessionExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    status: "success",
    message: "Security answers verified. You can now reset your password.",
    data: {
      hint: user.passwordLastThree, // Show last 3 digits of password
      resetToken: resetToken, // Token to use for reset password
      expiresIn: 600, // 10 minutes in seconds
    },
  });
});

// Reset password after verification
const resetPassword = catchAsync(async (req, res, next) => {
  const { token, newPassword, passwordConfirm } = req.body;

  if (!token || !newPassword || !passwordConfirm) {
    return next(new AppError("Token and new password (with confirm) are required.", 400));
  }

  if (newPassword !== passwordConfirm) {
    return next(new AppError("Password and confirmation do not match.", 400));
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() }
  }).select("+securitySalt");

  if (!user) {
    return next(new AppError("The reset token is invalid or expired. Please try forgot password again.", 400));
  }

  user.password = newPassword;
  user.passwordConfirm = passwordConfirm;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.passwordChangedAt = Date.now();

  await user.save();

  createSendToken(user, 200, res);
});



// Resend forget password code
const resendForgotPasswordCode = catchAsync(async (req, res, next) => {
  const { email, phone } = req.body;

  if (!email && !phone) {
    return next(new AppError("Email or phone number is required.", 400));
  }

  const query = email ? { email } : { phone };
  const user = await User.findOne(query);
  
  if (!user) {
    return next(new AppError("No user found with this email or phone.", 404));
  }

  // Check if there's an existing code and if it's still valid
  if (user.verificationCode && user.verificationCodeExpires > Date.now()) {
    const remainingTime = Math.ceil((user.verificationCodeExpires - Date.now()) / 1000 / 60);
    return next(
      new AppError(
        `A verification code has already been sent. Please wait ${remainingTime} minutes before requesting a new one.`,
        429
      )
    );
  }

  // Generate new code
  const code = user.createVerificationCode();
  await user.save({ validateBeforeSave: false });

  try {
    if (user.email) {
      await emailService.sendPasswordReset(user);
    }

    if (user.phone) {
      await smsService.sendPasswordResetCode(user.phone, code);
    }
  } catch (error) {
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new AppError("Error sending verification code. Please try again.", 500));
  }

  res.status(200).json({
    status: "success",
    message: "New verification code has been sent to your email/phone.",
  });
});

// update password
const updatePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword, newPasswordConfirm } = req.body;

  if (!currentPassword || !newPassword || !newPasswordConfirm) {
    return next(new AppError("Current and new passwords are required.", 400));
  }

  const user = await User.findById(req.user.id).select("+password +securitySalt");
  if (!user) {
    return next(new AppError("User not found.", 404));
  }

  if (!(await user.correctPassword(currentPassword))) {
    return next(new AppError("The current password is incorrect.", 401));
  }

  user.password = newPassword;
  user.passwordConfirm = newPasswordConfirm;
  user.passwordChangedAt = Date.now();
  await user.save();

  createSendToken(user, 200, res);
});





// logout in account
const logout = (req, res) => {
  res.cookie("jwt", "loggedout", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  res.status(200).json({
    status: "success",
    message: "You have successfully logged out",
  });
};

// Get current user information
const getMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) return next(new AppError("User not found.", 404));

  res.status(200).json({
    status: "success",
    data: {
      user,
    },
  });
});


const completeProfile = catchAsync(async (req, res, next) => {
  const { name, username, birthDate } = req.body;
  const photo = req.file ? req.file.filename : undefined;

  const updates = {};
  if (name) updates.name = name;
  if (username) {
    const existingUser = await User.findOne({ username, _id: { $ne: req.user.id } });
    if (existingUser) {
      return next(new AppError("This username is already taken.", 400));
    }
    updates.username = username;
  }
  if (birthDate) updates.birthDate = birthDate;
  if (photo) updates.photo = photo;
  updates.isProfileCompleted = true;

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });

  res.status(200).json({
    status: "success",
    message: "Profile completed successfully.",
    data: {
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        photo: user.photo,
        birthDate: user.birthDate,
        isProfileCompleted: user.isProfileCompleted,
      },
    },
  });
});


// Update user information
const updateMe = catchAsync(async (req, res, next) => {
  const { name, username, email } = req.body;

  if (email && email !== req.user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError("A user with this email already exists.", 400));
    }
  }

  if (username && username !== req.user.username) {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return next(new AppError("This username is already taken.", 400));
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    { name, username, email },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    status: "success",
    data: {
      user: updatedUser,
    },
  });
});

module.exports = {
  signup,
  quickSignup,
  googleSignIn,
  checkUsername,
  checkEmail,
  login,
  verifyEmail,
  resendEmailVerification,
  forgotPassword,
  verifyForgotPasswordCode,
  resendForgotPasswordCode,
  verifySecurityAnswers,
  resetPassword,
  completeProfile,
  updatePassword,
  logout,
  getMe,
  updateMe,
};




