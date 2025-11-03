const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const compression = require('compression');

// Rate limiting for API
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      status: 'error',
      message
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        status: 'error',
        message,
        retryAfter: Math.round(windowMs / 1000)
      });
    }
  });
};

// Rate limiting for login (5 attempts in 15 minutes)
const loginLimiter = createRateLimit(
  // 15 * 60 * 1000, // 15 minutes
  // 5, // 5 attempts
  // 'Too many login attempts. Please wait 15 minutes.'
);

// Rate limiting for signup (3 attempts per hour)
const signupLimiter = createRateLimit(
  // 60 * 60 * 1000, // 1 hour
  // 3, // 3 attempts
  // 'Too many signup attempts. Please wait 1 hour.'
);

// Rate limiting for email verification (10 attempts per hour)
const emailVerificationLimiter = createRateLimit(
  // 60 * 60 * 1000, // 1 hour
  // 10, // 10 attempts
  // 'Too many email verification attempts. Please wait 1 hour.'
);

// Rate limiting for password reset (3 attempts per hour)
const passwordResetLimiter = createRateLimit(
  // 60 * 60 * 1000, // 1 hour
  // 3, // 3 attempts
  // 'Too many password reset attempts. Please wait 1 hour.'
);

// General rate limiting for API
const generalLimiter = createRateLimit(
  // 15 * 60 * 1000, // 15 minutes
  // 100, // 100 requests
  // 'Too many requests. Please wait 15 minutes.'
);

// Helmet settings for security
const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      manifestSrc: ["'self'"],
      workerSrc: ["'self'"],
      childSrc: ["'self'"],
      formAction: ["'self'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false
};

// Middleware for security
const securityMiddleware = (app) => {
  // Compression for response size reduction
  app.use(compression());

  // Helmet for security headers
  app.use(helmet(helmetOptions));

  // General rate limiting
  app.use('/api', generalLimiter);

  // Protection against NoSQL injection
  app.use(mongoSanitize());

  // Protection against XSS
  app.use(xss());

  // Protection against parameter pollution
  app.use(hpp());

  // CORS settings
  app.use((req, res, next) => {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');
    const origin = req.headers.origin;
    
    if (allowedOrigins.includes(origin)) {
      res.header('Access-Control-Allow-Origin', origin);
    }
    
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Max-Age', '86400');
    
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  });
};

module.exports = {
  loginLimiter,
  signupLimiter,
  emailVerificationLimiter,
  passwordResetLimiter,
  generalLimiter,
  securityMiddleware
};