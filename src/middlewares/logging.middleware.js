const AuthLog = require('../modules/auth/entities/authLog.model');

const loggingMiddleware = (req, res, next) => {
    if (req.path.startsWith('/auth') || req.path.startsWith('/admin')) {
        // Log the request
        AuthLog.create({
            userId: req.user ? req.user.id : null,
            action: req.method,
            path: req.path,
            success: res.statusCode < 400,
            metadata: req.body,
        });
    }
    next();
};

module.exports = loggingMiddleware;
