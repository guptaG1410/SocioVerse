import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import { Help } from '@mui/icons-material';

const HelpButton = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton onClick={() => setOpen(true)} aria-label="Help">
        <Help />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>How SocioVerse works</DialogTitle>
        <DialogContent>
          <Typography paragraph>
            Search for people by name and open their profile.
          </Typography>
          <Typography paragraph>
            Write a post, add a photo with Image, then like, comment, or share it. Share copies the post so you can paste it somewhere else.
          </Typography>
          <Typography paragraph>
            The person icon on a post adds or removes a friend. Messages are for people in your friend list. The bell shows likes, comments, friend requests, and messages.
          </Typography>
          <Typography>
            Profile views go up when someone else opens your profile. Post impressions go up when your posts show up in someone else's feed.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default HelpButton;
