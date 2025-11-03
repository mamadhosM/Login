const mongoose = require('mongoose');

const ipBanSchema = new mongoose.Schema({
  // IP information
  ipAddress: {
    type: String,
    required: [true, 'IP address is required'],
    unique: true,
    index: true
  },
  
  // Ban status
  isBanned: {
    type: Boolean,
    default: false
  },
  
  // Punishment level (1-8)
  punishmentLevel: {
    type: Number,
    default: 0,
    min: 0,
    max: 8
  },
  
  // Number of failed attempts
  failedAttempts: {
    type: Number,
    default: 0
  },
  
  // Banned until
  bannedUntil: {
    type: Date,
    default: null
  },
  
  // Ban reason
  banReason: {
    type: String,
    default: null
  },
  
  // Ban date
  bannedAt: {
    type: Date,
    default: null
  },
  
  // Last failed attempt date
  lastFailedAttempt: {
    type: Date,
    default: null
  },
  
  // Geographical information (optional)
  country: {
    type: String,
    default: null
  },
  city: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  
  // Important dates
  firstAttempt: {
    type: Date,
    default: Date.now
  },
  lastAttempt: {
    type: Date,
    default: Date.now
  },
  
  // Admin information
  bannedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Unban information (if unbanned by admin)
  unbannedAt: {
    type: Date,
    default: null
  },
  unbannedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  unbanReason: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for checking if IP is currently banned
ipBanSchema.virtual('isCurrentlyBanned').get(function() {
  if (!this.isBanned) return false;
  if (!this.bannedUntil) return true; // Permanent ban
  return this.bannedUntil > Date.now();
});

// Virtual for remaining ban time
ipBanSchema.virtual('banTimeRemaining').get(function() {
  if (!this.isBanned || !this.bannedUntil) return null;
  const remaining = this.bannedUntil - Date.now();
  return remaining > 0 ? remaining : 0;
});

// Virtual for punishment level as text
ipBanSchema.virtual('punishmentLevelText').get(function() {
  const levels = {
    0: 'No punishment',
    1: 'Warning',
    2: 'Warning',
    3: 'Warning',
    4: '5-minute lock',
    5: '1-hour lock',
    6: '1-day lock',
    7: '1-week lock',
    8: 'Permanent ban'
  };
  return levels[this.punishmentLevel] || 'Unknown';
});

// Method to increment failed attempts
ipBanSchema.methods.incrementFailedAttempt = function() {
  this.failedAttempts += 1;
  this.lastFailedAttempt = new Date();
  this.lastAttempt = new Date();
  
  // Determine punishment level based on number of attempts
  if (this.failedAttempts <= 3) {
    this.punishmentLevel = this.failedAttempts;
    this.banReason = 'Excessive failed attempts';
  } else if (this.failedAttempts === 4) {
    this.punishmentLevel = 4;
    this.isBanned = true;
    this.bannedUntil = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    this.bannedAt = new Date();
    this.banReason = 'Excessive failed attempts - 5-minute lock';
  } else if (this.failedAttempts === 5) {
    this.punishmentLevel = 5;
    this.isBanned = true;
    this.bannedUntil = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    this.bannedAt = new Date();
    this.banReason = 'Excessive failed attempts - 1-hour lock';
  } else if (this.failedAttempts === 6) {
    this.punishmentLevel = 6;
    this.isBanned = true;
    this.bannedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day
    this.bannedAt = new Date();
    this.banReason = 'Excessive failed attempts - 1-day lock';
  } else if (this.failedAttempts === 7) {
    this.punishmentLevel = 7;
    this.isBanned = true;
    this.bannedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 1 week
    this.bannedAt = new Date();
    this.banReason = 'Excessive failed attempts - 1-week lock';
  } else if (this.failedAttempts >= 8) {
    this.punishmentLevel = 8;
    this.isBanned = true;
    this.bannedUntil = null; // Permanent ban
    this.bannedAt = new Date();
    this.banReason = 'Excessive failed attempts - Permanent ban';
  }
  
  return this.save();
};

// Method to reset attempts (successful login)
ipBanSchema.methods.resetFailedAttempts = function() {
  this.failedAttempts = 0;
  this.punishmentLevel = 0;
  this.isBanned = false;
  this.bannedUntil = null;
  this.banReason = null;
  this.bannedAt = null;
  this.lastFailedAttempt = null;
  return this.save();
};

// Method to ban by admin
ipBanSchema.methods.banByAdmin = function(adminId, reason, duration = null) {
  this.isBanned = true;
  this.bannedBy = adminId;
  this.banReason = reason;
  this.bannedAt = new Date();
  
  if (duration) {
    this.bannedUntil = new Date(Date.now() + duration);
  } else {
    this.bannedUntil = null; // Permanent ban
  }
  
  this.punishmentLevel = 8;
  return this.save();
};

// Method to unban by admin
ipBanSchema.methods.unbanByAdmin = function(adminId, reason) {
  this.isBanned = false;
  this.unbannedBy = adminId;
  this.unbanReason = reason;
  this.unbannedAt = new Date();
  this.bannedUntil = null;
  this.punishmentLevel = 0;
  return this.save();
};

// Method to check ban expiry
ipBanSchema.methods.checkBanExpiry = function() {
  if (this.isBanned && this.bannedUntil && this.bannedUntil <= Date.now()) {
    this.isBanned = false;
    this.bannedUntil = null;
    this.punishmentLevel = 0;
    return this.save();
  }
  return Promise.resolve(this);
};

// Static method to find by IP
ipBanSchema.statics.findByIP = function(ipAddress) {
  return this.findOne({ ipAddress });
};

// Static method to create or update IP
ipBanSchema.statics.createOrUpdate = async function(ipAddress, additionalData = {}) {
  let ipBan = await this.findOne({ ipAddress });
  
  if (!ipBan) {
    ipBan = new this({
      ipAddress,
      ...additionalData
    });
  } else {
    // Update additional information
    Object.assign(ipBan, additionalData);
  }
  
  return ipBan.save();
};

// Static method to get banned IP statistics
ipBanSchema.statics.getBanStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalIPs: { $sum: 1 },
        bannedIPs: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isBanned', true] },
                  {
                    $or: [
                      { $eq: ['$bannedUntil', null] },
                      { $gt: ['$bannedUntil', new Date()] }
                    ]
                  }
                ]
              },
              1,
              0
            ]
          }
        },
        temporaryBans: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isBanned', true] },
                  { $ne: ['$bannedUntil', null] },
                  { $gt: ['$bannedUntil', new Date()] }
                ]
              },
              1,
              0
            ]
          }
        },
        permanentBans: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isBanned', true] },
                  { $eq: ['$bannedUntil', null] }
                ]
              },
              1,
              0
            ]
          }
        }
      }
    }
  ]);
};

const IPBan = mongoose.model('IPBan', ipBanSchema);

module.exports = IPBan;