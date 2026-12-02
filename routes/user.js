import express from 'express';
import {
  getUser,
  getUserFriend,
  addRemoveFriend,
  searchUsers,
  recordProfileView,
} from '../controllers/user.js';
import { verifyToken } from '../middlewares/auth.js';

const user = express.Router();

// READ //
user.get('/search', verifyToken, searchUsers);
user.get('/:id', verifyToken, getUser);
user.post('/:id/view', verifyToken, recordProfileView);
user.get('/:id/friends', verifyToken, getUserFriend);

// UPDATE //
user.patch('/:id/:friendId', verifyToken, addRemoveFriend);

export default user;