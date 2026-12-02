import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Post from '../models/Posts.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

const demoPassword = 'LocalDemo123';

const people = [
  {
    firstName: 'Demo',
    lastName: 'User',
    email: 'demo@socioverse.local',
    picturePath: 'p11.jpeg',
    location: 'Bengaluru, IN',
    occupation: 'Software Engineer',
  },
  {
    firstName: 'Asha',
    lastName: 'Rao',
    email: 'asha@socioverse.local',
    picturePath: 'p6.jpeg',
    location: 'Mumbai, IN',
    occupation: 'Product Designer',
  },
];

await mongoose.connect(process.env.MONGODB_URL, {
  serverSelectionTimeoutMS: 8000,
});

const password = hashPassword(demoPassword);
const users = [];

for (const person of people) {
  let user = await User.findOne({ email: person.email });
  if (!user) {
    user = await User.create({
      ...person,
      password,
      friends: [],
      viewedProfile: 120,
      impression: 340,
    });
    console.log('created', person.email);
  } else {
    console.log('exists', person.email);
  }
  users.push(user);
}

const [demo, asha] = users;
const demoId = demo._id.toString();
const ashaId = asha._id.toString();

if (!demo.friends.map(String).includes(ashaId)) {
  demo.friends.push(ashaId);
  asha.friends.push(demoId);
  await demo.save();
  await asha.save();
  console.log('linked demo and asha as friends');
}

const existingPosts = await Post.countDocuments({
  userId: { $in: [demoId, ashaId] },
});

if (existingPosts === 0) {
  await Post.insertMany([
    {
      userId: demoId,
      firstName: demo.firstName,
      lastName: demo.lastName,
      location: demo.location,
      description: 'Local SocioVerse is up. This post lives in MongoDB on this machine.',
      picturePath: 'post1.jpeg',
      userPicturePath: demo.picturePath,
      likes: {},
      comment: [],
    },
    {
      userId: ashaId,
      firstName: asha.firstName,
      lastName: asha.lastName,
      location: asha.location,
      description: 'Friend list, likes, and profiles all read from the local database.',
      picturePath: 'post2.jpeg',
      userPicturePath: asha.picturePath,
      likes: { [demoId]: true },
      comment: [],
    },
  ]);
  console.log('seeded posts');
} else {
  console.log('posts already present', existingPosts);
}

await mongoose.disconnect();
console.log('seed complete');
