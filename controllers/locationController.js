import User from '../models/User.js';
import axios from 'axios';

// @desc    Update user's current location
// @route   POST /api/location/update
export const updateCurrentLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    // Reverse geocoding to get address
    const geoResponse = await axios.get(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        currentLocation: {
          lat,
          lng,
          address: geoResponse.data.display_name,
          lastUpdated: new Date()
        },
        lastActive: new Date()
      },
      { new: true }
    ).select('-password -otp');

    res.json({
      success: true,
      currentLocation: user.currentLocation
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get nearby users
// @route   GET /api/location/nearby
export const getNearbyUsers = async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query; // radius in km
    
    // Earth's radius in km
    const earthRadius = 6371;
    
    const users = await User.find({
      _id: { $ne: req.user.id },
      'permanentLocation.lat': { $exists: true },
      'permanentLocation.lng': { $exists: true }
    }).select('name username profilePhoto permanentLocation age gender isOnline');
    
    // Filter by distance
    const nearbyUsers = users.filter(user => {
      const distance = calculateDistance(
        parseFloat(lat),
        parseFloat(lng),
        user.permanentLocation.lat,
        user.permanentLocation.lng
      );
      return distance <= parseFloat(radius);
    });
    
    res.json(nearbyUsers);
  } catch (error) {
    console.error('Get nearby users error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Helper function to calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// @desc    Get location suggestions (autocomplete)
// @route   GET /api/location/suggest
export const getLocationSuggestions = async (req, res) => {
  try {
    const { query } = req.query;
    
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=10`
    );
    
    const suggestions = response.data.map(place => ({
      lat: parseFloat(place.lat),
      lng: parseFloat(place.lon),
      address: place.display_name,
      district: place.address?.suburb || place.address?.city_district || '',
      state: place.address?.state || '',
      country: place.address?.country || ''
    }));
    
    res.json(suggestions);
  } catch (error) {
    console.error('Get location suggestions error:', error);
    res.status(500).json({ message: error.message });
  }
};