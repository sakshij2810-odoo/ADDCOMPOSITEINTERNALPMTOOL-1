



export type IChatAttachment = {
    name: string;
    size: number;
    type: string;
    path: string;
    preview: string;
    createdAt: string;
    modifiedAt: string;
};

export type IChatMessage = {
    id: string;
    body: string;
    senderId: string;
    contentType: string;
    createdAt: string;
    attachments: IChatAttachment[];
};

export type IGetParticipantOnlineStatus = {
    user_uuid: string,
    isOnline: boolean,
    timestamp: string,
}

export interface IUserChatConversation {
    conversation_uuid: string
    conversation_name: any
    last_message: IGetUserMessage
    participants: IChatParticipant[]
}

export type IChatParticipant = {
    user_uuid: string;
    user_name: string;
    user_role: string;
    user_email: string;
    avatar_url: string;
    phone_number: string;
    //   last_activity: string;
    is_online: boolean
    lastOnlineAt: string,
    status: 'online' | 'offline' | 'alway' | 'busy';
    conversation: {
        conversation_uuid: string,
        last_messsage: string,
        attachment: string | null
    } | null
    // Google Chat metadata (optional)
    google_chat_metadata?: {
        space_id: string;
        space_name: string; // e.g., "spaces/AAAAmzD3aJQ"
        display_name?: string;
        space_type: 'DIRECT_MESSAGE' | 'SPACE' | 'GROUP_CHAT';
        is_dm: boolean;
        is_group: boolean;
        is_space: boolean;
        dm_partner?: {
            name: string;
            email: string;
            google_user_id: string;
            avatar_url?: string; // Google Workspace profile picture
            user_uuid?: string | null; // NOVE database user_uuid
            nove_photo?: string | null; // NOVE internal photo path
            job_title?: string | null;
            role_value?: string | null;
            department?: string | null;
        } | null;
    }

};

// Google Chat Space from API
export type IGoogleChatSpace = {
    space_id: string;
    space_name: string;
    display_name?: string;
    space_type: 'DIRECT_MESSAGE' | 'SPACE' | 'GROUP_CHAT';
    space_threading_state?: string;
    create_time?: string;
    is_dm: boolean;
    is_group: boolean;
    metadata: {
        space_id: string;
        space_name: string;
        space_type: string;
        is_dm: boolean;
        is_group: boolean;
        is_space: boolean;
    };
    // DM partner information (only populated for direct messages)
    dm_partner?: {
        name: string;
        email: string;
        google_user_id: string;
        avatar_url?: string; // Google Workspace profile picture
        user_uuid?: string | null; // NOVE database user_uuid
        nove_photo?: string | null; // NOVE internal photo path
        job_title?: string | null;
        role_value?: string | null;
        department?: string | null;
    } | null;
};

export type IChatConversation = {
    id: string;
    type: string;
    unreadCount: number;
    messages: IChatMessage[];
    participants: IChatParticipant[];
};

export type IChatConversations = {
    byId: Record<string, IChatConversation>;
    allIds: string[];
};


export type IUserChatMessage = {
    messages_uuid: string | null,
    conversation_uuid: string | null,
    sender_uuid: string,
    sender_name?: string,
    sender_email?: string,
    sender_type: string,
    receiver_uuid: string,
    receiver_type: string,
    message: string,
    attachment: string | null,
    is_read: boolean,
    status: "ACTIVE" | "INACTIVE"
    isSelf?: boolean

    insert_ts?: string
    create_ts?: string
};


export interface IGetUserMessage {
    messages_id: number
    messages_unique_id: number
    messages_uuid: string
    conversation_uuid: string
    sender_participants_uuid: string
    sender_uuid: string
    sender_type: string
    sender_name: string
    sender_avatar_url: any
    sender_phone_number: any
    sender_email: any
    sender_role: any
    receiver_participants_uuid: string
    receiver_uuid: string
    receiver_type: string
    receiver_name: string
    receiver_avatar_url: any
    receiver_phone_number: any
    receiver_email: any
    receiver_role: any
    message: string
    attachment: any
    is_read: number
    status: string
    created_by_uuid: string
    created_by_name: string
    modified_by_uuid: string
    modified_by_name: string
    create_ts: string
    insert_ts: string
}