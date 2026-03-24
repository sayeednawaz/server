import express from 'express';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'Auth routes are working!' });
});

// Register route - simplified version
router.post('/register', async (req, res) => {
  try {
    console.log('📝 Registration request received:', req.body);
    
    const { name, email, phone, password, age, gender, dob, permanentLocation, username } = req.body;
    
    // Validate required fields
    if (!name || !email || !phone || !password || !age || !gender || !dob) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ 
        message: 'Please provide all required fields: name, email, phone, password, age, gender, dob' 
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [{ email }, { phone }] 
    });
    
    if (existingUser) {
      console.log('❌ User already exists with email:', email);
      return res.status(400).json({ message: 'User already exists with this email or phone number' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create username if not provided
    const finalUsername = username || name.toLowerCase().replace(/\s/g, '') + Math.floor(Math.random() * 10000);
    
    // Create user
    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      age: parseInt(age),
      gender,
      dob: new Date(dob),
      permanentLocation: permanentLocation || {
        lat: 28.6139,
        lng: 77.2090,
        address: 'New Delhi, India',
        district: 'New Delhi',
        state: 'Delhi',
        country: 'India'
      },
      username: finalUsername,
      profilePhoto: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png',
      isVerified: true, // Auto-verify for testing
      isOnline: true,
      lastActive: new Date()
    });
    
    console.log('✅ User created successfully:', user._id);
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id }, 
      process.env.JWT_SECRET || 'your_secret_key_here_12345',
      { expiresIn: '30d' }
    );
    
    // Return user data (without password)
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      username: user.username,
      profilePhoto: user.profilePhoto,
      permanentLocation: user.permanentLocation,
      age: user.age,
      gender: user.gender,
      bio: user.bio || ''
    };
    
    console.log('📤 Sending response with token');
    
    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: userData
    });
    
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      message: error.message || 'Registration failed. Please try again.' 
    });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    console.log('🔐 Login request received:', req.body);
    
    const { emailOrPhone, password } = req.body;
    
    if (!emailOrPhone || !password) {
      return res.status(400).json({ message: 'Please provide email/phone and password' });
    }
    
    const user = await User.findOne({
      $or: [{ email: emailOrPhone }, { phone: emailOrPhone }]
    });
    
    if (!user) {
      console.log('❌ User not found:', emailOrPhone);
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('❌ Invalid password for user:', emailOrPhone);
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Update last active
    user.lastActive = new Date();
    user.isOnline = true;
    await user.save();
    
    const token = jwt.sign(
      { id: user._id }, 
      process.env.JWT_SECRET || 'your_secret_key_here_12345',
      { expiresIn: '30d' }
    );
    
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      username: user.username,
      profilePhoto: user.profilePhoto,
      permanentLocation: user.permanentLocation,
      age: user.age,
      gender: user.gender,
      bio: user.bio || ''
    };
    
    console.log('✅ Login successful for:', user.email);
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userData
    });
    
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Verify OTP (simplified - auto-verify for testing)
router.post('/verify-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // For testing, accept any 6-digit OTP
    if (otp && otp.length === 6) {
      user.isVerified = true;
      await user.save();
      
      const token = jwt.sign(
        { id: user._id }, 
        process.env.JWT_SECRET || 'your_secret_key_here_12345',
        { expiresIn: '30d' }
      );
      
      const userData = {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        username: user.username,
        profilePhoto: user.profilePhoto,
        permanentLocation: user.permanentLocation
      };
      
      return res.json({
        success: true,
        message: 'Verification successful',
        token,
        user: userData
      });
    }
    
    res.status(400).json({ message: 'Invalid OTP' });
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Resend OTP
router.post('/resend-otp', async (req, res) => {
  res.json({ success: true, message: 'OTP sent successfully' });
});

// Logout
router.post('/logout', async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;