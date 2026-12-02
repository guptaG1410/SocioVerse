import Post from '../models/Posts.js';
import User from '../models/User.js';
import { saveImage } from '../utils/images.js';
import { notify } from './notifications.js';

const recordImpressions = async (posts, viewerId) => {
  const authorIds = [
    ...new Set(
      posts
        .map((post) => String(post.userId))
        .filter((authorId) => authorId && authorId !== String(viewerId))
    ),
  ];
  if (!authorIds.length) return;
  await User.updateMany({ _id: { $in: authorIds } }, { $inc: { impression: 1 } });
};

export const createPost = async (req, res) => {
  try {
    const userId = String(req.user.id);
    const description = String(req.body.description || '').trim();
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!description && !req.file) {
      return res.status(400).json({ error: 'Write something or add a photo' });
    }

    const storedPicture = req.file ? await saveImage(req.file) : '';
    const newPost = new Post({
      userId,
      firstName: user.firstName,
      lastName: user.lastName,
      location: user.location,
      description,
      picturePath: storedPicture,
      userPicturePath: user.picturePath,
      likes: {},
      comment: [],
    });
    await newPost.save();
    // Grabing all posts and sending them to frontend //
    const post = await Post.find().sort({ createdAt: -1 });
    res.status(201).json(post);
  } catch (error) {
    res.status(error.status || 409).json({ error: error.message });
  }
};

// READ //
export const getFeedPosts = async (req, res) => {
  try {
    const post = await Post.find().sort({ createdAt: -1 });
    await recordImpressions(post, req.user.id);
    res.status(200).json(post);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

export const getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    const post = await Post.find({ userId }).sort({ createdAt: -1 });
    await recordImpressions(post, req.user.id);
    res.status(200).json(post);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

// UPDATE //

export const likePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = String(req.user.id);
    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!post.likes) post.likes = new Map();
    const isLiked = post.likes.get(userId);
    if (isLiked) {
      post.likes.delete(userId);
    } else {
      post.likes.set(userId, true);
      const actor = await User.findById(userId).select('firstName lastName');
      const actorName = `${actor.firstName} ${actor.lastName}`;
      await notify({
        userId: post.userId,
        actorId: userId,
        actorName,
        type: 'like',
        text: `${actorName} liked your post`,
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      { likes: post.likes },
      { new: true }
    );

    res.status(200).json(updatedPost);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

export const commentOnPost = async (req, res) => {
  try {
    const { id } = req.params;
    const text = String(req.body.text || '').trim().slice(0, 300);
    if (!text) return res.status(400).json({ error: 'Write a comment first' });

    const userId = String(req.user.id);
    const [post, actor] = await Promise.all([
      Post.findById(id),
      User.findById(userId).select('firstName lastName'),
    ]);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!actor) return res.status(404).json({ message: 'User not found' });
    if (!Array.isArray(post.comment)) post.comment = [];

    post.comment.push({
      userId,
      firstName: actor.firstName,
      lastName: actor.lastName,
      text,
      createdAt: new Date().toISOString(),
    });
    await post.save();

    const actorName = `${actor.firstName} ${actor.lastName}`;
    await notify({
      userId: post.userId,
      actorId: userId,
      actorName,
      type: 'comment',
      text: `${actorName} commented: ${text}`,
    });

    res.status(201).json(post);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
};
