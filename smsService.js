// const axios = require('axios');
// const AppError = require('../utils/appError');

// class SMSService {
//   constructor() {
//     // You can configure your SMS provider here (Twilio, SMS.ir, etc.)
//     this.apiKey = process.env.SMS_API_KEY;
//     this.sender = process.env.SMS_SENDER || '10000100';
//     this.baseURL = process.env.SMS_API_URL || 'https://api.sms.ir/v1/send';
//   }

//   async sendSMS(phoneNumber, message) {
//     // If SMS service is not configured, return false
//     if (!this.apiKey) {
//       console.log('⚠️ SMS service not configured');
//       return false;
//     }

//     try {
//       const response = await axios.post(this.baseURL, {
//         apiKey: this.apiKey,
//         sender: this.sender,
//         receptor: phoneNumber,
//         message: message
//       }, {
//         headers: {
//           'Content-Type': 'application/json'
//         }
//       });

//       console.log(`✅ SMS sent to ${phoneNumber}`);
//       return true;
//     } catch (error) {
//       console.error('❌ Error sending SMS:', error.message);
//       // Don't throw error, just return false
//       return false;
//     }
//   }

//   async sendVerificationCode(phoneNumber, code) {
//     const message = `Your verification code is: ${code}\nThis code is valid for 10 minutes.`;
//     return await this.sendSMS(phoneNumber, message);
//   }

//   async sendPasswordResetCode(phoneNumber, code) {
//     const message = `Your password reset code is: ${code}\nThis code is valid for 10 minutes.`;
//     return await this.sendSMS(phoneNumber, message);
//   }
// }

// module.exports = new SMSService();






