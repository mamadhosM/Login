const express = require('express');
const morgan = require('morgan');
const session = require('express-session');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser'); 
require("dotenv").config();

const authRoutes = require('./Routes/authRoutes');
const adminRoutes = require('./Routes/adminRoutes');
const productRoutes = require('./Routes/productRoutes');
const categoryRoutes = require('./Routes/categoryRoutes');
const cartRoutes = require('./Routes/cartRoutes');
const orderRoutes = require('./Routes/orderRoutes');
const couponRoutes = require('./Routes/couponRoutes');
const addressRoutes = require('./Routes/addressRoutes');
const reviewRoutes = require('./Routes/reviewRoutes');
const paymentRoutes = require('./Routes/paymentRoutes');

const { securityMiddleware } = require('./middleware/security');
const globalErrorHandler = require('./Utils/globalErrorHandler');
const AppError = require('./Utils/appError');

const app = express();

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// تنظیمات session (اگر نیاز دارید)
// app.use(session({
//   secret: process.env.SESSION_SECRET || 'fallback-secret',
//   resave: false,
//   saveUninitialized: false,
//   cookie: {
//     secure: process.env.NODE_ENV === 'production',
//     httpOnly: true,
//     maxAge: 24 * 60 * 60 * 1000 // 24 ساعت
//   }
// }));

// 
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Apply security middleware
securityMiddleware(app);

// Serve static files
app.use(express.static(`${__dirname}/public`));

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/addresses', addressRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/payments', paymentRoutes);
// app.use('/api/v1/admin', adminRoutes);

// 404 Handler
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(globalErrorHandler);



module.exports = app;