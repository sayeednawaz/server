import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// Simplified registration (no OTP for development)
export const registerDev = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      age,
      gender,
      dob,
      permanentLocation,
      username,
      bio
    } = req.body;

    // Check if user exists
    const userExists = await User.findOne({
      $or: [{ email }, { phone }]
    });

    if (userExists) {
      return res.status(400).json({
        message: 'User already exists with this email or phone number'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user (auto-verified for development)
    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      age,
      gender,
      dob,
      permanentLocation,
      username,
      bio,
      profilePhoto: req.body.profilePhoto || 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
      isVerified: true // Auto-verify for development
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        username: user.username,
        profilePhoto: user.profilePhoto,
        permanentLocation: user.permanentLocation,
        age: user.age,
        gender: user.gender,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      message: error.message || 'Registration failed'
    });
  }
};

// Simplified login
export const loginDev = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    const user = await User.findOne({
      $or: [{ email: emailOrPhone }, { phone: emailOrPhone }]
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Update last active and online status
    user.lastActive = new Date();
    user.isOnline = true;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        username: user.username,
        profilePhoto: user.profilePhoto,
        permanentLocation: user.permanentLocation,
        age: user.age,
        gender: user.gender,
        bio: user.bio,
        followers: user.followers,
        following: user.following
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message });
  }
};