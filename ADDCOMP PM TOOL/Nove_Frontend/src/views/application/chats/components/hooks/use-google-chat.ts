import { useMemo, useState, useEffect } from 'react';
import axios_base_api, { server_base_endpoints } from 'src/utils/axios-base-api';
import { IChatParticipant, IGoogleChatSpace } from '../types/IChatTypes';

const GOOGLE_CHAT_ENDPOINT = server_base_endpoints.google_chat;

/**
 * Convert Google Chat Space to IChatParticipant format
 * This allows Google Chat spaces to appear alongside NOVE internal conversations
 */
const convertGoogleChatSpaceToParticipant = (space: IGoogleChatSpace): IChatParticipant => {
  // For DM (Direct Message), use the space_id as user_uuid
  // For Spaces/Groups, use space_name
  const identifier = space.is_dm ? space.space_id : space.space_name;
  
  // Display name: use display_name for spaces, or "Direct Message" for DMs without names
  const displayName = space.display_name || (space.is_dm ? 'Direct Message' : space.space_name);

  return {
    user_uuid: identifier,
    user_name: displayName,
    user_role: space.space_type, // DIRECT_MESSAGE, SPACE, or GROUP_CHAT
    user_email: '', // Not applicable for Google Chat spaces
    avatar_url: '', // Could be fetched from Google Chat API if needed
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
      display_name: space.display_name,
      space_type: space.space_type,
      is_dm: space.is_dm,
      is_group: space.is_group,
      is_space: space.metadata.is_space,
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
