const mongoose = require('mongoose');

const authLogSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, required: true },
    action: { type: String, required: true },
    success: { type: Boolean, required: true },
    attemptCount: { type: Number, default: 1 },
    reason: { type: String },
    ip: { type: String },
    userAgent: { type: String },
    metadata: { type: Object },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuthLog', authLogSchema);
