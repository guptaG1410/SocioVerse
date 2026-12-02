import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import {
  getConversations,
  getThread,
  sendMessage,
} from '../controllers/messages.js';

const messages = express.Router();

messages.get('/', verifyToken, getConversations);
messages.get('/:userId', verifyToken, getThread);
messages.post('/', verifyToken, sendMessage);

export default messages;
