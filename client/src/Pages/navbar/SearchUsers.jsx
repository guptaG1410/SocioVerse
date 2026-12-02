import { useEffect, useState } from 'react';
import { Box, InputBase, Typography, useTheme } from '@mui/material';
import { Search } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import FlexBetween from 'Components/FlexBetween';

const SearchUsers = ({ fullWidth = false }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const token = useSelector((state) => state.token);
  const navigate = useNavigate();
  const theme = useTheme();
  const neutralLight = theme.palette.neutral.light;
  const alt = theme.palette.background.alt;
  const main = theme.palette.neutral.main;
  const medium = theme.palette.neutral.medium;

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearched(false);
      return undefined;
    }

    const handle = setTimeout(async () => {
      const response = await fetch(`/users/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setResults(Array.isArray(data) ? data : []);
      setSearched(true);
      setOpen(true);
    }, 250);

    return () => clearTimeout(handle);
  }, [query, token]);

  const openProfile = (userId) => {
    setQuery('');
    setResults([]);
    setOpen(false);
    navigate(`/profile/${userId}`);
  };

  return (
    <Box position="relative" width={fullWidth ? '100%' : 'auto'}>
      <FlexBetween
        backgroundColor={neutralLight}
        borderRadius="9px"
        gap="1rem"
        padding="0.1rem 1.5rem"
        width={fullWidth ? '100%' : 'auto'}
      >
        <InputBase
          placeholder="Search..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          sx={{ width: fullWidth ? '100%' : '12rem' }}
        />
        <Search />
      </FlexBetween>
      {open && query.trim() && (
        <Box
          position="absolute"
          top="110%"
          left="0"
          right="0"
          zIndex="20"
          backgroundColor={alt}
          borderRadius="0.75rem"
          padding="0.5rem"
          minWidth="220px"
          boxShadow="0 8px 24px rgba(0,0,0,0.15)"
        >
          {results.map((person) => (
            <Box
              key={person._id}
              onMouseDown={() => openProfile(person._id)}
              sx={{
                padding: '0.6rem 0.75rem',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                '&:hover': { backgroundColor: neutralLight },
              }}
            >
              <Typography color={main} fontWeight="500">
                {person.firstName} {person.lastName}
              </Typography>
              <Typography color={medium} fontSize="0.75rem">
                {person.occupation || person.location}
              </Typography>
            </Box>
          ))}
          {searched && results.length === 0 && (
            <Typography color={medium} padding="0.6rem 0.75rem">
              No people found
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};

export default SearchUsers;
