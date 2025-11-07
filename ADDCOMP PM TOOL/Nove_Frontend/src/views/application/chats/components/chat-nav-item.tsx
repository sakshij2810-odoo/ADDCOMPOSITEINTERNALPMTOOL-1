import { useCallback } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Badge from '@mui/material/Badge';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';
import AvatarGroup from '@mui/material/AvatarGroup';
import ListItemText from '@mui/material/ListItemText';
import ListItemButton from '@mui/material/ListItemButton';
import { Chip, Tooltip } from '@mui/material';

import { main_app_routes, paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useResponsive } from 'src/hooks/use-responsive';

import { fToNow } from 'src/utils/format-time';
import { Iconify } from 'src/components/iconify';

import { IChatParticipant } from './types/IChatTypes';


// ----------------------------------------------------------------------

type Props = {
  selected: boolean;
  collapse: boolean;
  participant: IChatParticipant
  onCloseMobile: () => void;
  onSelect: (participant: IChatParticipant) => void
};

export function ChatNavItem({ selected, collapse, participant, onCloseMobile, onSelect }: Props) {
  const mdUp = useResponsive('up', 'md');

  const router = useRouter();

  const { avatar_url, conversation, user_name, status, is_online, user_uuid: receiver_uuid, google_chat_metadata } = participant;

  // Check if this is a Google Chat space
  const isGoogleChat = !!google_chat_metadata;


  const handleClickConversation = useCallback(async () => {
    if (!mdUp) {
      onCloseMobile();
    }

    onSelect(participant)
  }, [receiver_uuid, mdUp, onCloseMobile, router]);


  const renderSingle = (
    <Badge 
      key={status} 
      variant={!isGoogleChat && is_online ? "online" : "offline"} 
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Avatar 
        alt={user_name} 
        src={avatar_url ? avatar_url : undefined}
        sx={{ 
          width: 48, 
          height: 48,
          bgcolor: isGoogleChat ? 'primary.main' : undefined,
        }}
      >
        {isGoogleChat ? (
          <Iconify icon="logos:google-chat" width={28} />
        ) : (
          user_name?.charAt(0)?.toUpperCase()
        )}
      </Avatar>
    </Badge>
  );

  return (
    <Box component="li" sx={{ display: 'flex' }}>
      <ListItemButton
        onClick={handleClickConversation}
        sx={{
          py: 1.5,
          px: 2.5,
          gap: 2,
          ...(selected && { bgcolor: 'action.selected' }),
        }}
      >
        <Badge
          color="error"
          overlap="circular"
          badgeContent={collapse ? participant.status : 0}
        >
          {renderSingle}
        </Badge>

        {!collapse && (
          <>
            <ListItemText
              primary={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" component="span" noWrap>
                    {user_name}
                  </Typography>
                  {isGoogleChat && google_chat_metadata && (
                    <Tooltip 
                      title={
                        google_chat_metadata.is_dm 
                          ? "Google Chat Direct Message" 
                          : google_chat_metadata.is_group 
                          ? "Google Chat Group" 
                          : "Google Chat Space"
                      }
                    >
                      <Chip
                        size="small"
                        label={
                          google_chat_metadata.is_dm 
                            ? "DM" 
                            : google_chat_metadata.is_group 
                            ? "Group" 
                            : "Space"
                        }
                        sx={{ 
                          height: 16, 
                          fontSize: '0.625rem',
                          '& .MuiChip-label': { px: 0.5 }
                        }}
                        color="primary"
                        variant="outlined"
                      />
                    </Tooltip>
                  )}
                </Stack>
              }
              secondary={conversation?.last_messsage}
              secondaryTypographyProps={{
                noWrap: true,
                component: 'span',
                // variant: conversation.unreadCount ? 'subtitle2' : 'body2',
                // color: conversation.unreadCount ? 'text.primary' : 'text.secondary',
              }}
            />

            <Stack alignItems="flex-end" sx={{ alignSelf: 'stretch' }}>
              <Typography
                noWrap
                variant="body2"
                component="span"
                sx={{ mb: 1.5, fontSize: 12, color: 'text.disabled' }}
              >
                {/* {fToNow(lastActivity)} */}
              </Typography>

              {!!participant.status && !isGoogleChat && (
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    bgcolor: 'info.main',
                    borderRadius: '50%',
                  }}
                />
              )}
            </Stack>
          </>
        )}
      </ListItemButton>
    </Box>
  );
}
