import { Socket } from "socket.io-client";
import { IChatParticipant, IGetUserMessage, IUserChatMessage } from "src/views/application/chats/components/types/IChatTypes";


export type ISocket = Socket | null

export interface ApprovalNotification {
  notification_uuid: string;
  event_type: string;
  title: string;
  message: string;
  data: any;
  is_read: boolean;
  created_at: string;
}

export interface ISocketContextState {
  socket: ISocket;
  contacts: IChatParticipant[]

  notifications: IGetUserMessage[]
  clearAllChatNotifications: () => void
  clearSingleChatNotification: (uuid: string) => void

  participiants: IChatParticipant[],
  selectedParticipiant: IChatParticipant | null,
  onRefresh: () => void,
  onAddNewParticipant: (new_ps: IChatParticipant) => void,
  onParticipantChange: (new_ps: IChatParticipant | null) => void,


  messages: IUserChatMessage[],
  onAddNewMessage: (new_msg: IUserChatMessage) => void,

  onNotificationClick: (nf: IGetUserMessage) => void

  approvalNotifications: ApprovalNotification[];
  clearApprovalNotification: (notificationUuid: string) => void;
  clearAllApprovalNotifications: () => void;
}
