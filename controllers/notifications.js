import Notification from '../models/Notification.js';

export const notify = async ({ userId, actorId, actorName, type, text }) => {
  try {
    if (!userId || String(userId) === String(actorId)) return;
    await Notification.create({
      userId: String(userId),
      actorId: String(actorId),
      actorName: actorName || '',
      type,
      text,
    });
  } catch (error) {
    console.error('Could not save notification');
  }
};

export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: String(req.user.id) })
      .sort({ createdAt: -1 })
      .limit(30);
    res.status(200).json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const markNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: String(req.user.id), read: false },
      { read: true }
    );
    res.status(200).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
