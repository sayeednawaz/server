import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

// Load env variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
  }
});

// Basic middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import routes with error handling
let authRoutes, userRoutes, postRoutes, chatRoutes, locationRoutes;

try {
  authRoutes = (await import('./routes/authRoutes.js')).default;
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Error loading auth routes:', error.message);
  authRoutes = (req, res) => res.status(501).json({ message: 'Auth routes not available' });
}

try {
  userRoutes = (await import('./routes/userRoutes.js')).default;
  console.log('✅ User routes loaded');
} catch (error) {
  console.error('❌ Error loading user routes:', error.message);
  userRoutes = (req, res) => res.status(501).json({ message: 'User routes not available' });
}

try {
  postRoutes = (await import('./routes/postRoutes.js')).default;
  console.log('✅ Post routes loaded');
} catch (error) {
  console.error('❌ Error loading post routes:', error.message);
  postRoutes = (req, res) => res.status(501).json({ message: 'Post routes not available' });
}

try {
  chatRoutes = (await import('./routes/chatRoutes.js')).default;
  console.log('✅ Chat routes loaded');
} catch (error) {
  console.error('❌ Error loading chat routes:', error.message);
  chatRoutes = (req, res) => res.status(501).json({ message: 'Chat routes not available' });
}

try {
  locationRoutes = (await import('./routes/locationRoutes.js')).default;
  console.log('✅ Location routes loaded');
} catch (error) {
  console.error('❌ Error loading location routes:', error.message);
  locationRoutes = (req, res) => res.status(501).json({ message: 'Location routes not available' });
}

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/location', locationRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'Server is running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    routes: {
      auth: !!authRoutes,
      users: !!userRoutes,
      posts: !!postRoutes,
      chat: !!chatRoutes,
      location: !!locationRoutes
    }
  });
});

// Simple test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.set('io', io);

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/social_media_app');
    console.log('✅ MongoDB connected successfully');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    console.log('⚠️ Please make sure MongoDB is installed and running');
    return false;
  }
};

// Start server
const startServer = async () => {
  await connectDB();
  
  const PORT = process.env.PORT || 5000;
  httpServer.listen(PORT, () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`📍 http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`💬 Socket.io server ready`);
  });
};

startServer();