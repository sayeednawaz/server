import Post from '../models/Post.js';
import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';

// @desc    Create a post
// @route   POST /api/posts
export const createPost = async (req, res) => {
  try {
    const { content, mediaType, visibility, location } = req.body;
    
    let mediaUrl = null;
    let mediaPublicId = null;

    // Handle media upload if present
    if (req.file) {
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        // Upload to Cloudinary
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: 'social_media/posts',
          resource_type: 'auto'
        });
        mediaUrl = result.secure_url;
        mediaPublicId = result.public_id;
      } else {
        // Local upload (you'd handle this based on your setup)
        mediaUrl = `/uploads/${req.file.filename}`;
      }
    }

    const post = await Post.create({
      userId: req.user.id,
      content,
      mediaType: mediaUrl ? mediaType : 'text',
      mediaUrl,
      mediaPublicId,
      visibility: visibility || 'public',
      location
    });

    const populatedPost = await Post.findById(post._id)
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto');

    res.status(201).json({
      success: true,
      post: populatedPost
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all posts (feed)
// @route   GET /api/posts
export const getPosts = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get posts from followed users and user's own posts
    const user = await User.findById(req.user.id);
    const following = [...user.following, req.user.id];

    const posts = await Post.find({ userId: { $in: following } })
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Post.countDocuments({ userId: { $in: following } });

    res.json({
      posts,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      totalPosts: total
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single post
// @route   GET /api/posts/:id
export const getPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like/Unlike post
// @route   POST /api/posts/:id/like
export const likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const hasLiked = post.likes.includes(req.user.id);

    if (hasLiked) {
      // Unlike
      post.likes = post.likes.filter(id => id.toString() !== req.user.id);
    } else {
      // Like
      post.likes.push(req.user.id);
    }

    await post.save();

    const updatedPost = await Post.findById(req.params.id)
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto');

    res.json({
      success: true,
      post: updatedPost,
      liked: !hasLiked
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add comment to post
// @route   POST /api/posts/:id/comments
export const addComment = async (req, res) => {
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

    res.json({
      success: true,
      post: updatedPost
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user owns the post
    if (post.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    // Delete media from Cloudinary if exists
    if (post.mediaPublicId && process.env.CLOUDINARY_CLOUD_NAME) {
      await cloudinary.uploader.destroy(post.mediaPublicId);
    }

    await post.deleteOne();

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user posts
// @route   GET /api/posts/user/:userId
export const getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const posts = await Post.find({ userId })
      .populate('userId', 'name username profilePhoto')
      .populate('likes', 'name username profilePhoto')
      .populate('comments.userId', 'name username profilePhoto')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Post.countDocuments({ userId });

    res.json({
      posts,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      totalPosts: total
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ message: error.message });
  }
};