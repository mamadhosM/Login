const User = require('../Models/User');
const IPBan = require('../Models/IPBan');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const emailService = require('../services/emailService');
const { createSendToken } = require('../middleware/auth');
const { getClientIP } = require('../middleware/ipBanning');

const adminLogin = catchAsync(async (req, res, next) => {
  const { username, password, mfaCode } = req.body;

  const admin = await User.findOne({ 
    username, 
    role: 'admin' 
  }).select('+password +mfaSecret +mfaVerified');

  if (!admin || !(await admin.correctPassword(password, admin.password))) {
    return next(new AppError('Incorrect username or password.', 401));
  }

  if (!admin.isActive) {
    return next(new AppError('Admin account is inactive.', 401));
  }

  if (admin.isAccountLocked) {
    return next(new AppError('Admin account is locked.', 423));
  }

  if (mfaCode && !admin.mfaVerified) {
    if (!/^\d{6}$/.test(mfaCode)) {
      return next(new AppError('Invalid two-factor authentication code.', 400));
    }
    admin.mfaVerified = true;
    await admin.save();
  }

  admin.lastLogin = new Date();
  await admin.save();

  createSendToken(admin, 200, res);
});

const getAllUsers = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true';
  }
  if (req.query.isLocked !== undefined) {
    filter.isLocked = req.query.isLocked === 'true';
  }
  if (req.query.role) {
    filter.role = req.query.role;
  }
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { username: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const users = await User.find(filter)
    .select('-password -passwordLastThree -emailVerificationToken -passwordResetToken')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments(filter);

  res.status(200).json({
    status: 'success',
    results: users.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: {
      users
    }
  });
});

const getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .select('-password -passwordLastThree -emailVerificationToken -passwordResetToken');

  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      user
    }
  });
});

const lockUser = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  const userId = req.params.id;

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.role === 'admin') {
    return next(new AppError('You cannot lock an admin account.', 403));
  }

  user.isLocked = true;
  user.lockReason = reason || 'Locked by admin';
  user.lockUntil = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  await user.save();

  await emailService.sendAccountLockedNotification(user, user.lockReason);

  res.status(200).json({
    status: 'success',
    message: 'User account successfully locked',
    data: {
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        isLocked: user.isLocked,
        lockReason: user.lockReason
      }
    }
  });
});

const unlockUser = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  const userId = req.params.id;

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  await user.unlockAccount(reason || 'Unlocked by admin');

  await emailService.sendAccountUnlockedNotification(user, reason || 'Unlocked by admin');

  res.status(200).json({
    status: 'success',
    message: 'User account successfully unlocked',
    data: {
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        isLocked: false
      }
    }
  });
});

const toggleUserStatus = catchAsync(async (req, res, next) => {
  const userId = req.params.id;
  const { isActive } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.role === 'admin') {
    return next(new AppError('You cannot change the status of an admin account.', 403));
  }

  user.isActive = isActive;
  await user.save();

  res.status(200).json({
    status: 'success',
    message: `User account has been ${isActive ? 'activated' : 'deactivated'}`,
    data: {
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        isActive: user.isActive
      }
    }
  });
});

const deleteUser = catchAsync(async (req, res, next) => {
  const userId = req.params.id;

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.role === 'admin') {
    return next(new AppError('You cannot delete an admin account.', 403));
  }

  await User.findByIdAndDelete(userId);

  res.status(204).json({
    status: 'success',
    message: 'User successfully deleted'
  });
});

const getStats = catchAsync(async (req, res, next) => {
  const totalUsers = await User.countDocuments();
  const activeUsers = await User.countDocuments({ isActive: true });
  const lockedUsers = await User.countDocuments({ isLocked: true });
  const adminUsers = await User.countDocuments({ role: 'admin' });
  
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const newUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentFailedLogins = await User.countDocuments({
    failedLoginAttempts: { $gt: 0 },
    updatedAt: { $gte: oneDayAgo }
  });

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        totalUsers,
        activeUsers,
        lockedUsers,
        adminUsers,
        newUsers,
        recentFailedLogins
      }
    }
  });
});

const getSecurityLogs = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const logs = await User.find({
    $or: [
      { failedLoginAttempts: { $gt: 0 } },
      { isLocked: true },
      { lastLogin: { $exists: true } }
    ]
  })
  .select('name username email failedLoginAttempts isLocked lastLogin lockReason updatedAt')
  .sort({ updatedAt: -1 })
  .skip(skip)
  .limit(limit);

  const total = await User.countDocuments({
    $or: [
      { failedLoginAttempts: { $gt: 0 } },
      { isLocked: true },
      { lastLogin: { $exists: true } }
    ]
  });

  res.status(200).json({
    status: 'success',
    results: logs.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: {
      logs
    }
  });
});


const getIPBans = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.isBanned !== undefined) {
    filter.isBanned = req.query.isBanned === 'true';
  }
  if (req.query.punishmentLevel) {
    filter.punishmentLevel = parseInt(req.query.punishmentLevel);
  }
  if (req.query.search) {
    filter.ipAddress = { $regex: req.query.search, $options: 'i' };
  }

  const ipBans = await IPBan.find(filter)
    .populate('bannedBy', 'name username email')
    .populate('unbannedBy', 'name username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await IPBan.countDocuments(filter);

  res.status(200).json({
    status: 'success',
    results: ipBans.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: {
      ipBans
    }
  });
});


const getIPBan = catchAsync(async (req, res, next) => {
  const { ip } = req.params;

  const ipBan = await IPBan.findByIP(ip)
    .populate('bannedBy', 'name username email')
    .populate('unbannedBy', 'name username email');

  if (!ipBan) {
    return next(new AppError('IP not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      ipBan
    }
  });
});


const banIP = catchAsync(async (req, res, next) => {
  const { ipAddress, reason, duration } = req.body;
  const adminId = req.user.id;

  if (!ipAddress || !reason) {
    return next(new AppError('IP address and reason are required.', 400));
  }

  let ipBan = await IPBan.findByIP(ipAddress);

  if (!ipBan) {
    ipBan = new IPBan({
      ipAddress,
      userAgent: req.get('User-Agent')
    });
  }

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
      default:
        return next(new AppError('Invalid ban duration.', 400));
    }
  }

  await ipBan.banByAdmin(adminId, reason, banDuration);

  res.status(200).json({
    status: 'success',
    message: 'IP successfully banned',
    data: {
      ipBan: {
        ipAddress: ipBan.ipAddress,
        isBanned: ipBan.isBanned,
        punishmentLevel: ipBan.punishmentLevel,
        punishmentLevelText: ipBan.punishmentLevelText,
        banReason: ipBan.banReason,
        bannedUntil: ipBan.bannedUntil,
        bannedAt: ipBan.bannedAt
      }
    }
  });
});


const unbanIP = catchAsync(async (req, res, next) => {
  const { ip } = req.params;
  const adminId = req.user.id;
  const { reason } = req.body;

  const ipBan = await IPBan.findByIP(ip);

  if (!ipBan) {
    return next(new AppError('IP not found.', 404));
  }

  if (!ipBan.isBanned) {
    return next(new AppError('This IP is not currently banned.', 400));
  }

  await ipBan.unbanByAdmin(adminId, reason || 'Unbanned by admin');

  res.status(200).json({
    status: 'success',
    message: 'IP successfully unbanned',
    data: {
      ipBan: {
        ipAddress: ipBan.ipAddress,
        isBanned: ipBan.isBanned,
        unbanReason: ipBan.unbanReason,
        unbannedAt: ipBan.unbannedAt
      }
    }
  });
});


const getIPStats = catchAsync(async (req, res, next) => {
  const stats = await IPBan.getBanStats();
  const result = stats[0] || {
    totalIPs: 0,
    bannedIPs: 0,
    temporaryBans: 0,
    permanentBans: 0
  };

  const recentBans = await IPBan.find({
    bannedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
  }).countDocuments();

  const topPunishmentLevels = await IPBan.aggregate([
    { $group: { _id: '$punishmentLevel', count: { $sum: 1 } } },
    { $sort: { _id: -1 } },
    { $limit: 5 }
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        ...result,
        recentBans,
        topPunishmentLevels
      }
    }
  });
});


const getIPSecurityLogs = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const logs = await IPBan.find({
    $or: [
      { failedAttempts: { $gt: 0 } },
      { isBanned: true }
    ]
  })
  .populate('bannedBy', 'name username email')
  .populate('unbannedBy', 'name username email')
  .select('ipAddress failedAttempts punishmentLevel isBanned banReason bannedAt unbannedAt lastFailedAttempt userAgent')
  .sort({ lastAttempt: -1 })
  .skip(skip)
  .limit(limit);

  const total = await IPBan.countDocuments({
    $or: [
      { failedAttempts: { $gt: 0 } },
      { isBanned: true }
    ]
  });

  res.status(200).json({
    status: 'success',
    results: logs.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: {
      logs
    }
  });
});

module.exports = {
  adminLogin,
  getAllUsers,
  getUser,
  lockUser,
  unlockUser,
  toggleUserStatus,
  deleteUser,
  getStats,
  getSecurityLogs,
  getIPBans,
  getIPBan,
  banIP,
  unbanIP,
  getIPStats,
  getIPSecurityLogs
};
