const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    // --- User info ---
    name: {
      type: String,
      default: "New User",
      trim: true,
      maxlength: [50, "Maximum name length is 50 characters"],
      minlength: [2, "Minimum name length is 2 characters"],
    },
    username: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9_]+$/,
        "Username can only contain letters, numbers and _",
      ],
    },
    email: {
      type: String,
      unique: true,
      sparse: true, // Allow multiple null values
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },

    // --- Security ---
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Minimum password length is 8 characters"],
      select: false,
    },
    passwordConfirm: {
      type: String,
      validate: {
        validator: function (el) {
          // If passwordConfirm exists, it must match password
          if (el && this.password) {
            return el === this.password;
          }
          // If it doesn't exist, it's OK
          return true;
        },
        message: "Password and confirmation do not match",
      },
    },
    passwordLastThree: {
      type: String,
      select: false,
      maxlength: 3,
    },
    securitySalt: {
      type: String,
      select: false,
    },

    // --- Security questions ---
    securityQuestions: {
      type: [
        {
          question: { type: String, required: true, trim: true },
          answerHash: { type: String, required: true, select: false },
        },
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: "Exactly 3 security questions must be registered",
      },
    },

    // --- Other fields ---
    passwordChangedAt: Date,
    isActive: { type: Boolean, default: false },
    role: { 
      type: String, 
      enum: ["user", "admin", "shop_manager", "support"], 
      default: "user" 
    },
    googleId: { type: String, sparse: true, select: false },
    googleEmail: { type: String, sparse: true, select: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, select: false },
    isLocked: { type: Boolean, default: false },
    lockReason: { type: String, select: false },
    unlockReason: { type: String, select: false },
    unlockedAt: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    lastLogin: { type: Date, select: false },
    mfaSecret: { type: String, select: false },
    mfaVerified: { type: Boolean, default: false },
    
    // --- New fields ---
    photo: { type: String, default: 'default.jpg' },
    birthDate: { type: Date },
    phone: { type: String, trim: true, unique: true, sparse: true },
    isProfileCompleted: { type: Boolean, default: false }, // Profile completed or not
    
    // --- Verification code fields ---
    verificationCode: { type: String, select: false },
    verificationCodeExpires: { type: Date, select: false },
    verificationCodeAttempts: { type: Number, default: 0, select: false },
    
    // --- Forgot password session token (valid for 10 minutes after code verification) ---
    forgotPasswordSessionToken: { type: String, select: false },
    forgotPasswordSessionExpires: { type: Date, select: false },
    securityAnswersAttempts: { type: Number, default: 0, select: false }, // Number of failed attempts for security answers
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// --- Virtuals ---
userSchema.virtual("isAccountLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// --- Pre-save validation: at least email or phone or googleId required ---
userSchema.pre('save', function(next) {
  // Skip validation for Google OAuth users without email/phone
  if (this.isNew && this.googleId) {
    return next();
  }
  if (!this.email && !this.phone) {
    return next(new Error('At least email or phone number is required'));
  }
  next();
});

// --- Hash password before save ---
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  if (!this.securitySalt) {
    this.securitySalt = crypto.randomBytes(16).toString("hex");
  }

  this.passwordLastThree = this.password.slice(-3);

  // hash password with per-user salt
  this.password = crypto
    .createHmac("sha256", this.securitySalt)
    .update(this.password)
    .digest("hex");

  this.passwordConfirm = undefined;
  next();
});

// --- Password changed timestamp ---
userSchema.pre("save", function (next) {
  if (!this.isModified("password") || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// --- Compare password ---
userSchema.methods.correctPassword = async function (candidatePassword) {
  const hashedCandidate = crypto
    .createHmac("sha256", this.securitySalt)
    .update(candidatePassword)
    .digest("hex");
  return hashedCandidate === this.password;
};

// --- Check password change after JWT ---
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(
      this.passwordChangedAt.getTime() / 1000,
      10
    );
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// --- Email verification token ---
userSchema.methods.createEmailVerificationToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.emailVerificationToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
  // Infinite time (for now)
  this.emailVerificationExpires = Date.now() + 100 * 365 * 24 * 60 * 60 * 1000; // 100 years
  return token;
};

// --- Password reset token ---
userSchema.methods.createPasswordResetToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  return token;
};

// --- Forgot password session token (for maintaining session after code verification) ---
userSchema.methods.createForgotPasswordSessionToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.forgotPasswordSessionToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
  this.forgotPasswordSessionExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  return token;
};

userSchema.methods.verifyForgotPasswordSession = function (token) {
  if (!this.forgotPasswordSessionToken || !this.forgotPasswordSessionExpires) {
    return false;
  }
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  return (
    this.forgotPasswordSessionToken === hashedToken &&
    this.forgotPasswordSessionExpires > Date.now()
  );
};

// --- Verification code (5-digit) ---
userSchema.methods.createVerificationCode = function () {
  const code = Math.floor(10000 + Math.random() * 90000).toString(); // 10000-99999
  this.verificationCode = code;
  this.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  this.verificationCodeAttempts = 0;
  return code;
};

userSchema.methods.verifyCode = async function (code) {
  if (!this.verificationCode || !this.verificationCodeExpires) {
    return false;
  }
  if (this.verificationCodeExpires < Date.now()) {
    return false;
  }
  if (this.verificationCodeAttempts >= 5) {
    return false;
  }
  if (this.verificationCode === code) {
    this.verificationCode = undefined;
    this.verificationCodeExpires = undefined;
    this.verificationCodeAttempts = 0;
    await this.save({ validateBeforeSave: false });
    return true;
  }
  this.verificationCodeAttempts += 1;
  await this.save({ validateBeforeSave: false });
  return false;
};

// --- Security questions ---
userSchema.methods.setSecurityQuestions = function (questions) {
  if (!Array.isArray(questions) || questions.length !== 3) return;
  if (!this.securitySalt) {
    this.securitySalt = crypto.randomBytes(16).toString("hex");
  }
  this.securityQuestions = questions.map((q) => {
    const ans = (q.answer || "").toString().trim().toLowerCase();
    const hash = crypto
      .createHmac("sha256", this.securitySalt)
      .update(ans)
      .digest("hex");
    return { question: q.question.trim(), answerHash: hash };
  });
};

userSchema.methods.verifySecurityAnswers = function (answers) {
  if (!Array.isArray(answers) || answers.length !== 3) return false;
  if (!this.securityQuestions || this.securityQuestions.length !== 3)
    return false;
  return this.securityQuestions.every((q, i) => {
    const given = (answers[i] || "").toString().trim().toLowerCase();
    const givenHash = crypto
      .createHmac("sha256", this.securitySalt)
      .update(given)
      .digest("hex");
    return q.answerHash === givenHash;
  });
};

// --- Account lock/unlock methods ---
userSchema.methods.incLoginAttempts = function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { failedLoginAttempts: 1 },
    });
  }

  const updates = { $inc: { failedLoginAttempts: 1 } };

  if (this.failedLoginAttempts + 1 >= 4 && !this.isAccountLocked) {
    updates.$set = {
      lockUntil: Date.now() + 5 * 60 * 1000,
      isLocked: true,
      lockReason: "Excessive failed login attempts",
    };
  }

  return this.updateOne(updates);
};

userSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({
    $unset: {
      lockUntil: 1,
      failedLoginAttempts: 1,
      isLocked: 1,
      lockReason: 1,
    },
  });
};

userSchema.methods.activateAccount = function () {
  return this.updateOne({
    $set: { isActive: true, lastLogin: new Date() },
    $unset: { emailVerificationToken: 1, emailVerificationExpires: 1 },
  });
};

userSchema.methods.unlockAccount = function (reason) {
  return this.updateOne({
    $unset: {
      lockUntil: 1,
      failedLoginAttempts: 1,
      isLocked: 1,
      lockReason: 1,
    },
    $set: {
      unlockReason: reason || "Opened by admin",
      unlockedAt: new Date(),
    },
  });
};

const User = mongoose.model("User", userSchema);
module.exports = User;