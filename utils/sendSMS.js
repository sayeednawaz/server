import twilio from 'twilio';

let client = null;

// Initialize Twilio client only if credentials are provided
if (process.env.TWILIO_ACCOUNT_SID && 
    process.env.TWILIO_AUTH_TOKEN && 
    process.env.TWILIO_PHONE_NUMBER &&
    process.env.TWILIO_ACCOUNT_SID !== 'your_twilio_account_sid' &&
    process.env.TWILIO_AUTH_TOKEN !== 'your_twilio_auth_token') {
  try {
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('✅ Twilio SMS service initialized');
  } catch (error) {
    console.warn('⚠️ Twilio initialization failed, SMS will be simulated');
  }
} else {
  console.log('ℹ️ Twilio credentials not configured, SMS will be simulated (console only)');
}

export const sendSMSOTP = async (phone, otp) => {
  try {
    if (client) {
      // Send real SMS
      await client.messages.create({
        body: `Your verification OTP is: ${otp}. Valid for 10 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phone.startsWith('+') ? phone : `+91${phone}` // Assuming Indian numbers
      });
      console.log(`✅ SMS sent to ${phone}`);
    } else {
      // Simulate SMS sending (for development)
      console.log(`📱 [SIMULATED SMS] To: ${phone}, OTP: ${otp}`);
      console.log(`   (In production, this would send a real SMS)`);
    }
    return true;
  } catch (error) {
    console.error('SMS sending error:', error);
    // Don't throw error in development, just log it
    if (process.env.NODE_ENV === 'development') {
      console.log(`⚠️ SMS failed but continuing (development mode)`);
      return true;
    }
    return false;
  }
};