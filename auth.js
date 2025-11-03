const jwt = require('jsonwebtoken');
const User = require('../Models/User');
const AppError = require('../utils/appError');

// Create JWT token
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
  });
};

// Create and send JWT token
const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  
  const cookieOptions = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  };

  res.cookie('jwt', token, cookieOptions);

  // Remove password from output
  user.password = undefined;
  user.passwordLastThree = undefined;

  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user
    }
  });
};

// Protect routes - authentication check
const protect = async (req, res, next) => {
  try {
    // 1) Get token from header or cookie
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please log in first.', 401));
    }

    // 2) Verify token validity
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3) Check if user exists
    const currentUser = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!currentUser) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // 4) Check if password was changed after token was issued
    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return next(new AppError('Password has been changed recently. Please log in again.', 401));
    }

    // 5) Check if account is active
    if (!currentUser.isActive) {
      return next(new AppError('Your account is not active. Please activate your account first.', 401));
    }

    // 6) Check if account is locked
    if (currentUser.isAccountLocked) {
      return next(new AppError('Your account is temporarily locked. Please try again in 5 minutes.', 423));
    }

    // Grant access to user data in request
    req.user = currentUser;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token.', 401));
    } else if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired. Please log in again.', 401));
    }
    return next(error);
  }
};

// Restrict access based on roles
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this section.', 403));
    }
    next();
  };
};

// Check admin access
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new AppError('Only administrators can access this section.', 403));
  }
  next();
};

// Check MFA for admin
const requireMFA = (req, res, next) => {
  if (req.user.role === 'admin' && !req.user.mfaVerified) {
    return next(new AppError('Two-factor authentication is required to access this section.', 403));
  }
  next();
};

// Check access to own account or admin
const checkAccountAccess = (req, res, next) => {
  const userId = req.params.id || req.params.userId;
  
  if (req.user.role === 'admin' || req.user._id.toString() === userId) {
    return next();
  }
  
  return next(new AppError('You can only access your own account.', 403));
};

// Middleware to check session
const checkSession = async (req, res, next) => {
  try {
    if (req.cookies.jwt) {
      const decoded = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET);
      const currentUser = await User.findById(decoded.id);
      
      if (currentUser && currentUser.isActive && !currentUser.isAccountLocked) {
        req.user = currentUser;
      }
    }
    next();
  } catch (error) {
    next();
  }
};

// Middleware for logout
const logout = (req, res, next) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
  
  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully'
  });
};

// Check shop manager access
const requireShopManager = (req, res, next) => {
  if (!['admin', 'shop_manager'].includes(req.user.role)) {
    return next(new AppError('Only shop managers can access this section.', 403));
  }
  next();
};

// Check support access
const requireSupport = (req, res, next) => {
  if (!['admin', 'support'].includes(req.user.role)) {
    return next(new AppError('Only support staff can access this section.', 403));
  }
  next();
};

// Check admin or shop manager
const requireAdminOrShopManager = (req, res, next) => {
  if (!['admin', 'shop_manager'].includes(req.user.role)) {
    return next(new AppError('Only administrators or shop managers can access this section.', 403));
  }
  next();
};

// Check admin or support
const requireAdminOrSupport = (req, res, next) => {
  if (!['admin', 'support'].includes(req.user.role)) {
    return next(new AppError('Only administrators or support staff can access this section.', 403));
  }
  next();
};

module.exports = {
  signToken,
  createSendToken,
  protect,
  restrictTo,
  requireAdmin,
  requireMFA,
  checkAccountAccess,
  checkSession,
  logout,
  requireShopManager,
  requireSupport,
  requireAdminOrShopManager,
  requireAdminOrSupport
};