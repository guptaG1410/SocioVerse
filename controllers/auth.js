import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { saveImage } from '../utils/images.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const publicUser = (userDoc) => {
  const user = userDoc.toObject();
  delete user.password;
  return user;
};

// REGISTERING USER //
// ---It should be async as we are dealing with mongo DB.
export const register = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      picturePath,
      friends,
      location,
      occupation,
    } = req.body;

    const passwordHash = hashPassword(password);
    const storedPicture = req.file ? await saveImage(req.file) : picturePath;

    const newUser = new User({
      firstName,
      lastName,
      email,
      password: passwordHash,
      picturePath: storedPicture,
      friends,
      location,
      occupation,
      viewedProfile: 0,
      impression: 0,
    });

    const savedUser = await newUser.save();
    res.status(201).json(publicUser(savedUser));
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists. Log in instead.' });
    }
    res.status(error.status || 500).json({ error: error.message });
  }
};

// LOGIN USER //
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email }).select('+password');
    if (!user)
      return res.status(400).json({ message: "User doesn't exists !!" });

    const isPassMatch = verifyPassword(password, user.password);
    if (!isPassMatch)
      return res.status(400).json({ message: 'Invalid Credentials :(' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, {
      expiresIn: '7d',
    });
    res.status(200).json({ token, user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
