import { useEffect, useState } from 'react';
import { Badge, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { Notifications } from '@mui/icons-material';
import { useSelector } from 'react-redux';

const NotificationButton = () => {
  const token = useSelector((state) => state.token);
  const [anchor, setAnchor] = useState(null);
  const [items, setItems] = useState([]);

  const load = async () => {
    const response = await fetch('/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    setItems(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openMenu = async (event) => {
    setAnchor(event.currentTarget);
    await load();
    await fetch('/notifications/read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems((current) => current.map((item) => ({ ...item, read: true })));
  };

  const unread = items.filter((item) => !item.read).length;

  return (
    <>
      <IconButton onClick={openMenu} aria-label="Notifications">
        {unread > 0 ? (
          <Badge color="error" badgeContent={unread}>
            <Notifications />
          </Badge>
        ) : (
          <Notifications />
        )}
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        PaperProps={{ sx: { width: 320, maxHeight: 420 } }}
      >
        {items.length === 0 && (
          <MenuItem disabled>No notifications yet</MenuItem>
        )}
        {items.map((item) => (
          <MenuItem key={item._id} sx={{ whiteSpace: 'normal', alignItems: 'flex-start' }}>
            <Typography fontSize="0.9rem">{item.text}</Typography>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default NotificationButton;
