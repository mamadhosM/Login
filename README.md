# 🛍️ فروشگاه آنلاین (E-Commerce Platform)

یک فروشگاه آنلاین کامل شبیه دیجی‌کالا با Node.js، Express و MongoDB

## ✨ ویژگی‌ها

### 🔐 احراز هویت و امنیت
- ✅ ثبت نام عادی و سریع
- ✅ OAuth ورود با گوگل
- ✅ احراز هویت ایمیل/شماره همراه
- ✅ بازیابی رمز عبور با کد تأیید
- ✅ سوالات امنیتی
- ✅ IP Banning
- ✅ Rate Limiting
- ✅ JWT Token Authentication

### 👥 نقش‌ها و دسترسی‌ها
- **User**: خرید محصولات، نظردهی، مدیریت پروفایل
- **Admin**: دسترسی کامل به سیستم
- **Shop Manager**: مدیریت محصولات، دسته‌بندی‌ها، کوپن‌ها
- **Support**: مدیریت سفارشات و نظرات

### 🎁 محصولات و دسته‌بندی‌ها
- ✅ مدیریت کامل محصولات
- ✅ دسته‌بندی‌های سلسله‌مراتبی
- ✅ جستجوی پیشرفته
- ✅ فیلتر و مرتب‌سازی
- ✅ محصولات ویژه
- ✅ مدیریت موجودی

### 🛒 سبد خرید و سفارش‌ها
- ✅ سبد خرید
- ✅ مدیریت آدرس‌ها
- ✅ ایجاد و رهگیری سفارش‌ها
- ✅ سیستم حمل و نقل
- ✅ تاریخچه سفارش‌ها

### 💰 کوپن و تخفیف‌ها
- ✅ کوپن‌های درصدی و ثابت
- ✅ حداقل خرید
- ✅ محدودیت استفاده
- ✅ کوپن‌های عمومی و خصوصی
- ✅ تخفیف بر اساس دسته‌بندی

### ⭐ نظرات و امتیازات
- ✅ سیستم امتیازدهی 5 ستاره
- ✅ تأیید خرید برای نظرات
- ✅ تایید نظرات توسط پشتیبانی
- ✅ پاسخ به نظرات
- ✅ نمایش آماری امتیازات

### 💳 پرداخت
- ✅ ایجاد Payment Intent
- ✅ تایید پرداخت
- ✅ پشتیبانی از چندین روش پرداخت

## 🚀 نصب و راه‌اندازی

### پیش‌نیازها
- Node.js (v14 یا بالاتر)
- MongoDB
- Git

### مراحل نصب

1. کلون کردن پروژه:
```bash
git clone <repository-url>
cd login
```

2. نصب وابستگی‌ها:
```bash
npm install
```

3. ایجاد فایل `.env` در ریشه پروژه:
```env
# Database
DATABASE=mongodb://localhost:27017/ecommerce

# Server
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=90d
JWT_COOKIE_EXPIRES_IN=90

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id

# Email (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-email-password
EMAIL_FROM=noreply@yourapp.com
```

4. راه‌اندازی سرور:
```bash
npm run dev
```

سرور روی `http://localhost:3000` اجرا می‌شود.

## 📊 وارد کردن داده‌های تست

برای وارد کردن محصولات و دسته‌بندی‌های نمونه:

```bash
# وارد کردن داده‌ها (با npm script)
npm run import:shop-data

# یا بدون npm script
node dev-data/data/import-shop-data.js --import

# حذف داده‌ها (در صورت نیاز)
npm run delete:shop-data

# یا بدون npm script
node dev-data/data/import-shop-data.js --delete
```

## 📝 API Documentation

تمام API‌ها در فایل `test-apis.http` مستند شده‌اند. می‌توانید از این فایل با افزونه REST Client در VSCode یا Postman استفاده کنید.

### URL های اصلی:
- Authentication: `/api/v1/auth`
- Products: `/api/v1/products`
- Categories: `/api/v1/categories`
- Cart: `/api/v1/cart`
- Orders: `/api/v1/orders`
- Coupons: `/api/v1/coupons`
- Addresses: `/api/v1/addresses`
- Reviews: `/api/v1/reviews`
- Payments: `/api/v1/payments`

## 🔑 متغیرهای محیطی

| متغیر | توضیح | مقدار پیش‌فرض |
|-------|-------|--------------|
| DATABASE | آدرس MongoDB | - |
| PORT | پورت سرور | 3000 |
| NODE_ENV | محیط اجرا | development |
| JWT_SECRET | کلید مخفی JWT | - |
| JWT_EXPIRES_IN | زمان اعتبار JWT | 90d |
| GOOGLE_CLIENT_ID | شناسه Google OAuth | - |

## 📁 ساختار پروژه

```
login/
├── Controllers/         # کنترلرهای برنامه
├── Models/              # مدل‌های MongoDB
├── Routes/              # روت‌های API
├── middleware/          # میدلورها
├── Utils/               # توابع کمکی
├── services/            # سرویس‌های خارجی
├── dev-data/            # داده‌های تست
├── public/              # فایل‌های استاتیک
└── server.js            # نقطه ورود برنامه
```

## 🧪 تست API ها

### با REST Client (VSCode)
فایل `test-apis.http` را باز کنید و روی هر درخواست کلیک کنید.

### با Postman
Import کردن فایل `test-apis.http` به Postman.

### مثال درخواست

```bash
# دریافت لیست محصولات
curl http://localhost:3000/api/v1/products

# ورود کاربر
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "Test1234@"}'
```

## 🔒 امنیت

- ✅ Helmet.js برای امنیت هدرها
- ✅ Rate Limiting
- ✅ MongoDB Injection Prevention
- ✅ XSS Protection
- ✅ Parameter Pollution Prevention
- ✅ IP Banning
- ✅ JWT Token Security

## 🎨 ویژگی‌های آینده

- [ ] یکپارچه‌سازی Stripe برای پرداخت واقعی
- [ ] سیستم هوش مصنوعی برای پیشنهاد محصولات
- [ ] پوش نوتیفیکیشن
- [ ] چت پشتیبانی آنلاین
- [ ] سیستم باشگاه مشتریان
- [ ] داشبورد آمار و گزارش‌ها

## 📞 پشتیبانی

برای سوالات و مشکلات، لطفا Issue ایجاد کنید.

## 📄 لایسنس

ISC

## 👨‍💻 توسعه‌دهنده

MHM

---

**نکته**: این پروژه برای اهداف آموزشی و تجاری آماده شده است. برای استفاده در Production، حتماً امنیت را تقویت کنید.

