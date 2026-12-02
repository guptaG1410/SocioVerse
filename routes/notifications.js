import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import {
  getNotifications,
  markNotificationsRead,
} from '../controllers/notifications.js';

const notifications = express.Router();

notifications.get('/', verifyToken, getNotifications);
notifications.patch('/read', verifyToken, markNotificationsRead);

export default notifications;
