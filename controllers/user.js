import User from '../models/User.js';
import { notify } from './notifications.js';

// READ //
const uniqueFriendIds = (ids, selfId) => {
  const seen = new Set();
  return (ids || []).filter((existingId) => {
    const key = existingId.toString();
    if (key === selfId || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const formatFriend = ({
  _id,
  firstName,
  lastName,
  occupation,
  location,
  picturePath,
}) => ({ _id, firstName, lastName, occupation, location, picturePath });

export const searchUsers = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) return res.status(200).json([]);
    const safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    const users = await User.find({
      $or: [{ firstName: regex }, { lastName: regex }],
    })
      .select('firstName lastName occupation location picturePath')
      .limit(8);
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const recordProfileView = async (req, res) => {
  try {
    const { id } = req.params;
    if (String(req.user.id) === String(id)) {
      return res.status(200).json({ viewedProfile: null });
    }
    const user = await User.findByIdAndUpdate(
      id,
      { $inc: { viewedProfile: 1 } },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.status(200).json({ viewedProfile: user.viewedProfile });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

export const getUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const safeUser = user.toObject();
    safeUser.friends = uniqueFriendIds(safeUser.friends, id);
    res.status(200).json(safeUser);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

export const getUserFriend = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const friends = await Promise.all(
      uniqueFriendIds(user.friends, id).map((friendId) => User.findById(friendId))
    );

    res.status(200).json(friends.filter(Boolean).map(formatFriend));
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

// UPDATE //

export const addRemoveFriend = async (req, res) => {
  try {
    const { id, friendId } = req.params;
    const user = await User.findById(id);
    const friend = await User.findById(friendId);
    if (!user || !friend)
      return res.status(404).json({ message: 'User not found' });
    if (String(req.user.id) !== String(id)) {
      return res.status(403).json({ message: 'You can only update your own friend list' });
    }
    if (id === friendId)
      return res.status(400).json({ message: "You can't add yourself" });

    user.friends = uniqueFriendIds(user.friends, id);
    friend.friends = uniqueFriendIds(friend.friends, friendId);

    // Keep the friendship on both users, whether the stored id is a string or an ObjectId.
    const alreadyFriends = (user.friends || []).some(
      (existingId) => existingId.toString() === friendId
    );
    if (alreadyFriends) {
      user.friends = user.friends.filter(
        (existingId) => existingId.toString() !== friendId
      );
      friend.friends = (friend.friends || []).filter(
        (existingId) => existingId.toString() !== id
      );
    } else {
      user.friends.push(friendId);
      friend.friends.push(id);
      const actorName = `${user.firstName} ${user.lastName}`;
      await notify({
        userId: friendId,
        actorId: id,
        actorName,
        type: 'friend',
        text: `${actorName} added you as a friend`,
      });
    }

    await user.save();
    await friend.save();

    const friends = await Promise.all(
      user.friends.map((existingId) => User.findById(existingId))
    );

    res.status(200).json(friends.filter(Boolean).map(formatFriend));
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};
