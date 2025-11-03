# Changelog

## [2.0.0] - E-Commerce Platform Release

### 🎉 فروشگاه آنلاین کامل

یک فروشگاه آنلاین کامل با تمام قابلیت‌های ضروری مشابه دیجی‌کالا اضافه شد.

### ✨ ویژگی‌های جدید

#### 🔐 احراز هویت و امنیت
- ✅ OAuth Google Sign In
- ✅ ثبت نام عادی و سریع
- ✅ احراز هویت با ایمیل
- ✅ بازیابی رمز عبور
- ✅ سوالات امنیتی
- ✅ IP Banning
- ✅ Rate Limiting
- ✅ JWT Token

#### 👥 نقش‌ها و دسترسی‌ها
- **User**: خریدار عادی
- **Admin**: مدیر کل سیستم
- **Shop Manager**: مدیر فروشگاه (مدیریت محصولات و دسته‌بندی‌ها)
- **Support**: پشتیبان (مدیریت سفارشات و نظرات)

#### 🎁 محصولات
- ✅ CRUD کامل محصولات
- ✅ دسته‌بندی‌های سلسله‌مراتبی
- ✅ مدیریت موجودی
- ✅ تصاویر محصولات
- ✅ جستجوی محصولات
- ✅ فیلتر و مرتب‌سازی
- ✅ محصولات ویژه
- ✅ امتیازدهی خودکار
- ✅ مدیریت برند

#### 🛒 سبد خرید
- ✅ افزودن/حذف محصول
- ✅ به‌روزرسانی تعداد
- ✅ کوپن تخفیف
- ✅ محاسبه خودکار قیمت

#### 📦 سفارش‌ها
- ✅ ایجاد سفارش
- ✅ رهگیری سفارش
- ✅ تغییر وضعیت سفارش
- ✅ لغو سفارش
- ✅ تنظیم موجودی خودکار
- ✅ تاریخچه سفارش‌ها

#### 💰 کوپن‌ها
- ✅ کوپن درصدی
- ✅ کوپن ثابت
- ✅ حداقل خرید
- ✅ حداکثر تخفیف
- ✅ محدودیت استفاده
- ✅ کوپن‌های عمومی/خصوصی
- ✅ کوپن‌های دسته‌محور

#### ⭐ نظرات و امتیازات
- ✅ امتیازدهی 1-5 ستاره
- ✅ تأیید خرید برای نظرات
- ✅ تایید نظرات توسط پشتیبانی
- ✅ پاسخ به نظرات
- ✅ محاسبه خودکار میانگین امتیازات

#### 📍 آدرس‌ها
- ✅ مدیریت آدرس‌های تحویل
- ✅ آدرس پیش‌فرض
- ✅ چندین آدرس

#### 💳 پرداخت
- ✅ Payment Intent
- ✅ تایید پرداخت
- ✅ پرداخت Mock (قابل تبدیل به Stripe/Zarinpal)

### 📁 فایل‌های جدید

#### Models
- `Models/Product.js` - مدل محصول
- `Models/Category.js` - مدل دسته‌بندی
- `Models/Order.js` - مدل سفارش
- `Models/Cart.js` - مدل سبد خرید
- `Models/Coupon.js` - مدل کوپن
- `Models/Review.js` - مدل نظر
- `Models/Address.js` - مدل آدرس

#### Controllers
- `Controllers/productController.js` - کنترلر محصولات
- `Controllers/categoryController.js` - کنترلر دسته‌بندی‌ها
- `Controllers/orderController.js` - کنترلر سفارش‌ها
- `Controllers/cartController.js` - کنترلر سبد خرید
- `Controllers/couponController.js` - کنترلر کوپن‌ها
- `Controllers/reviewController.js` - کنترلر نظرات
- `Controllers/addressController.js` - کنترلر آدرس‌ها
- `Controllers/paymentController.js` - کنترلر پرداخت
- `Controllers/oauthController.js` - کنترلر OAuth

#### Routes
- `Routes/productRoutes.js` - روت‌های محصولات
- `Routes/categoryRoutes.js` - روت‌های دسته‌بندی‌ها
- `Routes/orderRoutes.js` - روت‌های سفارش‌ها
- `Routes/cartRoutes.js` - روت‌های سبد خرید
- `Routes/couponRoutes.js` - روت‌های کوپن‌ها
- `Routes/reviewRoutes.js` - روت‌های نظرات
- `Routes/addressRoutes.js` - روت‌های آدرس‌ها
- `Routes/paymentRoutes.js` - روت‌های پرداخت
- `Routes/oauthRoutes.js` - روت‌های OAuth

#### Data
- `dev-data/data/categories.json` - داده‌های تست دسته‌بندی‌ها
- `dev-data/data/products.json` - داده‌های تست محصولات
- `dev-data/data/coupons.json` - داده‌های تست کوپن‌ها
- `dev-data/data/import-shop-data.js` - اسکریپت وارد کردن داده‌ها

#### Docs
- `README.md` - مستندات کامل
- `CHANGELOG.md` - این فایل
- `test-apis.http` - مستندات API برای Postman

### 🔄 تغییرات در فایل‌های موجود

#### Models/User.js
- ✅ اضافه شدن role های جدید: `shop_manager`, `support`
- ✅ اضافه شدن فیلدهای Google OAuth: `googleId`, `googleEmail`
- ✅ بروزرسانی validation برای کاربران Google

#### middleware/auth.js
- ✅ `requireShopManager()` - دسترسی مدیر فروشگاه
- ✅ `requireSupport()` - دسترسی پشتیبان
- ✅ `requireAdminOrShopManager()` - دسترسی admin یا shop_manager
- ✅ `requireAdminOrSupport()` - دسترسی admin یا support

#### package.json
- ✅ اضافه شدن `google-auth-library`
- ✅ اضافه شدن `passport`, `passport-google-oauth20`
- ✅ اضافه شدن `stripe`
- ✅ اضافه شدن `node-cron`
- ✅ اسکریپت‌های import/delete برای داده‌های تست

#### app.js
- ✅ اضافه شدن تمام route های جدید
- ✅ فعال کردن 404 handler

### 🛠️ نسخه‌های Package های جدید
- `google-auth-library@^9.11.0`
- `passport@^0.7.0`
- `passport-google-oauth20@^2.0.0`
- `stripe@^14.24.0`
- `node-cron@^3.0.3`

### 📊 API Endpoints جدید

#### محصولات
- `GET /api/v1/products` - لیست محصولات
- `GET /api/v1/products/featured` - محصولات ویژه
- `GET /api/v1/products/search` - جستجوی محصولات
- `GET /api/v1/products/category/:slug` - محصولات یک دسته
- `GET /api/v1/products/:slug` - جزئیات محصول

#### دسته‌بندی‌ها
- `GET /api/v1/categories` - لیست دسته‌بندی‌ها
- `GET /api/v1/categories/:slug` - جزئیات دسته‌بندی

#### سبد خرید
- `GET /api/v1/cart` - دریافت سبد خرید
- `POST /api/v1/cart` - افزودن به سبد
- `PATCH /api/v1/cart/item/:id` - به‌روزرسانی آیتم
- `DELETE /api/v1/cart/item/:id` - حذف از سبد
- `POST /api/v1/cart/apply-coupon` - اعمال کوپن
- `POST /api/v1/cart/remove-coupon` - حذف کوپن

#### سفارش‌ها
- `GET /api/v1/orders/my-orders` - سفارش‌های من
- `POST /api/v1/orders` - ایجاد سفارش
- `GET /api/v1/orders/:orderNumber` - جزئیات سفارش
- `PATCH /api/v1/orders/cancel/:orderNumber` - لغو سفارش

#### کوپن‌ها
- `GET /api/v1/coupons/public` - کوپن‌های عمومی
- `POST /api/v1/coupons/validate` - اعتبارسنجی کوپن

#### آدرس‌ها
- `GET /api/v1/addresses` - لیست آدرس‌ها
- `POST /api/v1/addresses` - افزودن آدرس
- `PATCH /api/v1/addresses/:id` - به‌روزرسانی آدرس
- `DELETE /api/v1/addresses/:id` - حذف آدرس

#### نظرات
- `GET /api/v1/reviews/product/:id` - نظرات محصول
- `POST /api/v1/reviews` - ایجاد نظر
- `PATCH /api/v1/reviews/:id` - به‌روزرسانی نظر

#### پرداخت
- `POST /api/v1/payments/intent` - ایجاد Payment Intent
- `POST /api/v1/payments/confirm` - تایید پرداخت

#### OAuth
- `POST /api/v1/auth/oauth/google` - ورود با گوگل

### 🔧 نحوه استفاده

1. نصب وابستگی‌ها:
```bash
npm install
```

2. ایجاد فایل `.env` و تنظیمات

3. وارد کردن داده‌های تست:
```bash
npm run import:shop-data
```

4. راه‌اندازی سرور:
```bash
npm run dev
```

5. تست API‌ها با Postman یا VSCode REST Client

### 📝 یادداشت‌ها

- سیستم پرداخت فعلی Mock است و قابل تبدیل به Stripe، Zarinpal یا سایر درگاه‌ها است
- تمام Middleware های امنیتی اعمال شده است
- داده‌های تست به فارسی آماده شده است
- مستندات کامل API در `test-apis.http` موجود است

---

**نسخه**: 2.0.0  
**تاریخ**: 2024  
**توسعه‌دهنده**: MHM

