import { useMemo, useState, useEffect } from 'react';
import axios_base_api, { server_base_endpoints } from 'src/utils/axios-base-api';
import { IChatParticipant, IGoogleChatSpace } from '../types/IChatTypes';

const GOOGLE_CHAT_ENDPOINT = server_base_endpoints.google_chat;

/**
 * Resolve avatar URL with fallback chain:
 * 1. Google Workspace photo (avatar_url)
 * 2. NOVE internal photo (nove_photo)
 * 3. null (will use initials-based Avatar component)
 */
const resolveAvatarUrl = (googlePhoto: string | null | undefined, novePhoto: string | null | undefined): string => {
  if (googlePhoto) {
    return googlePhoto;
  }
  if (novePhoto) {
    // Handle NOVE photo paths (e.g., "/assets/Employee Images/James Li-Kuligoski.png")
    // Ensure it's a valid URL - prepend base URL if it's a relative path
    if (novePhoto.startsWith('/')) {
      return novePhoto; // Will be resolved by browser relative to app URL
    }
    return novePhoto;
  }
  return ''; // Empty string will trigger Avatar component to show initials
};

/**
 * Convert Google Chat Space to IChatParticipant format
 * This allows Google Chat spaces to appear alongside NOVE internal conversations
 */
const convertGoogleChatSpaceToParticipant = (space: IGoogleChatSpace): IChatParticipant => {
  // For DM (Direct Message), use partner's user_uuid if available, otherwise fallback to space_id
  // For Spaces/Groups, use space_name
  let identifier: string;
  if (space.is_dm && space.dm_partner?.user_uuid) {
    // Use the partner's NOVE user_uuid for DMs
    identifier = space.dm_partner.user_uuid;
  } else if (space.is_dm) {
    // Fallback to space_id if user_uuid not available
    identifier = space.space_id;
  } else {
    // For spaces/groups, use space_name
    identifier = space.space_name;
  }
  
  // Display name priority:
  // 1. For DMs with dm_partner: Use partner's name
  // 2. For spaces/groups: Use display_name
  // 3. Fallback: Use space_name or "Direct Message"
  let displayName = space.space_name;
  let avatarUrl = '';
  let userEmail = '';

  if (space.is_dm && space.dm_partner) {
    // For DMs, use the partner's name and avatar with fallback chain
    displayName = space.dm_partner.name || 'Direct Message';
    avatarUrl = resolveAvatarUrl(space.dm_partner.avatar_url, space.dm_partner.nove_photo);
    userEmail = space.dm_partner.email || '';
  } else {
    // For spaces and groups, use display_name
    displayName = space.display_name || space.space_name;
  }

  // Use enriched role and job title from NOVE user data if available (for DMs)
  const userRole = space.is_dm && space.dm_partner?.role_value 
    ? space.dm_partner.role_value 
    : space.space_type; // DIRECT_MESSAGE, SPACE, or GROUP_CHAT

  return {
    user_uuid: identifier,
    user_name: displayName,
    user_role: userRole, // Enriched with NOVE role_value for DMs
    user_email: userEmail,
    avatar_url: avatarUrl, // Resolved with fallback chain
    phone_number: '',
    is_online: false, // Not applicable for spaces
    lastOnlineAt: space.create_time || '',
    status: 'online',
    conversation: {
      conversation_uuid: space.space_name, // Use space_name as conversation UUID
      last_messsage: '', // Will be populated when messages are fetched
      attachment: null,
    },
    google_chat_metadata: {
      space_id: space.space_id,
      space_name: space.space_name,
      display_name: displayName,
      space_type: space.space_type,
      is_dm: space.is_dm,
      is_group: space.is_group,
      is_space: space.metadata.is_space,
      dm_partner: space.dm_partner, // Includes enriched NOVE data: job_title, role_value, department
    },
  };
};

/**
 * Custom hook to fetch and manage Google Chat spaces
 */
export function useGoogleChatSpaces(userUuid: string | null) {
  const [spaces, setSpaces] = useState<IChatParticipant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userUuid) {
      setSpaces([]);
      return;
    }

    fetchGoogleChatSpaces(userUuid);
  }, [userUuid]);

  const fetchGoogleChatSpaces = async (user_uuid: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios_base_api.get(GOOGLE_CHAT_ENDPOINT.get_my_spaces, {
        params: { user_uuid },
      });

      if (response.data.success && response.data.data.spaces) {
        const googleChatSpaces: IGoogleChatSpace[] = response.data.data.spaces;
        
        // Convert Google Chat spaces to IChatParticipant format
        const convertedSpaces = googleChatSpaces.map(convertGoogleChatSpaceToParticipant);
        
        setSpaces(convertedSpaces);
        console.log(`✅ [GOOGLE CHAT] Loaded ${convertedSpaces.length} Google Chat spaces`);
      }
    } catch (err) {
      console.error('❌ [GOOGLE CHAT] Error fetching spaces:', err);
      setError(err as Error);
      setSpaces([]);
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    if (userUuid) {
      fetchGoogleChatSpaces(userUuid);
    }
  };

  const memoizedValue = useMemo(
    () => ({
      googleChatSpaces: spaces,
      googleChatLoading: loading,
      googleChatError: error,
      refetchGoogleChatSpaces: refetch,
    }),
    [spaces, loading, error]
  );

  return memoizedValue;
}
