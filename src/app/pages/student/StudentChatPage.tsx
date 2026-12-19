import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { useTheme } from '../../components/ThemeContext';
import { quickReactions } from './data/chatReactions';
import type {
  AttachmentType,
  ChatFilter,
  ChatPreview,
  FrontendMessage,
  Message,
  MessageAttachment,
  ApiMessage,
  ApiReaction,
  ChatDetail,
  ChatMember,
  Contact,
  GroupMember,
} from './types/chat';
import { getMessagePreviewText } from './types/chat';
import { ChatHeader } from './components/chat/ChatHeader';
import { ChatSidebar } from './components/chat/ChatSidebar';
import { ChatStyles } from './components/chat/ChatStyles';
import { ContactsModal } from './components/chat/ContactsModal';
import { ForwardModal } from './components/chat/ForwardModal';
import { GroupInfoPanel } from './components/chat/GroupInfoPanel';
import { MessagesList } from './components/chat/MessagesList';
import { MessageInput } from './components/chat/MessageInput';
import { SideMenu } from './components/chat/SideMenu';
import { UserInfoPanel } from './components/chat/UserInfoPanel';
import { getStoredAuthSession, getValidAccessToken, refreshStoredAuthToken } from '../../lib/auth';
import { getChatDetail, getChatMessages } from './services/chatApi';
import {
  fetchFriends, fullNameOf as friendFullName, handleOf as friendHandle,
} from './friends/api';
import {
  type ChatWsIncomingEvent,
  type ChatWsMessagePayload,
  type MessageForwardIncomingEvent,
  type ChatWsOutgoingEvent,
  useChatWebSocket,
} from './hooks/useChatWebSocket';
import { useAttachmentUploads } from './hooks/useAttachmentUploads';
import { useMediaRecorder } from './hooks/useMediaRecorder';
import { toSocketAttachment } from './utils/attachments';

function resolveAvatarUrl(avatarUrl: string | null | undefined) {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
  return `${baseUrl}/${avatarUrl.replace(/^\/+/, '')}`;
}

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return initials || 'CH';
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

interface ChatsApiItem {
  id: number;
  type: 'private' | 'group' | 'channel';
  title: string;
  avatar: string | null;
  is_online: boolean;
  last_seen: string | null;
  last_message: {
    id: number | null;
    sender_id: number;
    sender_name: string | null;
    text: string;
    created_at: string;
  } | null;
  unread_count: number;
  updated_at: string;
}

interface ChatsApiResponse {
  items: ChatsApiItem[];
}

function mapApiChat(item: ChatsApiItem): ChatPreview {
  const rawAvatar = item.avatar?.trim() || null;
  const avatarUrl = rawAvatar ? resolveAvatarUrl(rawAvatar) : null;
  const avatar = avatarUrl ? getInitials(item.title) : rawAvatar || getInitials(item.title);

  return {
    id: String(item.id),
    name: item.title,
    avatar,
    avatarUrl,
    lastMessage: item.last_message?.text ?? '',
    lastMessageId: item.last_message?.id != null ? String(item.last_message.id) : null,
    lastMessageCreatedAt: item.last_message?.created_at ?? null,
    timestamp: item.last_message?.created_at
      ? new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date(item.last_message.created_at))
      : '',
    unreadCount: item.unread_count,
    isOnline: item.is_online,
    type: item.type,
    isRead: item.unread_count === 0,
    isSentByMe: item.last_message?.sender_id === getStoredAuthSession()?.user?.id,
  };
}

function formatMessageTime(createdAt: string) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(createdAt));
}

function getMemberDisplayName(member?: ChatMember | null) {
  if (!member) return '';
  return `${member.first_name ?? ''} ${member.last_name ?? ''}`.trim() || member.username || 'User';
}

function getMemberNameById(chatDetail: ChatDetail | null, userId: number | null) {
  if (!chatDetail || userId == null) return null;
  const member = chatDetail.members.find((item) => item.user_id === userId) ?? null;
  return member ? getMemberDisplayName(member) : null;
}

function mapApiReaction(reaction: ApiReaction, currentUserId: number | null) {
  return {
    emoji: reaction.emoji,
    count: reaction.user_ids.length,
    userIds: reaction.user_ids,
    reactedByMe: currentUserId ? reaction.user_ids.includes(currentUserId) : false,
    users: reaction.user_ids.map(String),
  };
}

type WsMessageLike = ApiMessage | ChatWsMessagePayload | MessageForwardIncomingEvent['message'];

function normalizeMessageLike(message: WsMessageLike, fallbackChatId?: number | string): ApiMessage {
  if ('_id' in message) {
    return {
      ...message,
      attachments: Array.isArray(message.attachments) ? message.attachments : [],
      reactions: Array.isArray(message.reactions) ? message.reactions : [],
    };
  }

  const messageWithExtras = message as WsMessageLike & {
    chat_id?: number | string;
    attachments?: MessageAttachment[];
    reactions?: ApiReaction[];
    reply_message?: ApiMessage['reply_message'];
  };
  const replyToMessageId = 'reply_to_message_id' in message ? message.reply_to_message_id ?? null : null;
  const attachments = Array.isArray(messageWithExtras.attachments) ? messageWithExtras.attachments : [];
  const reactions = Array.isArray(messageWithExtras.reactions) ? messageWithExtras.reactions : [];
  const replyMessage = messageWithExtras.reply_message ?? null;

  return {
    _id: message.message_id,
    chat_id: Number(messageWithExtras.chat_id ?? fallbackChatId),
    sender_id: message.sender_id,
    text: message.content,
    reply_to_message_id: replyToMessageId,
    attachments,
    reactions,
    created_at: message.created_at,
    reply_message: replyMessage,
    forwarded_from: message.forwarded_from
      ? {
          message_id: message.forwarded_from.message_id ?? null,
          chat_id:
            message.forwarded_from.chat_id != null
              ? Number(message.forwarded_from.chat_id)
              : null,
          sender_id: message.forwarded_from.sender_id ?? null,
          sender_name: message.forwarded_from.sender_name ?? null,
          original_created_at: message.forwarded_from.original_created_at ?? null,
          text: null,
        }
      : null,
  };
}

function inferMessageType(attachments: MessageAttachment[], text: string): FrontendMessage['type'] {
  const firstAttachment = attachments[0];
  const mimeType = firstAttachment?.mime_type?.toLowerCase() ?? '';
  const attachmentType = firstAttachment?.type?.toLowerCase() ?? '';

  if (attachmentType === 'video_message') return 'video_message';
  if (attachmentType === 'voice') return 'voice';
  if (attachmentType === 'audio' || mimeType.startsWith('audio/')) return 'audio';
  if (attachmentType === 'pdf' || mimeType === 'application/pdf') return 'pdf';
  if (attachmentType.includes('video') || mimeType.startsWith('video/')) return 'video';
  if (attachmentType.includes('image') || mimeType.startsWith('image/')) return 'image';
  if (attachmentType.includes('file') || attachments.length > 0) return 'file';
  return text ? 'text' : 'file';
}

function isMessageReadByOtherUser(
  messageId: string,
  messages: ApiMessage[],
  otherLastReadMessageId?: string | null
): boolean {
  if (!otherLastReadMessageId) return false;

  const messageIndex = messages.findIndex((message) => message._id === messageId);
  const lastReadIndex = messages.findIndex((message) => message._id === otherLastReadMessageId);

  if (messageIndex === -1 || lastReadIndex === -1) return false;

  return messageIndex <= lastReadIndex;
}

function getFirstUnreadIncomingMessageId(messages: ApiMessage[], currentReadMessageId?: string | null, currentUserId?: number | null) {
  if (!messages.length || !currentUserId) return null;

  const currentReadIndex = currentReadMessageId
    ? messages.findIndex((message) => message._id === currentReadMessageId)
    : -1;

  const firstUnreadIncoming = messages.find((message, index) => index > currentReadIndex && message.sender_id !== currentUserId);

  return firstUnreadIncoming?._id ?? null;
}

function sortMessagesByCreatedAt(messages: Message[]) {
  return [...messages].sort((a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime());
}

function getLatestIncomingMessageId(messages: Message[], currentUserId: number | null) {
  if (!currentUserId) return null;

  const reversed = [...messages].reverse();
  const latestIncoming = reversed.find((message) => message.senderId !== currentUserId && !message.deleted);

  return latestIncoming?.id ?? null;
}

function recalculatePrivateReadStatuses(messages: Message[], otherLastReadMessageId: string | null | undefined) {
  const sortedMessages = sortMessagesByCreatedAt(messages);

  if (!otherLastReadMessageId) {
    return sortedMessages.map((message) => (message.isMine ? { ...message, isRead: false } : message));
  }

  const lastReadIndex = sortedMessages.findIndex((message) => message.id === otherLastReadMessageId);

  return sortedMessages.map((message, index) => (message.isMine ? { ...message, isRead: index <= lastReadIndex } : message));
}

function getPrivateChatOtherLastReadMessageId(chatDetail: ChatDetail | null, currentUserId: number | null) {
  if (!chatDetail || chatDetail.type !== 'private') return null;

  return chatDetail.members.find((member) => String(member.user_id) !== String(currentUserId))?.last_read_message_id ?? null;
}

function getPrivateChatDisplayMember(chatDetail: ChatDetail | null, currentUserId: number | null) {
  if (!chatDetail || chatDetail.type !== 'private') return null;

  return (
    chatDetail.members.find((member) => String(member.user_id) !== String(currentUserId)) ??
    chatDetail.members.find((member) => String(member.user_id) === String(currentUserId)) ??
    null
  );
}

function getMessageTextForPreview(message: Message) {
  if (message.deleted) return "Xabar o'chirildi";
  return message.content;
}

function getPreviewLastMessageId(preview: unknown) {
  if (!preview || typeof preview !== 'object' || !('last_message_id' in preview)) {
    return null;
  }

  const lastMessageId = preview.last_message_id;
  return typeof lastMessageId === 'string' ? lastMessageId : null;
}

function getFallbackDeletedPreviewMessage(messages: Message[], deletedMessageId: string) {
  const sortedMessages = sortMessagesByCreatedAt(messages);
  const deletedIndex = sortedMessages.findIndex((message) => message.id === deletedMessageId);

  if (deletedIndex === -1 || deletedIndex !== sortedMessages.length - 1) {
    return null;
  }

  for (let index = deletedIndex - 1; index >= 0; index -= 1) {
    const candidate = sortedMessages[index];
    if (!candidate.deleted) {
      return candidate;
    }
  }

  return null;
}

type TypingStateEntry = {
  senderId: number;
  senderName?: string;
  isTyping: boolean;
  timeoutId?: number;
};

type TypingState = Record<string, TypingStateEntry>;

function mapApiMessage(
  messageLike: WsMessageLike,
  context: {
    currentUserId: number | null;
    chatDetail: ChatDetail | null;
    messagesInOrder: ApiMessage[];
    chatId?: number | string;
  }
): FrontendMessage {
  const rawSenderName = 'sender_name' in messageLike ? messageLike.sender_name ?? null : null;
  const message = normalizeMessageLike(messageLike, context.chatId);
  const { currentUserId, chatDetail, messagesInOrder } = context;
  const otherMember = chatDetail?.type === 'private'
    ? chatDetail.members.find((member) => member.user_id !== currentUserId) ?? null
    : null;

  const senderMember = chatDetail?.members.find((member) => member.user_id === message.sender_id) ?? null;
  const senderName =
    message.sender_id === currentUserId
      ? 'Siz'
      : getMemberDisplayName(senderMember) ||
        rawSenderName ||
        (message.sender_id === otherMember?.user_id ? getMemberDisplayName(otherMember) : 'User');
  const senderAvatarUrl =
    message.sender_id === currentUserId
      ? null
      : resolveAvatarUrl(senderMember?.profile_image ?? otherMember?.profile_image ?? null);

  const replySenderMember = chatDetail?.members.find((member) => member.user_id === message.reply_message?.sender_id) ?? null;
  const replySender =
    message.reply_message?.sender_id === currentUserId
      ? 'Siz'
      : getMemberDisplayName(replySenderMember) || (message.reply_message?.sender_id != null ? String(message.reply_message.sender_id) : 'User');

  const isMine = message.sender_id === currentUserId;
  const otherLastReadMessageId = chatDetail?.type === 'private' ? otherMember?.last_read_message_id : null;

  return {
    id: message._id,
    chatId: String(message.chat_id),
    senderId: message.sender_id,
    sender: senderName,
    senderAvatarUrl,
    content: message.text,
    timestamp: formatMessageTime(message.created_at),
    isMine,
    isRead: isMine
      ? chatDetail?.type === 'private'
        ? isMessageReadByOtherUser(message._id, messagesInOrder, otherLastReadMessageId)
        : false
      : true,
    type: inferMessageType(message.attachments, message.text),
    attachments: message.attachments,
    replyTo: message.reply_to_message_id ?? undefined,
    replyPreview: message.reply_message
      ? {
          sender: replySender || 'User',
          text: message.reply_message.text,
        }
      : null,
    forwardedFrom: message.forwarded_from
      ? {
          sender:
            message.forwarded_from.sender_name ||
            getMemberDisplayName(chatDetail?.members.find((member) => member.user_id === message.forwarded_from?.sender_id)) ||
            'User',
          text: message.forwarded_from.text ?? null,
          messageId: message.forwarded_from.message_id ?? null,
          chatId: message.forwarded_from.chat_id != null ? String(message.forwarded_from.chat_id) : null,
          originalCreatedAt: message.forwarded_from.original_created_at ?? null,
        }
      : null,
    reactions: (message.reactions ?? []).map((reaction) => mapApiReaction(reaction, currentUserId)),
    createdAt: message.created_at,
  };
}

async function fetchWithAuthRetry(url: string, init: RequestInit = {}) {
  let token = await getValidAccessToken();
  if (!token) {
    throw new Error('Tizimga qayta kiring');
  }

  const makeRequest = (accessToken: string) =>
    fetch(url, {
      ...init,
      headers: {
        accept: 'application/json',
        ...(init.headers ?? {}),
        Authorization: `Bearer ${accessToken}`,
      },
    });

  let response = await makeRequest(token);

  if (response.status === 401) {
    const refreshed = await refreshStoredAuthToken();
    token = refreshed?.access_token ?? null;
    if (!token) {
      throw new Error('Sessiya tugagan. Qayta kiring');
    }
    response = await makeRequest(token);
  }

  return response;
}

export function StudentChatPage() {
  const { theme: t } = useTheme();
  const storedSession = getStoredAuthSession();
  const currentUserId = storedSession?.user?.id ?? null;
  const [chatList, setChatList] = useState<ChatPreview[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [selectedChatDetail, setSelectedChatDetail] = useState<ChatDetail | null>(null);
  const [selectedChatDetailLoading, setSelectedChatDetailLoading] = useState(false);
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showChatList, setShowChatList] = useState(true);
  const [message, setMessage] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [chatFilter, setChatFilter] = useState<ChatFilter>('all');
  const [showAttachmentOptions, setShowAttachmentOptions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [hoveredMessage, setHoveredMessage] = useState<string | null>(null);
  const [reactionPickerMessage, setReactionPickerMessage] = useState<string | null>(null);
  const [actionMenuMessage, setActionMenuMessage] = useState<string | null>(null);
  const [showMessageActionsModal, setShowMessageActionsModal] = useState<string | null>(null);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [forwardSearchQuery, setForwardSearchQuery] = useState('');
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [selectedForwardChatIds, setSelectedForwardChatIds] = useState<string[]>([]);
  const [showSideMenu, setShowSideMenu] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [contactsSearchQuery, setContactsSearchQuery] = useState('');
  const [deleteConfirmMessage, setDeleteConfirmMessage] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isChatsLoading, setIsChatsLoading] = useState(true);
  const [chatsError, setChatsError] = useState<string | null>(null);
  const [chatContentError, setChatContentError] = useState<string | null>(null);
  const [unreadDividerMessageId, setUnreadDividerMessageId] = useState<string | null>(null);
  const [typingByChatId, setTypingByChatId] = useState<TypingState>({});
  const [pendingAttachmentMessageId, setPendingAttachmentMessageId] = useState<string | null>(null);
  const attachmentUploads = useAttachmentUploads();
  const mediaRecorder = useMediaRecorder();

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimeoutsRef = useRef<Record<string, number | null>>({});
  const lastTypingSentAtRef = useRef<Record<string, number>>({});
  const lastReadSentMessageIdRef = useRef<Record<string, string | null>>({});
  const sendEventRef = useRef<(event: ChatWsOutgoingEvent) => void>(() => undefined);

  useEffect(() => {
    if (!pendingAttachmentMessageId || !attachmentUploads.attachments.length) return;
    setMessages((current) =>
      current.map((item) =>
        item.id === pendingAttachmentMessageId
          ? {
              ...item,
              attachments: attachmentUploads.attachments,
              type: inferMessageType(attachmentUploads.attachments, item.content),
            }
          : item,
      ),
    );
  }, [attachmentUploads.attachments, pendingAttachmentMessageId]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }

      Object.values(typingTimeoutsRef.current).forEach((timer) => {
        if (timer) {
          clearTimeout(timer);
        }
      });
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function loadChats() {
      setIsChatsLoading(true);
      setChatsError(null);

      try {
        const response = await fetchWithAuthRetry(`${API_BASE_URL}/chats?limit=30&offset=0`, {
          method: 'GET',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Chatlarni yuklashda xatolik: ${response.status}`);
        }

        const data: ChatsApiResponse = await response.json();
        if (!isMounted) return;

        const mappedChats = data.items.map(mapApiChat);
        setChatList(mappedChats);

        setSelectedChat((currentSelected) => {
          if (currentSelected && mappedChats.some((chat) => chat.id === currentSelected)) {
            return currentSelected;
          }
          return mappedChats[0]?.id ?? null;
        });
      } catch (error) {
        if (!isMounted) return;
        if ((error as Error).name !== 'AbortError') {
          // Ilgari bu yerda soxta chatlar ro'yxati ko'rsatilardi — ya'ni
          // o'quvchi o'ylab topilgan suhbatlarni ko'rardi. Endi faqat xato
          // matni chiqadi (`CLAUDE.md`: soxta UI ko'chirilmaydi).
          setChatsError(error instanceof Error ? error.message : 'Chatlarni yuklashda xatolik');
        }
      } finally {
        if (isMounted) {
          setIsChatsLoading(false);
        }
      }
    }

    loadChats();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleReaction = useCallback((messageId: string, emoji: string) => {
    if (!currentUserId) return;

    setMessages((prevMessages) =>
      prevMessages.map((msg) => {
        if (msg.id !== messageId) return msg;

        const reactions = msg.reactions ?? [];
        const existingReaction = reactions.find((reaction) => reaction.emoji === emoji);

        if (existingReaction) {
          const hasReacted = existingReaction.userIds.includes(currentUserId);

          if (hasReacted) {
            const nextUserIds = existingReaction.userIds.filter((userId) => userId !== currentUserId);

            return {
              ...msg,
              reactions:
                nextUserIds.length === 0
                  ? reactions.filter((reaction) => reaction.emoji !== emoji)
                  : reactions.map((reaction) =>
                      reaction.emoji === emoji
                        ? {
                            ...reaction,
                            count: nextUserIds.length,
                            userIds: nextUserIds,
                            reactedByMe: false,
                            users: reaction.users?.filter((user) => user !== String(currentUserId)),
                          }
                        : reaction
                    ),
            };
          }

          const nextUserIds = [...existingReaction.userIds, currentUserId];

          return {
            ...msg,
            reactions: reactions.map((reaction) =>
              reaction.emoji === emoji
                ? {
                    ...reaction,
                    count: nextUserIds.length,
                    userIds: nextUserIds,
                    reactedByMe: true,
                    users: [...(reaction.users ?? []), String(currentUserId)],
                  }
                : reaction
            ),
          };
        }

        return {
          ...msg,
          reactions: [
            ...reactions,
            {
              emoji,
              count: 1,
              userIds: [currentUserId],
              reactedByMe: true,
              users: [String(currentUserId)],
            },
          ],
        };
      })
    );
    setReactionPickerMessage(null);
    const chatId = Number(selectedChat);
    if (Number.isFinite(chatId)) {
      sendEventRef.current({
        type: 'message:reaction_add',
        chat_id: chatId,
        message_id: messageId,
        emoji,
      });
    }
  }, [currentUserId, selectedChat]);

  const handleTouchStart = useCallback((messageId: string) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }

    longPressTimerRef.current = setTimeout(() => {
      setActionMenuMessage(messageId);
    }, 500);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleSelectChat = useCallback((chatId: string) => {
    attachmentUploads.clearAttachments();
    mediaRecorder.reset();
    setPendingAttachmentMessageId(null);
    setSelectedChat(chatId);
    setShowChatList(false);
    setReactionPickerMessage(null);
    setActionMenuMessage(null);
    setShowMessageActionsModal(null);
    setEditingMessage(null);
    setMessage('');
  }, [attachmentUploads.clearAttachments, mediaRecorder.reset]);

  const selectedChatData = useMemo<ChatPreview | null>(() => {
    return chatList.find((chat) => chat.id === selectedChat) ?? null;
  }, [chatList, selectedChat]);

  useEffect(() => {
    let isMounted = true;

    async function loadSelectedChatContent() {
      if (!selectedChat) {
        setSelectedChatDetail(null);
        setMessages([]);
        setUnreadDividerMessageId(null);
        setChatContentError(null);
        return;
      }

      setSelectedChatDetailLoading(true);
      setChatContentError(null);
      setUnreadDividerMessageId(null);

      try {
        const [detail, apiMessages] = await Promise.all([
          getChatDetail(selectedChat),
          getChatMessages(selectedChat, 60),
        ]);

        if (!isMounted) return;

        const sortedMessages = [...apiMessages].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );

        const currentMember = detail.members.find((member) => member.user_id === currentUserId) ?? null;
        const currentLastReadMessageId = currentMember?.last_read_message_id ?? null;

        const unreadDividerId = getFirstUnreadIncomingMessageId(
          sortedMessages,
          currentLastReadMessageId,
          currentUserId
        );

        const mappedMessages = sortedMessages.map((apiMessage) =>
          mapApiMessage(apiMessage, {
            currentUserId,
            chatDetail: detail,
            messagesInOrder: sortedMessages,
          })
        );

        setSelectedChatDetail(detail);
        setMessages(mappedMessages);
        setUnreadDividerMessageId(unreadDividerId);
      } catch (error) {
        if (!isMounted) return;
        setSelectedChatDetail(null);
        setMessages([]);
        setUnreadDividerMessageId(null);
        setChatContentError(error instanceof Error ? error.message : 'Chat ma\'lumotlarini yuklashda xatolik');
      } finally {
        if (isMounted) {
          setSelectedChatDetailLoading(false);
        }
      }
    }

    loadSelectedChatContent();

    return () => {
      isMounted = false;
    };
  }, [currentUserId, selectedChat]);

  /**
   * "Kontaktlar" oynasi — o'quvchining haqiqiy do'stlari
   * (`/users/contact/list/`). Ilgari bu yerda sakkizta o'ylab topilgan odam
   * turardi.
   */
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    if (!showContactsModal || contacts.length > 0) return;
    let cancelled = false;
    fetchFriends({ size: 100 })
      .then((page) => {
        if (cancelled) return;
        setContacts(page.items.map((row) => {
          const name = friendFullName(row.friend);
          return {
            id: String(row.friend.id),
            name,
            avatar: getInitials(name),
            // Kontaktlar endpointi onlayn holatini bermaydi.
            isOnline: false,
            lastSeen: friendHandle(row.friend),
          };
        }));
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [showContactsModal, contacts.length]);

  /**
   * Guruh a'zolari — ochilgan chatning o'z ma'lumotidan (`/chats/{id}` dagi
   * `members`). Ilgari bu yerda soxta ro'yxat turardi: har guruhda bir xil
   * oltita o'ylab topilgan odam ko'rinardi.
   */
  const groupMembers = useMemo<GroupMember[]>(() => {
    const members = selectedChatDetail?.members ?? [];
    return members.map((member) => {
      const name = `${member.first_name} ${member.last_name}`.trim() || member.username;
      return {
        id: String(member.user_id),
        name,
        avatar: getInitials(name),
        // Hech bir endpoint "oxirgi ko'rilgan" vaqtini bermaydi, shuning
        // uchun faqat server aytgan onlayn holati ko'rsatiladi.
        status: member.is_online ? 'online' : '',
        role: member.role,
        isOnline: member.is_online,
      };
    });
  }, [selectedChatDetail]);

  const selectedChatDisplay = useMemo<ChatPreview | null>(() => {
    if (!selectedChatData) return null;

    if (!selectedChatDetail || String(selectedChatDetail.id) !== selectedChatData.id) {
      return selectedChatData;
    }

    if (selectedChatData.type === 'private') {
      const otherMember = getPrivateChatDisplayMember(selectedChatDetail, currentUserId);

      const displayName = otherMember
        ? `${otherMember.first_name} ${otherMember.last_name}`.trim() || otherMember.username || selectedChatData.name
        : selectedChatData.name;
      const privateAvatarUrl =
        otherMember?.profile_image
          ? resolveAvatarUrl(otherMember.profile_image)
          : selectedChatDetail.avatar_url
            ? resolveAvatarUrl(selectedChatDetail.avatar_url)
            : null;

      return {
        ...selectedChatData,
        name: displayName,
        avatar: otherMember ? getInitials(displayName) : selectedChatData.avatar,
        avatarUrl: privateAvatarUrl,
        isOnline: otherMember?.is_online ?? selectedChatData.isOnline,
        lastMessage: selectedChatDetail.last_message_text ?? selectedChatData.lastMessage,
        memberCount: selectedChatDetail.members_count ?? selectedChatData.memberCount,
      };
    }

    return {
      ...selectedChatData,
      name: selectedChatDetail.name?.trim() || selectedChatData.name,
      avatarUrl: resolveAvatarUrl(selectedChatDetail.avatar_url),
      lastMessage: selectedChatDetail.last_message_text ?? selectedChatData.lastMessage,
      memberCount: selectedChatDetail.members_count ?? selectedChatData.memberCount,
    };
  }, [currentUserId, selectedChatData, selectedChatDetail]);

  const selectedChatTypingText = useMemo(() => {
    if (!selectedChat) return null;

    const typingState = typingByChatId[selectedChat];
    if (!typingState?.isTyping || typingState.senderId === currentUserId) return null;

    if (selectedChatDisplay?.type === 'private') {
      return 'yozyapti...';
    }

    const senderName =
      typingState.senderName ??
      getMemberNameById(selectedChatDetail, typingState.senderId) ??
      'User';

    return `${senderName} yozyapti...`;
  }, [currentUserId, selectedChat, selectedChatDetail, selectedChatDisplay?.type, typingByChatId]);

  const getChatTypingPreview = useCallback(
    (chatId: string) => {
      const typingState = typingByChatId[chatId];
      if (!typingState?.isTyping || typingState.senderId === currentUserId) return null;
      return 'yozyapti...';
    },
    [currentUserId, typingByChatId]
  );

  const handleWebSocketEvent = useCallback(
    (event: ChatWsIncomingEvent) => {
      const eventChatId = String(event.chat_id);
      const isSelectedChat = selectedChat === eventChatId;
      const clearTypingIndicator = () => {
        const existingTimeout = typingTimeoutsRef.current[eventChatId];
        if (existingTimeout) {
          clearTimeout(existingTimeout);
          typingTimeoutsRef.current[eventChatId] = null;
        }

        setTypingByChatId((prev) => {
          if (!prev[eventChatId]) return prev;
          const next = { ...prev };
          delete next[eventChatId];
          return next;
        });
      };

      if (event.type === 'typing:update') {
        if (event.sender_id === currentUserId) {
          return;
        }

        if (!event.is_typing) {
          clearTypingIndicator();
          return;
        }

        const senderName =
          getMemberNameById(selectedChatDetail?.id === Number(eventChatId) ? selectedChatDetail : null, event.sender_id) ??
          getMemberNameById(selectedChatDetail, event.sender_id) ??
          String(event.sender_id);

        setTypingByChatId((prev) => {
          const old = prev[eventChatId];

          if (old?.timeoutId) {
            clearTimeout(old.timeoutId);
          }

          const timeoutId = window.setTimeout(() => {
            setTypingByChatId((current) => {
              const copy = { ...current };
              delete copy[eventChatId];
              return copy;
            });

            const currentTimeout = typingTimeoutsRef.current[eventChatId];
            if (currentTimeout) {
              clearTimeout(currentTimeout);
            }
            typingTimeoutsRef.current[eventChatId] = null;
          }, 3000);

          typingTimeoutsRef.current[eventChatId] = timeoutId;

          return {
            ...prev,
            [eventChatId]: {
              senderId: event.sender_id,
              senderName,
              isTyping: event.is_typing,
              timeoutId,
            },
          };
        });

        return;
      }

      clearTypingIndicator();

      if (event.type === 'message:new' || event.type === 'message:forward') {
        const mappedMessage = mapApiMessage(event.message, {
          currentUserId,
          chatDetail: selectedChatDetail && String(selectedChatDetail.id) === eventChatId ? selectedChatDetail : null,
          messagesInOrder: [],
          chatId: event.chat_id,
        });

        if (isSelectedChat) {
          setMessages((prevMessages) => {
            const nextMessages = [...prevMessages];
            const tempIndex = nextMessages.findIndex(
              (message) =>
                message.pending &&
                message.chatId === eventChatId &&
                message.senderId === mappedMessage.senderId &&
                message.content === mappedMessage.content &&
                message.replyTo === mappedMessage.replyTo &&
                (
                  !mappedMessage.attachments?.length ||
                  message.attachments?.[0]?.file_id === mappedMessage.attachments[0]?.file_id
                )
            );
            const existingIndex = nextMessages.findIndex((message) => message.id === mappedMessage.id);

            if (tempIndex >= 0) {
              nextMessages[tempIndex] = {
                ...nextMessages[tempIndex],
                ...mappedMessage,
                pending: false,
              };
            } else if (existingIndex >= 0) {
              nextMessages[existingIndex] = {
                ...nextMessages[existingIndex],
                ...mappedMessage,
                pending: false,
              };
            } else {
              nextMessages.push({
                ...mappedMessage,
                pending: false,
              });
            }

            return sortMessagesByCreatedAt(
              selectedChatDetail?.type === 'private'
                ? recalculatePrivateReadStatuses(
                    nextMessages,
                    getPrivateChatOtherLastReadMessageId(selectedChatDetail, currentUserId)
                  )
                : nextMessages
            );
          });
        }

        setSelectedChatDetail((prevDetail) => {
          if (!prevDetail || String(prevDetail.id) !== eventChatId) return prevDetail;
          return {
            ...prevDetail,
            last_message_text: event.chat_preview?.last_message_text ?? mappedMessage.content,
            last_message_created_at: event.chat_preview?.last_message_at ?? mappedMessage.createdAt ?? prevDetail.last_message_created_at,
            last_message_sender_id: mappedMessage.senderId,
          };
        });

        setChatList((prevChats) => {
          const index = prevChats.findIndex((chat) => chat.id === eventChatId);
          if (index === -1) return prevChats;

          const currentChat = prevChats[index];
          const nextChat: ChatPreview = {
            ...currentChat,
            lastMessage: event.chat_preview?.last_message_text ?? mappedMessage.content,
            timestamp: event.chat_preview?.last_message_at
              ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(
                  new Date(event.chat_preview.last_message_at)
                )
              : mappedMessage.timestamp,
            lastMessageId: getPreviewLastMessageId(event.chat_preview) ?? currentChat.lastMessageId,
            lastMessageCreatedAt: event.chat_preview?.last_message_at ?? currentChat.lastMessageCreatedAt,
            isSentByMe: mappedMessage.senderId === currentUserId,
            unreadCount: isSelectedChat
              ? 0
              : mappedMessage.senderId !== currentUserId
                ? currentChat.unreadCount + 1
                : currentChat.unreadCount,
            isRead: mappedMessage.senderId === currentUserId ? false : currentChat.isRead,
            typingText: null,
          };

          return [nextChat, ...prevChats.filter((_, chatIndex) => chatIndex !== index)];
        });

        return;
      }

      if (event.type === 'message:edited') {
        const previewText = event.chat_preview?.last_message_text ?? event.message.new_content;
        const previewTimestamp = event.chat_preview?.last_message_at ?? event.message.edited_at;

        if (isSelectedChat) {
          setMessages((prevMessages) =>
            prevMessages.map((message) =>
              message.id === event.message.id
                ? {
                    ...message,
                    content: event.message.new_content,
                    edited: true,
                    editedAt: event.message.edited_at,
                    pending: false,
                  }
                : message
            )
          );

          if (editingMessage?.id === event.message.id) {
            setEditingMessage((current) =>
              current && current.id === event.message.id
                ? {
                    ...current,
                    content: event.message.new_content,
                    edited: true,
                    editedAt: event.message.edited_at,
                  }
                : current
            );
            setMessage(event.message.new_content);
          }
        }

        if (event.message.affects_chat_preview || event.chat_preview) {
          setChatList((prevChats) => {
            return prevChats.map((chat) =>
              chat.id === eventChatId
                ? {
                    ...chat,
                    lastMessage: previewText ?? chat.lastMessage,
                    timestamp: previewTimestamp
                      ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(
                          new Date(previewTimestamp)
                        )
                      : chat.timestamp,
                    lastMessageId: getPreviewLastMessageId(event.chat_preview) ?? chat.lastMessageId,
                    lastMessageCreatedAt: previewTimestamp ?? chat.lastMessageCreatedAt,
                  }
                : chat
            );
          });
        }

        setSelectedChatDetail((prevDetail) => {
          if (!prevDetail || String(prevDetail.id) !== eventChatId) return prevDetail;
          return {
            ...prevDetail,
            last_message_text: event.chat_preview?.last_message_text ?? prevDetail.last_message_text,
            last_message_created_at: event.chat_preview?.last_message_at ?? prevDetail.last_message_created_at,
          };
        });

        return;
      }

      if (event.type === 'message:deleted') {
        const previewText = event.chat_preview?.last_message_text ?? "Xabar o'chirildi";
        const previewTimestamp = event.chat_preview?.last_message_at ?? event.message.deleted_at;
        const fallbackPreviewMessage = event.chat_preview ? null : getFallbackDeletedPreviewMessage(messages, event.message.id);

        if (isSelectedChat) {
          setMessages((prevMessages) =>
            sortMessagesByCreatedAt(
              prevMessages
                .filter((message) => message.id !== event.message.id)
                .map((message) =>
                  message.replyTo === event.message.id
                    ? {
                        ...message,
                        replyPreview: {
                          sender: message.replyPreview?.sender ?? 'User',
                          text: "Xabar o'chirildi",
                        },
                      }
                    : message
                )
            )
          );

          if (editingMessage?.id === event.message.id) {
            setEditingMessage(null);
            setMessage('');
          }

          setReplyToMessage((current) => (current && current.id === event.message.id ? null : current));
        }

        if (event.message.affects_chat_preview || event.chat_preview) {
          setChatList((prevChats) =>
            prevChats.map((chat) => {
              if (chat.id !== eventChatId) return chat;

              if (event.chat_preview) {
                return {
                  ...chat,
                  lastMessage: previewText ?? chat.lastMessage,
                  timestamp: previewTimestamp
                    ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(
                        new Date(previewTimestamp)
                      )
                    : chat.timestamp,
                  lastMessageId: getPreviewLastMessageId(event.chat_preview) ?? chat.lastMessageId,
                  lastMessageCreatedAt: previewTimestamp ?? chat.lastMessageCreatedAt,
                };
              }

              if (chat.lastMessageId !== event.message.id) {
                return chat;
              }

              const fallbackText = fallbackPreviewMessage
                ? getMessageTextForPreview(fallbackPreviewMessage)
                : previewText;
              const fallbackTimestamp = fallbackPreviewMessage?.createdAt ?? previewTimestamp;

              return {
                ...chat,
                lastMessage: fallbackText ?? chat.lastMessage,
                timestamp: fallbackTimestamp
                  ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(
                      new Date(fallbackTimestamp)
                    )
                  : chat.timestamp,
                lastMessageId: fallbackPreviewMessage?.id ?? chat.lastMessageId,
                lastMessageCreatedAt: fallbackTimestamp ?? chat.lastMessageCreatedAt,
              };
            })
          );
        }

        setSelectedChatDetail((prevDetail) => {
          if (!prevDetail || String(prevDetail.id) !== eventChatId) return prevDetail;

          if (event.chat_preview) {
            return {
              ...prevDetail,
              last_message_text: event.chat_preview.last_message_text,
              last_message_created_at: event.chat_preview.last_message_at,
            };
          }

          if (selectedChatData?.lastMessageId !== event.message.id) {
            return prevDetail;
          }

          const fallbackText = fallbackPreviewMessage
            ? getMessageTextForPreview(fallbackPreviewMessage)
            : previewText;
          const fallbackTimestamp = fallbackPreviewMessage?.createdAt ?? previewTimestamp;

          return {
            ...prevDetail,
            last_message_text: fallbackText ?? prevDetail.last_message_text,
            last_message_created_at: fallbackTimestamp ?? prevDetail.last_message_created_at,
            last_message_sender_id: fallbackPreviewMessage?.senderId ?? prevDetail.last_message_sender_id,
          };
        });

        return;
      }

      if (event.type === 'message:reaction_add') {
        if (!isSelectedChat) return;

        setMessages((prevMessages) =>
          sortMessagesByCreatedAt(
            prevMessages.map((message) => {
              if (message.id !== event.message.message_id) return message;

              const reactions = message.reactions ?? [];
              const existingReaction = reactions.find((reaction) => reaction.emoji === event.message.emoji);
              const userIds = existingReaction?.userIds ?? [];
              const hasUser = userIds.includes(event.message.sender_id);

              if (event.message.added) {
                const nextUserIds = hasUser ? userIds : [...userIds, event.message.sender_id];
                const nextReaction = {
                  emoji: event.message.emoji,
                  count: nextUserIds.length,
                  userIds: nextUserIds,
                  reactedByMe: currentUserId ? nextUserIds.includes(currentUserId) : false,
                  users: nextUserIds.map(String),
                };

                return {
                  ...message,
                  reactions: existingReaction
                    ? reactions.map((reaction) => (reaction.emoji === event.message.emoji ? nextReaction : reaction))
                    : [...reactions, nextReaction],
                };
              }

              const nextUserIds = userIds.filter((userId) => userId !== event.message.sender_id);

              return {
                ...message,
                reactions: nextUserIds.length === 0
                  ? reactions.filter((reaction) => reaction.emoji !== event.message.emoji)
                  : reactions.map((reaction) =>
                      reaction.emoji === event.message.emoji
                        ? {
                            emoji: reaction.emoji,
                            count: nextUserIds.length,
                            userIds: nextUserIds,
                            reactedByMe: currentUserId ? nextUserIds.includes(currentUserId) : false,
                            users: nextUserIds.map(String),
                          }
                        : reaction
                    ),
              };
            })
          )
        );

        return;
      }

      if (event.type === 'message:read') {
        const readMessageId = Array.isArray(event.message_ids) ? event.message_ids[event.message_ids.length - 1] ?? null : event.message_ids;

        setSelectedChatDetail((prevDetail) => {
          if (!prevDetail || String(prevDetail.id) !== eventChatId) return prevDetail;

          return {
            ...prevDetail,
            members: prevDetail.members.map((member) =>
              member.user_id === event.reader_id
                ? {
                    ...member,
                    last_read_message_id: readMessageId,
                  }
                : member
            ),
          };
        });

        if (isSelectedChat && readMessageId && event.reader_id !== currentUserId) {
          setMessages((prevMessages) =>
            recalculatePrivateReadStatuses(prevMessages, readMessageId)
          );
        }

        if (event.reader_id === currentUserId || isSelectedChat) {
          setChatList((prevChats) =>
            prevChats.map((chat) =>
              chat.id === eventChatId
                ? {
                    ...chat,
                    unreadCount: 0,
                    isRead: true,
                  }
                : chat
            )
          );
        }
      }
    },
    [currentUserId, editingMessage, messages, selectedChat, selectedChatData, selectedChatDetail]
  );

  const { connected: wsConnected, reconnecting: wsReconnecting, lastError: wsLastError, sendEvent } = useChatWebSocket({
    enabled: Boolean(currentUserId),
    getToken: useCallback(() => getValidAccessToken(), []),
    onEvent: handleWebSocketEvent,
  });

  useEffect(() => {
    sendEventRef.current = sendEvent;
  }, [sendEvent]);

  const handleOpenChatInfo = useCallback(() => {
    if (!selectedChatDisplay) return;

    if (selectedChatDisplay.type === 'private') {
      setShowUserInfo(true);
      return;
    }

    setShowGroupInfo(true);
  }, [selectedChatDisplay]);

  const handleScrollToReply = useCallback((messageId: string) => {
    const replyElement = document.getElementById(messageId);
    if (replyElement) {
      replyElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleOpenReactionPicker = useCallback((messageId: string) => {
    setReactionPickerMessage((current) => (current === messageId ? null : messageId));
    setActionMenuMessage(null);
  }, []);

  const handleReply = useCallback((message: Message) => {
    setReplyToMessage(message);
    setActionMenuMessage(null);
    setShowMessageActionsModal(null);
  }, []);

  const handleForward = useCallback((message: Message) => {
    if (message.deleted) return;

    setForwardingMessage(message);
    setSelectedForwardChatIds([]);
    setForwardSearchQuery('');
    setShowForwardModal(true);
    setActionMenuMessage(null);
    setShowMessageActionsModal(null);
  }, []);

  const handleToggleForwardChat = useCallback((chatId: string) => {
    setSelectedForwardChatIds((current) =>
      current.includes(chatId) ? current.filter((item) => item !== chatId) : [...current, chatId]
    );
  }, []);

  const handleCloseForwardModal = useCallback(() => {
    setShowForwardModal(false);
    setForwardSearchQuery('');
    setSelectedForwardChatIds([]);
    setForwardingMessage(null);
  }, []);

  const handleConfirmForward = useCallback(() => {
    if (!forwardingMessage || !selectedForwardChatIds.length) return;

    const forwardedSenderName =
      getMemberNameById(selectedChatDetail, forwardingMessage.senderId) ?? forwardingMessage.sender;

    selectedForwardChatIds.forEach((chatId) => {
      const normalizedChatId = Number(chatId);
      if (!Number.isFinite(normalizedChatId)) return;

      sendEventRef.current({
        type: 'message:forward',
        chat_id: normalizedChatId,
        original_message_id: forwardingMessage.id,
        sender_name: forwardedSenderName,
      });
    });

    handleCloseForwardModal();
  }, [forwardingMessage, handleCloseForwardModal, selectedChatDetail, selectedForwardChatIds]);

  const handleEdit = useCallback((message: Message) => {
    if (!message.isMine || message.deleted) return;

    setShowMessageActionsModal(null);
    setActionMenuMessage(null);
    setShowForwardModal(false);
    setShowAttachmentOptions(false);
    setShowEmojiPicker(false);
    setReplyToMessage(null);
    setEditingMessage(message);
    setMessage(message.content);
  }, []);

  const handleDelete = useCallback((message: Message) => {
    if (!message.isMine || message.deleted) return;

    setShowMessageActionsModal(null);
    setActionMenuMessage(null);
    setShowForwardModal(false);
    setShowAttachmentOptions(false);
    setShowEmojiPicker(false);
    setDeleteConfirmMessage(message);
  }, []);

  const handleCancelDelete = useCallback(() => {
    setDeleteConfirmMessage(null);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!selectedChat || !currentUserId || !deleteConfirmMessage) {
      setDeleteConfirmMessage(null);
      return;
    }

    const chatId = Number(selectedChat);
    if (!Number.isFinite(chatId)) {
      setDeleteConfirmMessage(null);
      return;
    }

    const deletedAt = new Date().toISOString();
    const deletedMessageId = deleteConfirmMessage.id;
    const fallbackPreviewMessage = getFallbackDeletedPreviewMessage(messages, deletedMessageId);

    setMessages((prevMessages) =>
      prevMessages
        .filter((item) => item.id !== deletedMessageId)
        .map((item) =>
          item.replyTo === deletedMessageId
            ? {
                ...item,
                replyPreview: {
                  sender: item.replyPreview?.sender ?? 'User',
                  text: "Xabar o'chirildi",
                },
              }
            : item
        )
    );

    setReplyToMessage((current) => (current && current.id === deletedMessageId ? null : current));

    if (editingMessage?.id === deletedMessageId) {
      setEditingMessage(null);
      setMessage('');
    }

    setChatList((prevChats) =>
      prevChats.map((chat) => {
        if (chat.id !== selectedChat) return chat;

        if (deleteConfirmMessage.id === chat.lastMessageId) {
          const fallbackText = fallbackPreviewMessage
            ? getMessageTextForPreview(fallbackPreviewMessage)
            : "Xabar o'chirildi";
          const fallbackTimestamp = fallbackPreviewMessage?.createdAt ?? deletedAt;

          return {
            ...chat,
            lastMessage: fallbackText,
            timestamp: formatMessageTime(fallbackTimestamp),
            lastMessageId: fallbackPreviewMessage?.id ?? chat.lastMessageId,
            lastMessageCreatedAt: fallbackTimestamp,
          };
        }

        return chat;
      })
    );

    setSelectedChatDetail((prevDetail) =>
      prevDetail && String(prevDetail.id) === selectedChat && selectedChatData?.lastMessageId === deletedMessageId
        ? {
            ...prevDetail,
            last_message_text: fallbackPreviewMessage
              ? getMessageTextForPreview(fallbackPreviewMessage)
              : "Xabar o'chirildi",
            last_message_created_at: fallbackPreviewMessage?.createdAt ?? deletedAt,
            last_message_sender_id: fallbackPreviewMessage?.senderId ?? prevDetail.last_message_sender_id,
          }
        : prevDetail
    );

    sendEventRef.current({
      type: 'message:deleted',
      chat_id: chatId,
      message_id: deletedMessageId,
    });

    setDeleteConfirmMessage(null);
  }, [currentUserId, deleteConfirmMessage, editingMessage, messages, selectedChat, selectedChatData]);

  const handleOpenMessageActionsModal = useCallback((messageId: string) => {
    setShowMessageActionsModal(messageId);
    setReactionPickerMessage(null);
    setActionMenuMessage(null);
  }, []);

  const handleCloseActionMenu = useCallback(() => {
    setActionMenuMessage(null);
  }, []);

  const handleCloseMessageActionsModal = useCallback(() => {
    setShowMessageActionsModal(null);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingMessage(null);
    setMessage('');
  }, []);

  const handleMessageChange = useCallback(
    (value: string) => {
      setMessage(value);

      if (!selectedChat || !currentUserId) return;

      const trimmedValue = value.trim();
      if (!trimmedValue) {
        lastTypingSentAtRef.current[selectedChat] = 0;
        return;
      }

      const now = Date.now();
      const lastSentAt = lastTypingSentAtRef.current[selectedChat] ?? 0;

      if (lastSentAt === 0 || now - lastSentAt >= 4000) {
        const chatId = Number(selectedChat);
        if (Number.isFinite(chatId)) {
          sendEventRef.current({
            type: 'typing:update',
            chat_id: chatId,
          });
        }
        lastTypingSentAtRef.current[selectedChat] = now;
      }
    },
    [currentUserId, selectedChat]
  );

  const handleAddAttachments = useCallback(
    (files: File[], type?: AttachmentType) => {
      void attachmentUploads.addFiles(files, type);
    },
    [attachmentUploads.addFiles],
  );

  const handleUseRecording = useCallback(() => {
    if (!mediaRecorder.recordedFile || !mediaRecorder.kind) return;
    void attachmentUploads.addFiles([mediaRecorder.recordedFile], mediaRecorder.kind);
    mediaRecorder.reset();
  }, [attachmentUploads.addFiles, mediaRecorder.kind, mediaRecorder.recordedFile, mediaRecorder.reset]);

  const handleSendMessage = useCallback(async () => {
    if (!selectedChat || !currentUserId) {
      setMessage('');
      setShowAttachmentOptions(false);
      setShowEmojiPicker(false);
      setReplyToMessage(null);
      setEditingMessage(null);
      return;
    }

    const content = message.trim();
    if (editingMessage) {
      const originalContent = editingMessage.content.trim();
      if (!content || content === originalContent) {
        return;
      }

      const chatId = Number(selectedChat);
      if (!Number.isFinite(chatId)) return;

      const nextEditedAt = new Date().toISOString();
      setMessages((prevMessages) =>
        prevMessages.map((item) =>
          item.id === editingMessage.id
            ? {
                ...item,
                content,
                edited: true,
                editedAt: nextEditedAt,
              }
            : item
        )
      );

      setChatList((prevChats) =>
        prevChats.map((chat) =>
          chat.id === selectedChat
            ? {
                ...chat,
                lastMessage: chat.lastMessageId === editingMessage.id ? content : chat.lastMessage,
                timestamp: chat.lastMessageId === editingMessage.id ? formatMessageTime(nextEditedAt) : chat.timestamp,
                lastMessageCreatedAt: chat.lastMessageId === editingMessage.id ? nextEditedAt : chat.lastMessageCreatedAt,
              }
            : chat
        )
      );

      setSelectedChatDetail((prevDetail) =>
        prevDetail && String(prevDetail.id) === selectedChat
          ? {
              ...prevDetail,
              last_message_text:
                prevDetail.last_message_sender_id === currentUserId && prevDetail.last_message_text === editingMessage.content
                  ? content
                  : prevDetail.last_message_text,
              last_message_created_at:
                prevDetail.last_message_sender_id === currentUserId && prevDetail.last_message_text === editingMessage.content
                  ? nextEditedAt
                  : prevDetail.last_message_created_at,
            }
          : prevDetail
      );

      sendEventRef.current({
        type: 'message:edited',
        chat_id: chatId,
        message_id: editingMessage.id,
        new_text: content,
      });

      setEditingMessage(null);
      setMessage('');
      setShowAttachmentOptions(false);
      setShowEmojiPicker(false);
      setReplyToMessage(null);
      return;
    }

    if (!content && !attachmentUploads.attachments.length) return;
    if (attachmentUploads.hasFailedUploads || pendingAttachmentMessageId) return;

    const chatId = Number(selectedChat);
    if (!Number.isFinite(chatId)) return;

    const createdAt = new Date().toISOString();
    const tempId = `temp-${Date.now()}`;
    const draftAttachments = attachmentUploads.attachments;
    const replyPreview = replyToMessage
      ? {
          sender: replyToMessage.sender,
          text: getMessageTextForPreview(replyToMessage),
        }
      : null;

    const optimisticMessage: Message = {
      id: tempId,
      chatId: selectedChat,
      senderId: currentUserId,
      sender: 'Siz',
      content,
      timestamp: formatMessageTime(createdAt),
      isMine: true,
      isRead: false,
      type: inferMessageType(draftAttachments, content),
      attachments: draftAttachments,
      replyTo: replyToMessage?.id,
      replyPreview,
      reactions: [],
      createdAt,
      pending: true,
    };

    setMessages((prevMessages) => sortMessagesByCreatedAt([...prevMessages, optimisticMessage]));
    if (draftAttachments.length) setPendingAttachmentMessageId(tempId);
    setChatList((prevChats) => {
      const index = prevChats.findIndex((chat) => chat.id === selectedChat);
      if (index === -1) return prevChats;

      const currentChat = prevChats[index];
      const nextChat: ChatPreview = {
        ...currentChat,
        lastMessage: content || getMessagePreviewText(optimisticMessage),
        timestamp: formatMessageTime(createdAt),
        lastMessageCreatedAt: createdAt,
        isSentByMe: true,
        isRead: false,
        unreadCount: currentChat.unreadCount,
      };

      return [nextChat, ...prevChats.filter((_, chatIndex) => chatIndex !== index)];
    });

    setMessage('');
    setShowAttachmentOptions(false);
    setShowEmojiPicker(false);
    setReplyToMessage(null);

    const uploadedAttachments = draftAttachments.length
      ? await attachmentUploads.waitForUploads()
      : [];
    if (!uploadedAttachments) {
      setMessages((current) => current.filter((item) => item.id !== tempId));
      setPendingAttachmentMessageId(null);
      setMessage(content);
      setReplyToMessage(replyToMessage);
      const previousMessages = sortMessagesByCreatedAt(messages);
      const previousLatest = previousMessages[previousMessages.length - 1];
      setChatList((current) =>
        current.map((chat) =>
          chat.id === selectedChat
            ? {
                ...chat,
                lastMessage: previousLatest ? getMessageTextForPreview(previousLatest) : '',
                timestamp: previousLatest?.timestamp ?? '',
                lastMessageCreatedAt: previousLatest?.createdAt ?? null,
              }
            : chat,
        ),
      );
      return;
    }
    const socketAttachments = uploadedAttachments.map(toSocketAttachment);
    setMessages((current) =>
      current.map((item) =>
        item.id === tempId
          ? {
              ...item,
              attachments: socketAttachments,
              type: inferMessageType(socketAttachments, content),
            }
          : item,
      ),
    );

    sendEventRef.current({
      type: 'message:new',
      chat_id: chatId,
      text: content,
      reply_to_message_id: replyToMessage?.id ?? null,
      forwarded_from: '',
      attachments: socketAttachments,
      mentions: [],
    });

    setPendingAttachmentMessageId(null);
    attachmentUploads.clearAttachments();
    lastTypingSentAtRef.current[selectedChat] = 0;
    const typingTimeout = typingTimeoutsRef.current[selectedChat];
    if (typingTimeout) {
      clearTimeout(typingTimeout);
      typingTimeoutsRef.current[selectedChat] = null;
    }
  }, [
    attachmentUploads.attachments,
    attachmentUploads.clearAttachments,
    attachmentUploads.hasFailedUploads,
    attachmentUploads.waitForUploads,
    currentUserId,
    editingMessage,
    message,
    messages,
    pendingAttachmentMessageId,
    replyToMessage,
    selectedChat,
  ]);

  const handleMessageKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === 'Escape' && editingMessage) {
        event.preventDefault();
        handleCancelEdit();
        return;
      }

      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSendMessage();
      }
    },
    [editingMessage, handleCancelEdit, handleSendMessage]
  );

  useEffect(() => {
    if (!selectedChat || !currentUserId || messages.length === 0) return;

    const latestIncomingMessageId = getLatestIncomingMessageId(messages, currentUserId);
    if (!latestIncomingMessageId) return;

    if (lastReadSentMessageIdRef.current[selectedChat] === latestIncomingMessageId) {
      return;
    }

    const chatId = Number(selectedChat);
    if (!Number.isFinite(chatId)) return;

    const delay = unreadDividerMessageId ? 650 : 150;
    const timer = window.setTimeout(() => {
      sendEventRef.current({
        type: 'message:read',
        chat_id: chatId,
        message_id: latestIncomingMessageId,
      });
      lastReadSentMessageIdRef.current[selectedChat] = latestIncomingMessageId;
    }, delay);

    return () => window.clearTimeout(timer);
  }, [currentUserId, messages, selectedChat, unreadDividerMessageId]);

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return chatList.filter((chat) => {
      const matchesFilter =
        chatFilter === 'all'
          ? true
          : chatFilter === 'groups'
            ? chat.type === 'group' || chat.type === 'channel'
            : chat.type === 'private';

      if (!matchesFilter) return false;

      if (!query) return true;

      return chat.name.toLowerCase().includes(query) || chat.lastMessage.toLowerCase().includes(query);
    });
  }, [chatFilter, chatList, searchQuery]);

  const displayChats = useMemo(
    () =>
      filteredChats.map((chat) => ({
        ...chat,
        typingText: getChatTypingPreview(chat.id),
      })),
    [filteredChats, getChatTypingPreview]
  );

  const chatHeaderStatusText = selectedChatTypingText ?? (wsLastError ? 'Aloqa xatosi' : wsReconnecting ? 'Qayta ulanmoqda...' : !wsConnected ? 'Ulanmoqda...' : null);

  return (
    <>
      <ChatStyles />
      <div className="h-screen mobile-vh flex gap-0 overflow-hidden" style={{ background: t.bgBase }}>
        <ChatSidebar
          chats={displayChats}
          selectedChatId={selectedChat}
          searchQuery={searchQuery}
          chatFilter={chatFilter}
          showChatList={showChatList}
          onSearchChange={setSearchQuery}
          onChatFilterChange={setChatFilter}
          onSelectChat={handleSelectChat}
          onOpenSideMenu={() => setShowSideMenu(true)}
        />

        <div
          className={`${showChatList ? 'hidden' : 'flex'} lg:flex flex-1 flex-col min-w-0`}
          style={{ background: t.bgBase }}
        >
          {selectedChatDisplay ? (
            <>
              <ChatHeader
                chat={selectedChatDisplay}
                onBack={() => setShowChatList(true)}
                onOpenInfo={handleOpenChatInfo}
                statusText={chatHeaderStatusText}
              />

              <MessagesList
                messages={messages}
                quickReactions={quickReactions}
                loading={selectedChatDetailLoading}
                error={chatContentError}
                hoveredMessageId={hoveredMessage}
                reactionPickerMessageId={reactionPickerMessage}
                actionMenuMessageId={actionMenuMessage}
                messageActionsModalId={showMessageActionsModal}
                unreadDividerMessageId={unreadDividerMessageId}
                autoScrollKey={selectedChat}
                typingIndicatorText={selectedChatTypingText}
                onHoverMessage={setHoveredMessage}
                onToggleReactionPicker={handleOpenReactionPicker}
                onReact={handleReaction}
                onReply={handleReply}
                onForward={handleForward}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onCloseActionMenu={handleCloseActionMenu}
                onOpenMessageActionsModal={handleOpenMessageActionsModal}
                onCloseMessageActionsModal={handleCloseMessageActionsModal}
                onScrollToReply={handleScrollToReply}
              />

              <MessageInput
                message={message}
                editingMessage={editingMessage}
                replyToMessage={replyToMessage}
                showAttachmentOptions={showAttachmentOptions}
                showEmojiPicker={showEmojiPicker}
                attachments={attachmentUploads.attachments}
                isUploadingAttachments={attachmentUploads.isUploading}
                hasFailedAttachments={attachmentUploads.hasFailedUploads}
                recorder={{
                  kind: mediaRecorder.kind,
                  isRecording: mediaRecorder.isRecording,
                  duration: mediaRecorder.duration,
                  previewUrl: mediaRecorder.previewUrl,
                  stream: mediaRecorder.stream,
                  error: mediaRecorder.error,
                }}
                onMessageChange={handleMessageChange}
                onSendMessage={handleSendMessage}
                onAddFiles={handleAddAttachments}
                onRemoveAttachment={attachmentUploads.removeAttachment}
                onRetryAttachment={attachmentUploads.retryAttachment}
                onStartRecording={(kind) => void mediaRecorder.start(kind)}
                onStopRecording={mediaRecorder.stop}
                onCancelRecording={mediaRecorder.reset}
                onUseRecording={handleUseRecording}
                onToggleAttachmentOptions={() => {
                  setShowAttachmentOptions((current) => !current);
                  setShowEmojiPicker(false);
                }}
                onToggleEmojiPicker={() => {
                  setShowEmojiPicker((current) => !current);
                  setShowAttachmentOptions(false);
                }}
                onCloseAttachmentOptions={() => setShowAttachmentOptions(false)}
                onCloseEmojiPicker={() => setShowEmojiPicker(false)}
                onClearReply={() => setReplyToMessage(null)}
                onCancelEdit={handleCancelEdit}
                onKeyDown={handleMessageKeyDown}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: t.bgButton }}>
                  <MessageCircle className="w-10 h-10" style={{ color: t.textMuted }} />
                </div>
                <h3 className="text-lg font-semibold mb-2" style={{ color: t.textPrimary }}>
                  Suhbatni tanlang
                </h3>
                <p className="text-sm" style={{ color: t.textMuted }}>
                  Xabar almashinishni boshlash uchun suhbatni tanlang
                </p>
                {selectedChatDetailLoading && (
                  <p className="mt-3 text-xs" style={{ color: t.textMuted }}>
                    Chat ma'lumotlari yuklanmoqda...
                  </p>
                )}
                {isChatsLoading && (
                  <p className="mt-3 text-xs" style={{ color: t.textMuted }}>
                    Chatlar yuklanmoqda...
                  </p>
                )}
                {chatsError && !isChatsLoading && (
                  <p className="mt-3 text-xs" style={{ color: '#EF4444' }}>
                    {chatsError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <GroupInfoPanel
          open={showGroupInfo && selectedChatDisplay?.type !== 'private'}
          chat={selectedChatDisplay}
          members={groupMembers}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={() => setNotificationsEnabled((current) => !current)}
          onClose={() => setShowGroupInfo(false)}
        />

        <UserInfoPanel
          open={showUserInfo && selectedChatDisplay?.type === 'private'}
          chat={selectedChatDisplay}
          onClose={() => setShowUserInfo(false)}
        />
      </div>

      <SideMenu
        open={showSideMenu}
        onClose={() => setShowSideMenu(false)}
        onOpenContacts={() => {
          setShowSideMenu(false);
          setShowContactsModal(true);
        }}
      />

      <ForwardModal
        open={showForwardModal}
        chats={chatList}
        searchQuery={forwardSearchQuery}
        selectedChatIds={selectedForwardChatIds}
        forwardingMessage={forwardingMessage}
        onSearchChange={setForwardSearchQuery}
        onToggleChat={handleToggleForwardChat}
        onConfirmForward={handleConfirmForward}
        onClose={handleCloseForwardModal}
      />

      <ContactsModal
        open={showContactsModal}
        contacts={contacts}
        searchQuery={contactsSearchQuery}
        onSearchChange={setContactsSearchQuery}
        onClose={() => setShowContactsModal(false)}
      />

      {deleteConfirmMessage && (
        <>
          <div
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.5)' }}
            onClick={handleCancelDelete}
          />
          <div
            className="fixed z-[60] left-1/2 top-1/2 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 shadow-2xl"
            style={{ background: t.bgCard, border: `1px solid ${t.border}` }}
          >
            <h3 className="text-base font-semibold" style={{ color: t.textPrimary }}>
              Bu xabar o'chirilsinmi?
            </h3>
            <p className="mt-2 text-sm leading-6" style={{ color: t.textMuted }}>
              {getMessagePreviewText(deleteConfirmMessage)}
            </p>

            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={handleCancelDelete}
                className="flex-1 rounded-xl px-4 py-3 text-sm font-medium transition-all"
                style={{ background: t.bgInput, color: t.textPrimary, border: `1px solid ${t.border}` }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl px-4 py-3 text-sm font-medium transition-all"
                style={{
                  background: '#EF4444',
                  color: '#fff',
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
