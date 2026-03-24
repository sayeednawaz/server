import express from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Update location
router.post('/update', async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        currentLocation: {
          lat,
          lng,
          lastUpdated: new Date()
        }
      },
      { new: true }
    );
    
    res.json({ currentLocation: user.currentLocation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get nearby users
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    
    // Simple implementation - return all users
    const users = await User.find({
      _id: { $ne: req.user.id },
      'permanentLocation.lat': { $exists: true }
    }).select('name username profilePhoto permanentLocation age gender');
    
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get location suggestions
router.get('/suggest', async (req, res) => {
  try {
    const { query } = req.query;
    
    // Mock suggestions for now
    const suggestions = [
      { lat: 28.6139, lng: 77.2090, address: 'New Delhi, India', district: 'New Delhi', state: 'Delhi' },
      { lat: 19.0760, lng: 72.8777, address: 'Mumbai, India', district: 'Mumbai', state: 'Maharashtra' },
      { lat: 22.5726, lng: 88.3639, address: 'Kolkata, India', district: 'Kolkata', state: 'West Bengal' }
    ];
    
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;