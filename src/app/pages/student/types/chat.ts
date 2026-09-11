export type ChatFilter = 'all' | 'groups' | 'personal';

export interface ChatPreview {
  id: string;
  name: string;
  avatar: string;
  avatarUrl?: string | null;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isOnline: boolean;
  type: 'private' | 'group' | 'channel';
  memberCount?: number;
  isPinned?: boolean;
  isVerified?: boolean;
  isMuted?: boolean;
  isRead?: boolean;
  isSentByMe?: boolean;
  typingText?: string | null;
  lastMessageId?: string | null;
  lastMessageCreatedAt?: string | null;
}

export interface ChatMember {
  user_id: number;
  username: string;
  first_name: string;
  last_name: string;
  profile_image: string | null;
  last_read_message_id: string | null;
  role: string;
  joined_at: string;
  is_online: boolean;
}

export interface ChatDetail {
  id: number;
  name: string;
  type: 'private' | 'group' | 'channel';
  description: string | null;
  avatar_url: string | null;
  owner_id: number | null;
  direct_key: string | null;
  last_message_text: string | null;
  last_message_sender_id: number | null;
  last_message_created_at: string | null;
  members_count: number;
  members: ChatMember[];
}

export interface ApiReaction {
  emoji: string;
  user_ids: number[];
}

export type AttachmentType =
  | 'image'
  | 'video'
  | 'video_message'
  | 'voice'
  | 'audio'
  | 'pdf'
  | 'file';

export type AttachmentUploadStatus = 'queued' | 'uploading' | 'success' | 'failed';

export interface MessageAttachment {
  type: AttachmentType;
  file_id: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  size: number;
  duration?: number;
  width?: number;
  height?: number;
  thumbnail_url?: string;
}

export interface PendingAttachment extends MessageAttachment {
  local_id: string;
  local_url: string;
  progress: number;
  status: AttachmentUploadStatus;
  error?: string;
  file?: File;
}

export interface ApiMessage {
  _id: string;
  chat_id: number;
  sender_id: number;
  text: string;
  reply_to_message_id: string | null;
  attachments: MessageAttachment[];
  reactions: ApiReaction[];
  created_at: string;
  reply_message?: {
    sender_id: number;
    text: string;
  } | null;
  forwarded_from?: {
    message_id?: string | null;
    chat_id?: number | null;
    sender_id?: number | null;
    sender_name?: string | null;
    text?: string | null;
    original_created_at?: string | null;
  } | null;
}

export interface Reaction {
  emoji: string;
  count: number;
  userIds: number[];
  reactedByMe: boolean;
  users?: string[];
}

export interface FrontendMessage {
  id: string;
  chatId: string;
  senderId: number;
  sender: string;
  senderAvatarUrl?: string | null;
  content: string;
  timestamp: string;
  isMine: boolean;
  isRead: boolean;
  type: 'text' | AttachmentType;
  attachments?: Array<MessageAttachment | PendingAttachment>;
  replyTo?: string;
  replyPreview?: {
    sender: string;
    text: string;
  } | null;
  forwardedFrom?: {
    sender: string;
    text?: string | null;
    messageId?: string | null;
    chatId?: string | null;
    originalCreatedAt?: string | null;
  } | null;
  duration?: string;
  fileSize?: string;
  videoThumbnail?: string;
  reactions?: Reaction[];
  createdAt?: string;
  edited?: boolean;
  editedAt?: string | null;
  deleted?: boolean;
  deletedAt?: string | null;
  pending?: boolean;
}

export type Message = FrontendMessage;

export interface GroupMember {
  id: string;
  name: string;
  avatar: string;
  status: string;
  role?: string;
  isOnline: boolean;
}

export interface Contact {
  id: string;
  name: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: string;
}

export function getMessagePreviewText(message?: Message | null) {
  if (!message) return 'Message not found';
  if (message.deleted) return "Xabar o'chirildi";
  if (message.type === 'text') return message.content;
  if (message.type === 'image') return '📷 Photo';
  if (message.type === 'video') return '🎥 Video';
  if (message.type === 'video_message') return 'Video message';
  if (message.type === 'voice') return '🎤 Voice message';
  if (message.type === 'audio') return 'Audio';
  if (message.type === 'pdf') return 'PDF';
  return '📎 File';
}
