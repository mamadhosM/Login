

const nodemailer = require('nodemailer');
const AppError = require('../utils/appError');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false, 
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    this.verifyConnection();
  }

  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ email is ready');
    } catch (error) {
      console.error('❌ email connect error', error.message);
    }
  }

  generateVerificationCode() {
    return Math.floor(10000 + Math.random() * 90000); 
  }

  async sendEmailVerification(user, verificationToken) {
    const verificationURL = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/api/v1/auth/verify-email?token=${verificationToken}`;

    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Authentication System'}" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'فعالسازی حساب کاربری - Account Activation',
      html: this.getEmailVerificationTemplate(user.name, verificationURL),
      text: this.getEmailVerificationText(user.name, verificationURL)
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Activation email sent to ${user.email}`);
    } catch (error) {
      console.error('❌ Error sending activation email:', error.message);
      throw new AppError('Error sending activation email', 500);
    }
  }

  async sendPasswordReset(user) {
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Authentication System'}" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Password Reset - Verification Code',
      html: this.getPasswordResetTemplate(user.name, user.verificationCode),
      text: this.getPasswordResetText(user.name, user.verificationCode)
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Password reset email sent to ${user.email}`);
    } catch (error) {
      console.error('❌ Error sending password reset email:', error.message);
      throw new AppError('Error sending password reset email', 500);
    }
  }

  async sendAccountLockedNotification(user, reason) {
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Authentication System'}" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Account Locked - Security',
      html: this.getAccountLockedTemplate(user.name, reason),
      text: this.getAccountLockedText(user.name, reason)
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Account locked notification email sent to ${user.email}`);
    } catch (error) {
      console.error('❌ Error sending account locked email:', error.message);
    }
  }

  async sendAccountUnlockedNotification(user, reason) {
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Authentication System'}" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Account Unlocked by Admin',
      html: this.getAccountUnlockedTemplate(user.name, reason),
      text: this.getAccountUnlockedText(user.name, reason)
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Account unlocked notification email sent to ${user.email}`);
    } catch (error) {
      console.error('❌ Error sending account unlocked email:', error.message);
    }
  }


  getEmailVerificationTemplate(name, verificationURL) {
    return `
      <!DOCTYPE html>
      <html lang="fa" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>فعالسازی حساب کاربری</title>
        <style>
          body { font-family: 'Tahoma', Arial, sans-serif; direction: rtl; text-align: right; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; text-align: center; }
          .button { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px 40px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; font-size: 16px; font-weight: bold; }
          .footer { background: #34495e; color: white; padding: 15px; text-align: center; font-size: 12px; border-radius: 0 0 10px 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header"><h1>فعالسازی حساب کاربری</h1></div>
          <div class="content">
            <p>سلام ${name}،</p>
            <p>برای فعالسازی حساب کاربری خود، روی دکمه زیر کلیک کنید:</p>
            <div style="margin: 30px 0;">
              <a href="${verificationURL}" class="button">فعالسازی حساب کاربری</a>
            </div>
            <p>در صورت عدم دریافت ایمیل، این ایمیل را نادیده بگیرید.</p>
          </div>
          <div class="footer">
            <p>این ایمیل به صورت خودکار ارسال شده است. لطفا پاسخ ندهید.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getEmailVerificationText(name, verificationURL) {
    return `
سلام ${name},

برای فعالسازی حساب کاربری خود، روی لینک زیر کلیک کنید:

${verificationURL}

اگر شما درخواست این ایمیل را نکرده‌اید، لطفا این ایمیل را نادیده بگیرید.

با تشکر
سیستم احراز هویت
    `;
  }

  getPasswordResetTemplate(name, code) {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset</title>
        <style>
          body { font-family: 'Tahoma', Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #e74c3c; color: white; padding: 20px; text-align: center; }
          .content { background: #f8f9fa; padding: 30px; text-align: center; }
          .code { font-size: 24px; font-weight: bold; color: #e74c3c; margin: 20px 0; }
          .footer { background: #34495e; color: white; padding: 15px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header"><h1>Password Reset</h1></div>
          <div class="content">
            <p>Hello ${name},</p>
            <p>Your password reset code is:</p>
            <div class="code">${code}</div>
            <p>This code is valid for 10 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>This email was sent automatically. Please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getPasswordResetText(name, code) {
    return `
Hello ${name},

Your password reset code is: ${code}

This code is valid for 10 minutes.

If you didn't request this, please ignore this email.

Best regards,
Authentication System
    `;
  }

  getAccountLockedTemplate(name, reason) {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Account Locked</title>
        <style>
          body { font-family: 'Tahoma', Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #e74c3c; color: white; padding: 20px; text-align: center; }
          .content { background: #f8f9fa; padding: 30px; text-align: center; }
          .warning { background: #e74c3c; color: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
          .footer { background: #34495e; color: white; padding: 15px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header"><h1>Account Locked</h1></div>
          <div class="content">
            <p>Hello ${name},</p>
            <div class="warning">
              <strong>Security Alert:</strong> Your account has been temporarily locked due to ${reason}.
            </div>
            <p>Your account will be locked for 5 minutes. After this period, you can try again.</p>
          </div>
          <div class="footer">
            <p>This email was sent automatically. Please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getAccountLockedText(name, reason) {
    return `
Hello ${name},

Security Alert: Your account has been temporarily locked due to ${reason}.

Your account will be locked for 5 minutes. After this period, you can try again.

Best regards,
Authentication System
    `;
  }

  getAccountUnlockedTemplate(name, reason) {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Account Unlocked</title>
        <style>
          body { font-family: 'Tahoma', Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #27ae60; color: white; padding: 20px; text-align: center; }
          .content { background: #f8f9fa; padding: 30px; text-align: center; }
          .info { background: #3498db; color: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
          .footer { background: #34495e; color: white; padding: 15px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header"><h1>Account Unlocked</h1></div>
          <div class="content">
            <p>Hello ${name},</p>
            <div class="info">
              <strong>Notification:</strong> Your account has been unlocked by an administrator.
            </div>
            <p>Reason: ${reason}</p>
          </div>
          <div class="footer">
            <p>This email was sent automatically. Please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getAccountUnlockedText(name, reason) {
    return `
Hello ${name},

Notification: Your account has been unlocked by an administrator.

Reason: ${reason}

Best regards,
Authentication System
    `;
  }
}

module.exports = new EmailService();
