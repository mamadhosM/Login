const express = require('express');
const adminController = require('../Controllers/adminController');
const { validateAdminLogin } = require('../middleware/validation');
const { loginLimiter } = require('../middleware/security');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ===========================================
// Routes عمومی ادمین
// ===========================================

/**
 * @route   POST /api/v1/admin/login
 * @desc    ورود ادمین
 * @access  Public
 */
router.post('/login', loginLimiter, validateAdminLogin, adminController.adminLogin);

// ===========================================
// Routes محافظت شده ادمین
// ===========================================

// اعمال middleware احراز هویت و دسترسی ادمین برای همه routes زیر
router.use(protect);
router.use(requireAdmin);

// ===========================================
// مدیریت کاربران
// ===========================================

/**
 * @route   GET /api/v1/admin/users
 * @desc    دریافت لیست کاربران
 * @access  Private (Admin)
 */
router.get('/users', adminController.getAllUsers);

/**
 * @route   GET /api/v1/admin/users/:id
 * @desc    دریافت اطلاعات یک کاربر
 * @access  Private (Admin)
 */
router.get('/users/:id', adminController.getUser);

/**
 * @route   PATCH /api/v1/admin/users/:id/lock
 * @desc    قفل کردن اکانت کاربر
 * @access  Private (Admin)
 */
router.patch('/users/:id/lock', adminController.lockUser);

/**
 * @route   PATCH /api/v1/admin/users/:id/unlock
 * @desc    باز کردن قفل اکانت کاربر
 * @access  Private (Admin)
 */
router.patch('/users/:id/unlock', adminController.unlockUser);

/**
 * @route   PATCH /api/v1/admin/users/:id/toggle-status
 * @desc    فعال/غیرفعال کردن اکانت کاربر
 * @access  Private (Admin)
 */
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);

/**
 * @route   DELETE /api/v1/admin/users/:id
 * @desc    حذف کاربر
 * @access  Private (Admin)
 */
router.delete('/users/:id', adminController.deleteUser);

// ===========================================
// آمار و گزارش‌ها
// ===========================================

/**
 * @route   GET /api/v1/admin/stats
 * @desc    دریافت آمار کلی سیستم
 * @access  Private (Admin)
 */
router.get('/stats', adminController.getStats);

/**
 * @route   GET /api/v1/admin/security-logs
 * @desc    دریافت گزارش‌های امنیتی
 * @access  Private (Admin)
 */
router.get('/security-logs', adminController.getSecurityLogs);

// ===========================================
// مدیریت IP Ban
// ===========================================

/**
 * @route   GET /api/v1/admin/ip-bans
 * @desc    دریافت لیست IP های بن شده
 * @access  Private (Admin)
 */
router.get('/ip-bans', adminController.getIPBans);

/**
 * @route   GET /api/v1/admin/ip-bans/:ip
 * @desc    دریافت اطلاعات یک IP
 * @access  Private (Admin)
 */
router.get('/ip-bans/:ip', adminController.getIPBan);

/**
 * @route   POST /api/v1/admin/ip-bans
 * @desc    بن کردن IP
 * @access  Private (Admin)
 */
router.post('/ip-bans', adminController.banIP);

/**
 * @route   PATCH /api/v1/admin/ip-bans/:ip/unban
 * @desc    باز کردن بن IP
 * @access  Private (Admin)
 */
router.patch('/ip-bans/:ip/unban', adminController.unbanIP);

/**
 * @route   GET /api/v1/admin/ip-stats
 * @desc    دریافت آمار IP ها
 * @access  Private (Admin)
 */
router.get('/ip-stats', adminController.getIPStats);

/**
 * @route   GET /api/v1/admin/ip-security-logs
 * @desc    دریافت گزارش‌های امنیتی IP ها
 * @access  Private (Admin)
 */
router.get('/ip-security-logs', adminController.getIPSecurityLogs);

module.exports = router;
