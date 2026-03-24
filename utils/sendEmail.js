import nodemailer from 'nodemailer';

let transporter = null;

// Initialize email transporter only if credentials are provided
if (process.env.EMAIL_USER && 
    process.env.EMAIL_PASS && 
    process.env.EMAIL_USER !== 'your_email@gmail.com') {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
    console.log('✅ Email service initialized');
  } catch (error) {
    console.warn('⚠️ Email initialization failed, emails will be simulated');
  }
} else {
  console.log('ℹ️ Email credentials not configured, emails will be simulated (console only)');
}

export const sendEmailOTP = async (email, otp) => {
  try {
    if (transporter) {
      // Send real email
      const mailOptions = {
        from: `"Social Media App" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Email Verification OTP',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Email Verification</h2>
            <p>Thank you for registering! Please use the following OTP to verify your email:</p>
            <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; letter-spacing: 5px; font-weight: bold;">
              ${otp}
            </div>
            <p>This OTP is valid for 10 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log(`✅ Email sent to ${email}`);
    } else {
      // Simulate email sending (for development)
      console.log(`📧 [SIMULATED EMAIL] To: ${email}, OTP: ${otp}`);
      console.log(`   (In production, this would send a real email)`);
    }
    return true;
  } catch (error) {
    console.error('Email sending error:', error);
    // Don't throw error in development, just log it
    if (process.env.NODE_ENV === 'development') {
      console.log(`⚠️ Email failed but continuing (development mode)`);
      return true;
    }
    return false;
  }
};