import React, { useState } from 'react';
import {
  ChatBubbleOutlineOutlined,
  FavoriteBorderOutlined,
  FavoriteOutlined,
  ShareOutlined,
} from '@mui/icons-material';
import {
  Typography,
  Box,
  Divider,
  IconButton,
  InputBase,
  Button,
  useTheme,
} from '@mui/material';
import FlexBetween from 'Components/FlexBetween';
import WidgetWrapper from 'Components/WidgetWrapper';
import Friends from 'Components/Friends';
import { setPost } from 'state';
import { useDispatch, useSelector } from 'react-redux';

const PostWidget = ({
  postId,
  postUserId,
  name,
  location,
  description,
  picturePath,
  userPicturePath,
  likes,
  comments,
}) => {
  const [isComments, setIsComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [shareNotice, setShareNotice] = useState('');
  const dispatch = useDispatch();
  const token = useSelector((state) => state.token);
  const loggedInUserId = useSelector((state) => state.user._id);
  const safeLikes = likes || {};
  const safeComments = Array.isArray(comments) ? comments : [];
  const isLiked = Boolean(safeLikes[loggedInUserId]);
  const likeCount = Object.keys(safeLikes).length;
  const { palette } = useTheme();
  const main = palette.neutral.main;
  const medium = palette.neutral.medium;
  const primary = palette.primary.main;

  const patchLike = async () => {
    const response = await fetch(`/posts/${postId}/like`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: loggedInUserId }),
    });

    const updatedPost = await response.json();
    if (response.ok && updatedPost?._id) dispatch(setPost({ post: updatedPost }));
  };

  const submitComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    const response = await fetch(`/posts/${postId}/comment`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });
    const updatedPost = await response.json();
    if (response.ok && updatedPost?._id) {
      dispatch(setPost({ post: updatedPost }));
      setCommentText('');
      setIsComments(true);
    }
  };

  const sharePost = async () => {
    const link = `${window.location.origin}/profile/${postUserId}`;
    const text = description ? `${name}: ${description}\n${link}` : link;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (error) {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        copied = document.execCommand('copy');
        area.remove();
      } catch (fallbackError) {
        copied = false;
      }
    }
    setShareNotice(copied ? 'Copied' : 'Copy this link: ' + link);
    setTimeout(() => setShareNotice(''), 2500);
  };

  const commentLabel = (comment) => {
    if (typeof comment === 'string') return { who: '', text: comment };
    return {
      who: [comment?.firstName, comment?.lastName].filter(Boolean).join(' '),
      text: comment?.text || '',
    };
  };

  return (
    <WidgetWrapper m="2rem 0">
      <Friends
        friendId={postUserId}
        name={name}
        subtitle={location}
        userPicturePath={userPicturePath}
      />
      <Typography color={main} sx={{ mt: '1rem' }}>
        {description}
      </Typography>
      {picturePath && (
        <img
          width="100%"
          height="auto"
          alt="Post"
          style={{ borderRadius: '0.75rem', marginTop: '0.75rem' }}
          src={`/assets/${picturePath}`}
        />
      )}
      <FlexBetween mt="0.25rem">
        <FlexBetween gap="1rem">
          {/* LIKE SECTION */}
          <FlexBetween gap="0.3rem">
            <IconButton onClick={patchLike}>
              {isLiked ? (
                <FavoriteOutlined sx={{ color: primary }} />
              ) : (
                <FavoriteBorderOutlined />
              )}
            </IconButton>
            <Typography>{likeCount}</Typography>
          </FlexBetween>
          {/* COMMENTS SECTION */}
          <FlexBetween gap="0.3rem">
            <IconButton onClick={() => setIsComments(!isComments)}>
              <ChatBubbleOutlineOutlined />
            </IconButton>
            <Typography>{safeComments.length}</Typography>
          </FlexBetween>
        </FlexBetween>

        <FlexBetween gap="0.4rem">
          {shareNotice && (
            <Typography fontSize="0.75rem" color={medium}>
              {shareNotice}
            </Typography>
          )}
          <IconButton onClick={sharePost} aria-label="Share post">
            <ShareOutlined />
          </IconButton>
        </FlexBetween>
      </FlexBetween>
      {isComments && (
        <Box mt="0.5rem">
          {safeComments.map((comment, idx) => {
            const { who, text } = commentLabel(comment);
            return (
              <Box key={`${postId}-${idx}`}>
                <Divider />
                <Typography sx={{ color: main, m: '0.5rem 0', pl: '1rem' }}>
                  {who && (
                    <Box component="span" fontWeight="600">
                      {who}:{' '}
                    </Box>
                  )}
                  {text}
                </Typography>
              </Box>
            );
          })}
          <Divider />
          <FlexBetween gap="0.5rem" mt="0.75rem">
            <InputBase
              placeholder="Write a comment..."
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitComment();
              }}
              sx={{
                flex: 1,
                backgroundColor: palette.neutral.light,
                borderRadius: '2rem',
                padding: '0.35rem 1rem',
              }}
            />
            <Button disabled={!commentText.trim()} onClick={submitComment}>
              Send
            </Button>
          </FlexBetween>
        </Box>
      )}
    </WidgetWrapper>
  );
};

export default PostWidget;
