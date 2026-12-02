import React, { useEffect, useState } from 'react'
import { Typography, Box, useTheme } from "@mui/material";
import Friends from "Components/Friends";
import WidgetWrapper from "Components/WidgetWrapper";
import { useDispatch, useSelector } from 'react-redux';
import { setFriends } from 'state';

const FriendListWidget = ({userId}) => {
    const dispatch = useDispatch();
    const { palette } = useTheme();
    const token = useSelector((state) => state.token);
    const loggedInUserId = useSelector((state) => state.user._id);
    const myFriends = useSelector((state) => state.user.friends);
    const [profileFriends, setProfileFriends] = useState([]);
    const isOwnList = String(userId) === String(loggedInUserId);
  
    const getFriends = async () => {
      const response = await fetch(
        `/users/${userId}/friends`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (!Array.isArray(data)) return;
      if (isOwnList) dispatch(setFriends({ friends: data }));
      else setProfileFriends(data);
    };
  
    useEffect(() => {
      getFriends();
    }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

    const friends = isOwnList ? myFriends : profileFriends;
  
    return (
      <WidgetWrapper>
        <Typography
          color={palette.neutral.dark}
          variant="h5"
          fontWeight="500"
          sx={{ mb: "1.5rem" }}
        >
          Friend List
        </Typography>
        <Box display="flex" flexDirection="column" gap="1.5rem">
          {(Array.isArray(friends) ? friends : []).map((friend) => (
            <Friends
              key={friend._id}
              friendId={friend._id}
              name={`${friend.firstName} ${friend.lastName}`}
              subtitle={friend.occupation}
              userPicturePath={friend.picturePath}
            />
          ))}
        </Box>
      </WidgetWrapper>
  )
}

export default FriendListWidget
