import express from 'express';
import {
  searchUsers,
  getUserProfile,
  updateProfile,
  getMapLocations,
  followUser,
  unfollowUser
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // All routes require authentication

router.get('/search', searchUsers);
router.get('/map-locations', getMapLocations);
router.get('/profile', getUserProfile);
router.get('/:id', getUserProfile);
router.put('/profile', updateProfile);
router.post('/follow/:id', followUser);
router.post('/unfollow/:id', unfollowUser);

export default router;