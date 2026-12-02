import React from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import Navbar from 'Pages/navbar/Navbar';
import FriendListWidget from 'Pages/widgets/FriendListWidget';
import MyPostWidget from 'Pages/widgets/MyPostWidget';
import PostsWidget from 'Pages/widgets/PostsWidget';
import UserWidget from 'Pages/widgets/UserWidget';

const ProfilePage = () => {
  const [user, setUser] = useState(null);
  const { userId } = useParams();
  const token = useSelector((state) => state.token);
  const loggedInUserId = useSelector((state) => state.user._id);
  const isOwnProfile = String(userId) === String(loggedInUserId);
  const isNonMobileScreens = useMediaQuery('(min-width:1000px)');

  useEffect(() => {
    let cancelled = false;
    setUser(null);
    (async () => {
      const response = await fetch(`/users/${userId}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!cancelled) setUser(data);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, token]);

  if (!user) return null;

  return (
    <Box>
      <Navbar />
      <Box
        width="100%"
        padding="2rem 6%"
        display={isNonMobileScreens ? 'flex' : 'block'}
        gap="2rem"
        justifyContent="center"
      >
        <Box flexBasis={isNonMobileScreens ? '26%' : undefined}>
          <UserWidget userId={userId} picturePath={user.picturePath} />
          <Box m="2rem 0" />
          <FriendListWidget userId={userId} />
        </Box>
        <Box
          flexBasis={isNonMobileScreens ? '42%' : undefined}
          mt={isNonMobileScreens ? undefined : '2rem'}
        >
          {isOwnProfile && <MyPostWidget picturePath={user.picturePath} />}
          {isOwnProfile && <Box m="2rem 0" />}
          <PostsWidget userId={userId} isProfile />
        </Box>
      </Box>
    </Box>
  );
};

export default ProfilePage;
