import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  InputBase,
  Typography,
  useTheme,
} from '@mui/material';
import { ArrowBack, Close } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import FlexBetween from 'Components/FlexBetween';
import UserImage from 'Components/UserImage';

const MessageDrawer = ({ open, onClose }) => {
  const token = useSelector((state) => state.token);
  const myId = useSelector((state) => state.user?._id);
  const theme = useTheme();
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [thread, setThread] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const loadConversations = async () => {
    const response = await fetch('/messages', { headers: authHeaders });
    const data = await response.json();
    setConversations(Array.isArray(data) ? data : []);
  };

  const loadThread = async (userId) => {
    const response = await fetch(`/messages/${userId}`, { headers: authHeaders });
    const data = await response.json();
    setThread(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    if (!open) return undefined;
    setActive(null);
    setDraft('');
    setError('');
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const openThread = async (conversation) => {
    setActive(conversation.user);
    setDraft('');
    setError('');
    await loadThread(conversation.user._id);
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || !active) return;
    const response = await fetch('/messages', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ to: active._id, text }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || 'Message could not be sent');
      return;
    }
    setDraft('');
    setThread((current) => [...current, data]);
    loadConversations();
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box
        width="min(100vw, 380px)"
        height="100%"
        display="flex"
        flexDirection="column"
        backgroundColor={theme.palette.background.default}
      >
        <FlexBetween padding="1rem">
          <FlexBetween gap="0.5rem">
            {active && (
              <IconButton onClick={() => setActive(null)}>
                <ArrowBack />
              </IconButton>
            )}
            <Typography variant="h5" fontWeight="600">
              {active ? `${active.firstName} ${active.lastName}` : 'Messages'}
            </Typography>
          </FlexBetween>
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </FlexBetween>
        <Divider />

        {!active ? (
          <Box padding="0.5rem" overflow="auto">
            {conversations.length === 0 && (
              <Typography color={theme.palette.neutral.medium} padding="1rem">
                Add a friend, then send them a message from here.
              </Typography>
            )}
            {conversations.map((conversation) => (
              <FlexBetween
                key={conversation.user._id}
                padding="0.75rem"
                gap="0.75rem"
                onClick={() => openThread(conversation)}
                sx={{
                  cursor: 'pointer',
                  borderRadius: '0.5rem',
                  '&:hover': { backgroundColor: theme.palette.neutral.light },
                }}
              >
                <UserImage image={conversation.user.picturePath} size="42px" />
                <Box flex="1">
                  <Typography fontWeight="500">
                    {conversation.user.firstName} {conversation.user.lastName}
                  </Typography>
                  <Typography color={theme.palette.neutral.medium} fontSize="0.8rem">
                    {conversation.lastText || 'Start a conversation'}
                  </Typography>
                </Box>
              </FlexBetween>
            ))}
          </Box>
        ) : (
          <>
            <Box flex="1" overflow="auto" padding="1rem" display="flex" flexDirection="column" gap="0.6rem">
              {thread.map((message) => {
                const mine = String(message.from) === String(myId);
                return (
                  <Box
                    key={message._id}
                    alignSelf={mine ? 'flex-end' : 'flex-start'}
                    maxWidth="80%"
                    padding="0.55rem 0.8rem"
                    borderRadius="0.75rem"
                    backgroundColor={mine ? theme.palette.primary.main : theme.palette.neutral.light}
                    color={mine ? theme.palette.background.alt : theme.palette.neutral.main}
                  >
                    <Typography fontSize="0.9rem">{message.text}</Typography>
                  </Box>
                );
              })}
            </Box>
            {error && (
              <Typography color="error" padding="0 1rem" fontSize="0.8rem">
                {error}
              </Typography>
            )}
            <FlexBetween gap="0.5rem" padding="1rem">
              <InputBase
                placeholder="Write a message..."
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') send();
                }}
                sx={{
                  flex: 1,
                  backgroundColor: theme.palette.neutral.light,
                  borderRadius: '2rem',
                  padding: '0.4rem 1rem',
                }}
              />
              <Button disabled={!draft.trim()} onClick={send}>
                Send
              </Button>
            </FlexBetween>
          </>
        )}
      </Box>
    </Drawer>
  );
};

export default MessageDrawer;
