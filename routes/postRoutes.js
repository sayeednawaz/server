import express from 'express';
import Post from '../models/Post.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protect all routes
router.use(protect);

// Create post
router.post('/', async (req, res) => {
  try {
    const { content, mediaType, mediaUrl } = req.body;
    
    const post = await Post.create({
      userId: req.user.id,
      content,
      mediaType: mediaType || 'text',
      mediaUrl
    });
    
    const populatedPost = await Post.findById(post._id)
      .populate('userId', 'name username profilePhoto');
    
    res.status(201).json({ post: populatedPost });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get posts (feed)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const posts = await Post.find()
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    res.json({ posts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user posts
router.get('/user/:userId', async (req, res) => {
  try {
    const posts = await Post.find({ userId: req.params.userId })
      .populate('userId', 'name username profilePhoto')
      .sort({ createdAt: -1 });
    
    res.json({ posts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Like/Unlike post
router.post('/:id/like', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    const hasLiked = post.likes.includes(req.user.id);
    
    if (hasLiked) {
      post.likes = post.likes.filter(id => id.toString() !== req.user.id);
    } else {
      post.likes.push(req.user.id);
    }
    
    await post.save();
    
    const updatedPost = await Post.findById(req.params.id)
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto');
    
    res.json({ post: updatedPost });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add comment
router.post('/:id/comments', async (req, res) => {
  try {
    const { text } = req.body;
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    post.comments.push({
      userId: req.user.id,
      text,
      createdAt: new Date()
    });
    
    await post.save();
    
    const updatedPost = await Post.findById(req.params.id)
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto');
    
    res.json({ post: updatedPost });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete post
router.delete('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (post.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await post.deleteOne();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;