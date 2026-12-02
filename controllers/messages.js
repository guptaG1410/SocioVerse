import Message from '../models/Message.js';
import User from '../models/User.js';
import { notify } from './notifications.js';

const personShape = (user) => ({
  _id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  occupation: user.occupation,
  picturePath: user.picturePath,
});

export const getConversations = async (req, res) => {
  try {
    const me = String(req.user.id);
    const meUser = await User.findById(me);
    const messages = await Message.find({
      $or: [{ from: me }, { to: me }],
    }).sort({ createdAt: -1 });

    const lastByUser = new Map();
    for (const message of messages) {
      const otherId = message.from === me ? message.to : message.from;
      if (!lastByUser.has(otherId)) lastByUser.set(otherId, message);
    }

    const ids = new Set(lastByUser.keys());
    for (const friendId of meUser?.friends || []) {
      const key = friendId.toString();
      if (key !== me) ids.add(key);
    }

    const people = await User.find({ _id: { $in: [...ids] } }).select(
      'firstName lastName occupation picturePath'
    );

    const conversations = people
      .map((person) => {
        const last = lastByUser.get(String(person._id));
        return {
          user: personShape(person),
          lastText: last?.text || '',
          updatedAt: last?.createdAt || null,
        };
      })
      .sort(
        (a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)
      );

    res.status(200).json(conversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getThread = async (req, res) => {
  try {
    const me = String(req.user.id);
    const other = String(req.params.userId);
    const messages = await Message.find({
      $or: [
        { from: me, to: other },
        { from: other, to: me },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(100);
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const me = String(req.user.id);
    const to = String(req.body.to || '');
    const text = String(req.body.text || '').trim().slice(0, 1000);
    if (!text) return res.status(400).json({ error: 'Write a message first' });
    if (!to || to === me) {
      return res.status(400).json({ error: "You can't message yourself" });
    }

    const [recipient, actor] = await Promise.all([
      User.findById(to).select('firstName'),
      User.findById(me).select('firstName lastName'),
    ]);
    if (!recipient) return res.status(404).json({ error: 'User not found' });

    const message = await Message.create({ from: me, to, text });
    const actorName = `${actor.firstName} ${actor.lastName}`;
    await notify({
      userId: to,
      actorId: me,
      actorName,
      type: 'message',
      text: `${actorName} sent you a message`,
    });
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
