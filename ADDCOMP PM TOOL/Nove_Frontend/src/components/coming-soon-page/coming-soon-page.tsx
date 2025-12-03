import { Box, Typography, Container } from '@mui/material';

interface ComingSoonPageProps {
  title?: string;
  description?: string;
}

export default function ComingSoonPage({ 
  title = 'Coming Soon', 
  description = 'This feature is under development' 
}: ComingSoonPageProps) {
  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          textAlign: 'center',
        }}
      >
        <Typography variant="h4" gutterBottom>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {description}
        </Typography>
      </Box>
    </Container>
  );
}
