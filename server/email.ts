import nodemailer from "nodemailer";

// In-memory OTP storage (in production, use Redis or database)
const otpStore = new Map<string, { otp: string; expiresAt: number; userData?: any }>();

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// Generate 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP email
export async function sendOTPEmail(email: string, otp: string): Promise<boolean> {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: "Email Verification OTP - AgriConnect",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #22c55e, #16a34a); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .otp-box { background: white; border: 2px dashed #22c55e; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
            .otp-code { font-size: 36px; font-weight: bold; color: #22c55e; letter-spacing: 8px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 10px 15px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🌾 AgriConnect</h1>
              <p>Email Verification</p>
            </div>
            <div class="content">
              <h2>Verify Your Email Address</h2>
              <p>Hello,</p>
              <p>Thank you for registering with AgriConnect! To complete your registration, please use the following One-Time Password (OTP):</p>
              
              <div class="otp-box">
                <p style="margin: 0; color: #666;">Your OTP Code</p>
                <p class="otp-code">${otp}</p>
                <p style="margin: 0; color: #666; font-size: 14px;">Valid for 10 minutes</p>
              </div>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong> Never share this OTP with anyone. AgriConnect staff will never ask for your OTP.
              </div>
              
              <p>If you didn't request this verification, please ignore this email.</p>
              
              <p>Best regards,<br><strong>The AgriConnect Team</strong></p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>© ${new Date().getFullYear()} AgriConnect. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        AgriConnect - Email Verification
        
        Your OTP Code: ${otp}
        
        This code is valid for 10 minutes.
        
        If you didn't request this verification, please ignore this email.
        
        - The AgriConnect Team
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`OTP sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error("Error sending OTP email:", error);
    return false;
  }
}

// Store OTP with expiration (10 minutes)
export function storeOTP(email: string, otp: string, userData?: any): void {
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  otpStore.set(email.toLowerCase(), { otp, expiresAt, userData });
}

// Verify OTP
export function verifyOTP(email: string, otp: string): { valid: boolean; userData?: any; message: string } {
  const stored = otpStore.get(email.toLowerCase());
  
  if (!stored) {
    return { valid: false, message: "No OTP found. Please request a new one." };
  }
  
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(email.toLowerCase());
    return { valid: false, message: "OTP has expired. Please request a new one." };
  }
  
  if (stored.otp !== otp) {
    return { valid: false, message: "Invalid OTP. Please try again." };
  }
  
  // OTP is valid - get userData and delete the entry
  const userData = stored.userData;
  otpStore.delete(email.toLowerCase());
  return { valid: true, userData, message: "OTP verified successfully!" };
}

// Clear expired OTPs (call periodically)
export function clearExpiredOTPs(): void {
  const now = Date.now();
  const emails = Array.from(otpStore.keys());
  for (const email of emails) {
    const data = otpStore.get(email);
    if (data && now > data.expiresAt) {
      otpStore.delete(email);
    }
  }
}

// Check if OTP exists for email
export function hasActiveOTP(email: string): boolean {
  const stored = otpStore.get(email.toLowerCase());
  if (!stored) return false;
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(email.toLowerCase());
    return false;
  }
  return true;
}

// Start cleanup interval (every 5 minutes)
setInterval(clearExpiredOTPs, 5 * 60 * 1000);
