const IPBan = require('../Models/IPBan');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

/**
 * Extract real client IP from request
 */
const getClientIP = (req) => {
  return req.ip || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.headers['x-real-ip'] ||
         '127.0.0.1';
};

/**
 * Check if IP is banned
 */
const checkIPBan = catchAsync(async (req, res, next) => {
  const clientIP = getClientIP(req);
  
  // Find IP in database
  let ipBan = await IPBan.findByIP(clientIP);
  
  if (ipBan) {
    // Check ban expiration
    await ipBan.checkBanExpiry();
    
    // If IP is still banned
    if (ipBan.isCurrentlyBanned) {
      const remainingTime = ipBan.banTimeRemaining;
      let message = 'Your IP address has been blocked.';
      
      if (remainingTime) {
        const hours = Math.floor(remainingTime / (1000 * 60 * 60));
        const minutes = Math.floor((remainingTime % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hours > 0) {
          message += ` Time remaining: ${hours} hours and ${minutes} minutes`;
        } else {
          message += ` Time remaining: ${minutes} minutes`;
        }
      } else {
        message += ' This is a permanent ban.';
      }
      
      return next(new AppError(message, 403));
    }
  }
  
  // Add IP to request for use in controllers
  req.clientIP = clientIP;
  req.ipBan = ipBan;
  
  next();
});

/**
 * Record failed attempt for IP
 */
const recordFailedAttempt = catchAsync(async (req, res, next) => {
  const clientIP = req.clientIP || getClientIP(req);
  
  // Create or update IP
  let ipBan = await IPBan.createOrUpdate(clientIP, {
    userAgent: req.get('User-Agent'),
    lastAttempt: new Date()
  });
  
  // Increment failed attempts
  await ipBan.incrementFailedAttempt();
  
  // If IP got banned, return error
  if (ipBan.isCurrentlyBanned) {
    const remainingTime = ipBan.banTimeRemaining;
    let message = 'Your IP address has been blocked.';
    
    if (remainingTime) {
      const hours = Math.floor(remainingTime / (1000 * 60 * 60));
      const minutes = Math.floor((remainingTime % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        message += ` Time remaining: ${hours} hours and ${minutes} minutes`;
      } else {
        message += ` Time remaining: ${minutes} minutes`;
      }
    } else {
      message += ' This is a permanent ban.';
    }
    
    return next(new AppError(message, 403));
  }
  
  // Add IP info to request
  req.ipBan = ipBan;
  
  next();
});

/**
 * Reset failed attempts after successful login
 */
const resetFailedAttempts = catchAsync(async (req, res, next) => {
  const clientIP = req.clientIP || getClientIP(req);
  
  const ipBan = await IPBan.findByIP(clientIP);
  if (ipBan) {
    await ipBan.resetFailedAttempts();
  }
  
  next();
});

/**
 * Middleware for logging suspicious activities
 */
const logSuspiciousActivity = catchAsync(async (req, res, next) => {
  const clientIP = req.clientIP || getClientIP(req);
  const userAgent = req.get('User-Agent');
  const endpoint = req.originalUrl;
  const method = req.method;
  
  // Find IP
  let ipBan = await IPBan.findByIP(clientIP);
  
  if (ipBan && ipBan.failedAttempts > 0) {
    console.log(`🚨 Suspicious activity from IP: ${clientIP}`);
    console.log(`   - Failed attempts: ${ipBan.failedAttempts}`);
    console.log(`   - Last attempt: ${ipBan.lastFailedAttempt}`);
    console.log(`   - User Agent: ${userAgent}`);
    console.log(`   - Endpoint: ${method} ${endpoint}`);
    console.log(`   - Punishment level: ${ipBan.punishmentLevelText}`);
  }
  
  next();
});

/**
 * Middleware for checking suspicious IPs
 */
const checkSuspiciousIP = catchAsync(async (req, res, next) => {
  const clientIP = req.clientIP || getClientIP(req);
  
  const ipBan = await IPBan.findByIP(clientIP);
  
  if (ipBan && ipBan.failedAttempts >= 3) {
    // IP is suspicious - log it
    console.log(`⚠️ Suspicious IP: ${clientIP} - ${ipBan.failedAttempts} failed attempts`);
  }
  
  next();
});

/**
 * Middleware for getting IP statistics
 */
const getIPStats = catchAsync(async (req, res, next) => {
  const clientIP = req.clientIP || getClientIP(req);
  
  const ipBan = await IPBan.findByIP(clientIP);
  
  if (ipBan) {
    req.ipStats = {
      failedAttempts: ipBan.failedAttempts,
      punishmentLevel: ipBan.punishmentLevel,
      punishmentLevelText: ipBan.punishmentLevelText,
      isBanned: ipBan.isCurrentlyBanned,
      banTimeRemaining: ipBan.banTimeRemaining,
      lastFailedAttempt: ipBan.lastFailedAttempt
    };
  } else {
    req.ipStats = {
      failedAttempts: 0,
      punishmentLevel: 0,
      punishmentLevelText: 'No punishment',
      isBanned: false,
      banTimeRemaining: null,
      lastFailedAttempt: null
    };
  }
  
  next();
});

/**
 * Middleware for banning IP by admin
 */
const banIP = catchAsync(async (req, res, next) => {
  const { ipAddress, reason, duration } = req.body;
  const adminId = req.user.id;
  
  let ipBan = await IPBan.findByIP(ipAddress);
  
  if (!ipBan) {
    ipBan = new IPBan({
      ipAddress,
      userAgent: req.get('User-Agent')
    });
  }
  
  // Calculate ban duration
  let banDuration = null;
  if (duration) {
    switch (duration) {
      case '5min':
        banDuration = 5 * 60 * 1000;
        break;
      case '1hour':
        banDuration = 60 * 60 * 1000;
        break;
      case '1day':
        banDuration = 24 * 60 * 60 * 1000;
        break;
      case '1week':
        banDuration = 7 * 24 * 60 * 60 * 1000;
        break;
      case 'permanent':
        banDuration = null;
        break;
    }
  }
  
  await ipBan.banByAdmin(adminId, reason, banDuration);
  
  req.bannedIP = ipBan;
  next();
});

/**
 * Middleware for unbanning IP by admin
 */
const unbanIP = catchAsync(async (req, res, next) => {
  const { ipAddress } = req.params;
  const adminId = req.user.id;
  const { reason } = req.body;
  
  const ipBan = await IPBan.findByIP(ipAddress);
  
  if (!ipBan) {
    return next(new AppError('IP not found.', 404));
  }
  
  if (!ipBan.isBanned) {
    return next(new AppError('This IP is not currently banned.', 400));
  }
  
  await ipBan.unbanByAdmin(adminId, reason);
  
  req.unbannedIP = ipBan;
  next();
});

module.exports = {
  getClientIP,
  checkIPBan,
  recordFailedAttempt,
  resetFailedAttempts,
  logSuspiciousActivity,
  checkSuspiciousIP,
  getIPStats,
  banIP,
  unbanIP
};