import { create } from "zustand";
import type { User } from "../types/user";
import axios from "axios";
import axiosInstance from "../services/url.service";
import { getSocket } from "../services/chat.service";

import type { Reaction } from "../types/reaction";
import type { Message, MessageStatus } from "../types/message";
import type { Conversation } from "../types/conversation";

//Representing the actual backend response
interface ApiResponse<T> {
    status: "success" | "error";
    message: string;
    data: T;
}

const getErrorMessage = (error: unknown, fallback: string): string => {

    //Case I : Axios Error => extract the backend error message
    if (axios.isAxiosError<{ message?: string }>(error)) return error.response?.data?.message ?? error.message;

    //Case II : Normal Error => extract its message
    if (error instanceof Error) return error.message;

    //Case III : Anything else => return a fallback message
    return fallback;
}
interface MessageStatusUpdateEvent {
    messageId: string;
    messageStatus: MessageStatus;
}

interface MessageDeletedEvent {
    deletedMessageId: string;
}

interface TypingEvent {
    userId: string;
    conversationId: string;
    isTyping: boolean;
}

interface ReactionUpdateEvent {
    messageId: string;
    reactions: Reaction[];
}

interface UserStatus {
    isOnline: boolean;
    lastSeen: string | null;
}
interface OnlineUserStatus {
    userId: string;
    isOnline: boolean;
    lastSeen?: string | null;
}

interface ChatStore {
    conversations: Conversation[]; //No need to introduce a nullable state when an empty array already means no conversations
    currentConversation: string | null; //Current conversation only stores conversation ID
    currentUser: User | null;
    messages: Message[];
    loading: boolean;
    error: string | null;
    onlineUsers: Map<string, UserStatus>;
    typingUsers: Map<string, Set<string>>;

    initSocketListeners: () => void;
    setCurrentUser: (user: User | null) => void;
    fetchConversations: () => Promise<Conversation[] | null>;
    fetchMessages: (conversationId: string) => Promise<Message[]>;
    sendMessage: (formData: FormData) => Promise<Message>;
    receiveMessage: (message: Message) => void;
    markMessagesAsRead: () => Promise<void>;
    deleteMessage: (messageId: string) => Promise<boolean>;

    addReaction: (messageId: string, emoji: string) => void;

    startTyping: (receiverId: string) => void;
    stopTyping: (receiverId: string) => void;
    isUserTyping: (userId: string) => boolean;

    isUserOnline: (userId: string) => boolean | null;
    getUserLastSeen: (userId: string) => string | null;

    cleanup: () => void;
}



const useChatStore = create<ChatStore>((set, get) => ({
    conversations: [], //list of all conversations
    currentConversation: null,
    currentUser: null,
    messages: [],
    loading: false,
    error: null,
    onlineUsers: new Map(),
    typingUsers: new Map(),


    //Socket Event Listener
    initSocketListeners: () => {
        const socket = getSocket();
        if (!socket) return;

        //Remove existing Listeners to prevent duplicate handlers
        socket.off("receive_message");
        socket.off("user_typing");
        socket.off("user_status");
        socket.off("message_error");
        socket.off("message_deleted");
        socket.off("message_status_update");
        socket.off("reaction_update");

        //Listen for incoming messages
        socket.on("receive_message", (message: Message) => {

            //When a message arrives, the zustand store gets updated and we fetch the messages by get(used to get the current state)
            get().receiveMessage(message);

            //The receiveMessage function already has the set() function which updates the store
        });

        //Update message status
        socket.on("message_status_update", ({ messageId, messageStatus }: MessageStatusUpdateEvent) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId ? { ...msg, messageStatus } : msg)
            }))
        })

        //Handle reaction on message
        socket.on("reaction_update", ({ messageId, reactions }: ReactionUpdateEvent) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId ? { ...msg, reactions } : msg)
            }))
        })

        //Handle message removal from local state
        socket.on("message_deleted", ({ deletedMessageId }: MessageDeletedEvent) => {
            set((state) => ({
                messages: state.messages.filter((msg) => msg._id !== deletedMessageId)
            }))
        })

        //Handle any message sending error
        socket.on("message_error", (error: unknown) => {
            console.error("message error", error)
        })

        //Listener for typing users
        //The map stores conversationIDs->Set of userIDs
        //So the map looks like this :
        //ConvoID1->{user1, user2}
        socket.on("user_typing", ({ userId, conversationId, isTyping }: TypingEvent) => {
            set((state) => {
                const newTypingUsers = new Map(state.typingUsers);

                //We create a new copy of the set
                const typingSet = new Set(newTypingUsers.get(conversationId) ?? []);

                //If the user is typing, we add him to the set, otherwise we remove him
                //Since we are using a set, we can't add it twice
                if (isTyping) typingSet.add(userId);
                else typingSet.delete(userId);

                //If the typingSet contains atleast one user who is typing in that conversation, we add it to the map
                if (typingSet.size > 0) newTypingUsers.set(conversationId, typingSet);

                //Else we remove that conversationID
                else newTypingUsers.delete(conversationId);

                return { typingUsers: newTypingUsers };
            })
        })

        //Track user's online/offline status
        socket.on("user_status", ({ userId, isOnline, lastSeen }: OnlineUserStatus) => {
            set((state) => {
                const newOnlineUsers = new Map(state.onlineUsers);

                newOnlineUsers.set(userId, {
                    isOnline,
                    lastSeen: lastSeen ?? null
                });

                return { onlineUsers: newOnlineUsers }
            })
        })


    },

    setCurrentUser: (user: User | null) => set({ currentUser: user }),

    //Fetch all conversations
    fetchConversations: async () => {
        set({ loading: true, error: null });

        try {
            const { data: response } = await axiosInstance.get<ApiResponse<Conversation[]>>("/chats/conversations");
            const conversations = response.data ?? [];

            set({
                conversations,
                loading: false
            });

            //Emit status check for all users, that is, check which user is online or offline
            const { currentUser } = get();

            if (currentUser) {
                const socket = getSocket();

                conversations.forEach((conversation) => {
                    const otherUser = conversation.participants.find(
                        (p) => p._id !== currentUser._id
                    );

                    if (!otherUser) return;


                    socket.emit("get_user_status", otherUser._id, (status: UserStatus) => {
                        set((state) => {
                            const newOnlineUsers = new Map(state.onlineUsers);
                            newOnlineUsers.set(otherUser._id, {
                                isOnline: status.isOnline,
                                lastSeen: status.lastSeen
                            });
                            return { onlineUsers: newOnlineUsers }
                        })
                    })
                })
            }

            return conversations;
        }
        catch (error: unknown) {
            set({
                error: getErrorMessage(error, "Failed to fetch conversations"),
                loading: false,
            })
            return null;
        }
    },

    //Fetch messages for a conversation
    fetchMessages: async (conversationId: string) => {
        if (!conversationId) return [];

        set({ loading: true, error: null });


        try {
            const { data: response } = await axiosInstance.get<ApiResponse<Message[]>>(`/chats/conversation/${conversationId}/messages`);

            const messageArray = response.data ?? [];


            set({
                messages: messageArray,
                currentConversation: conversationId,
                loading: false
            })

            //Mark unread messages as read
            void get().markMessagesAsRead();

            return messageArray;
        }
        catch (error: unknown) {
            set({
                error: getErrorMessage(error, "Failed to fetch message"),
                loading: false
            })

            return [];
        }
    },

    //Send messages in real time
    sendMessage: async (formData) => {
        const senderId = formData.get("sender_id");
        const receiverId = formData.get("receiver_id");

        if (typeof senderId !== "string" || typeof receiverId !== "string" || !senderId || !receiverId) throw new Error("Invalid sender or receiver ID");

        const currentUser = get().currentUser;

        if (!currentUser || currentUser._id !== senderId) throw new Error("Invalid authenticated sender");

        const mediaValue = formData.get("media");
        const media = mediaValue instanceof File ? mediaValue : null;

        const contentValue = formData.get("content");
        const content = typeof contentValue === 'string' ? contentValue.trim() : "";

        //The message must have either media or some content
        if (!media && !content) throw new Error("Message content or media is required");

        if (media && !media.type.startsWith("image/") && !media.type.startsWith("video/")) throw new Error("Unsupported media type");

        //Match the field names expected by the backend
        formData.set("senderId", senderId);
        formData.set("receiverId", receiverId);

        const { conversations } = get();

        const existingConversation = conversations.find((conv) =>
            conv.participants.some((p) => p._id === senderId) &&
            conv.participants.some((p) => p._id === receiverId)
        );

        const conversationId = existingConversation?._id ?? null;
        const tempId = `temp-${crypto.randomUUID()}`;
        const previewUrl = media ? URL.createObjectURL(media) : undefined;

        const now = new Date().toISOString();

        const receiver = existingConversation?.participants.find((participant) => participant._id === receiverId);

        //Suppose we send a message, then for it to be displayed on our screen, it first needs to go to the server, get stored in the backend and then be showed on our UI
        //But this is time taking so we immediately show the msg in our chat and after the whole processes is finished we replace its temp id by the actual mongodb id
        const optimisticMessage: Message = {
            _id: tempId,
            conversation: conversationId,
            sender: currentUser,
            receiver: receiver ?? { _id: receiverId },
            content: content || undefined,
            imageOrVideoURL: previewUrl,
            contentType: media ? media.type.startsWith("image/") ? "image" : "video" : "text",
            reactions: [],
            createdAt: now,
            messageStatus: "send"
        }

        set((state) => ({
            messages: [...state.messages, optimisticMessage],
            currentConversation: conversationId ?? state.currentConversation
        }));

        try {
            //The backend determines the actual delivery status
            formData.delete("messageStatus");
            const { data: response } = await axiosInstance.post<ApiResponse<Message>>(
                "/chats/send-message",
                formData
            )

            const messageData = response.data;
            if (!messageData) throw new Error("Server returned an invalid message response");

            //Release the temporary media preview url
            if (previewUrl) URL.revokeObjectURL(previewUrl);

            //Replace the optimistic message with the persisted message
            set((state) => ({
                messages: state.messages.map((msg) => msg._id === tempId ? messageData : msg),
                currentConversation: messageData.conversation
            }))

            //Synchronize the conversation list, specially for new chats
            void get().fetchConversations();
            return messageData;
        }
        catch (error) {
            console.error("Error sending message", error);
            set((state) => ({
                messages: state.messages.map((msg) => msg._id === tempId ? { ...msg, messageStatus: "failed" } : msg),
                error: getErrorMessage(error, "Failed to send message")
            }));
            throw error;
        }
    },



    //Receive Messages
    //The socket gives us the message but we still need to update our zustand store with the message and update the UI as well
    receiveMessage: (message) => {

        //If no message was received, the function won't be executed
        if (!message) return;

        //We then fetch the current information from the store, from get method which gives the current state of the zustand store
        const { currentConversation, currentUser, messages } = get();

        //Current Conversation is the one open
        //Current User is the logged in user
        //Messages are all the messages in the open chat

        //If the message is already in the message array, that is, it is already in the UI, just return
        if (messages.some((msg) => msg._id === message._id)) return;

        //Check if we are viewing the same conversation in which the new message has arrived
        const isCurrentConversation = message.conversation === currentConversation;

        //This is to check whether the message was actually send to us or sent by us
        //Optional chaining in currentUser since it could be null during initialization or logout
        const isReceivedMessage = message.receiver._id === currentUser?._id;

        //Add the message only if its conversation is currently open
        if (isCurrentConversation) {
            set((state) => ({
                messages: [...state.messages, message]
            }));

            //Automatically mark received messages as read
            if (isReceivedMessage) void get().markMessagesAsRead();
        }

        //Update conversation preview and unread count
        set((state) => ({
            conversations: state.conversations.map((conv) => {

                //Ignore the conversations that don't belong to this message
                if (conv._id !== message.conversation) return conv;

                //We will increment is the current conversation is not the one where message was received
                const shouldIncrementUnread = isReceivedMessage && !isCurrentConversation;
                return {
                    ...conv,
                    lastMessage: message,
                    unreadCount: shouldIncrementUnread ? conv.unreadCount + 1 : conv.unreadCount
                }
            })
        }))
    },


    //Mark as read
    markMessagesAsRead: async () => {

        //Taking all the messages and the current User from the zustand store
        const { messages, currentUser } = get();

        //If there are no messages or no user, there is nothing to do , so just return
        if (!messages.length || !currentUser) return;

        //Find all unread messages
        const unreadMessages = messages.filter((msg) =>
            msg.messageStatus !== "read" &&
            msg.receiver._id === currentUser._id
        );

        //If there are no unread messages, return
        if (!unreadMessages.length) return;

        //Get an array containing ids of unread messages
        const unreadIds = unreadMessages.map((msg) => msg._id);

        try {

            //We first tell our server to mark these messages as read, so it updates the database accordingly
            await axiosInstance.post("/chats/messages/read", { messageIds: unreadIds });

            //Now we update the frontend immediately as well as the zustand store
            set((state) => ({
                messages: state.messages.map((msg) =>
                    unreadIds.includes(msg._id) ? { ...msg, messageStatus: "read" } : msg)
            }))

            const senderId = unreadMessages[0]?.sender._id;

            //Tell the sender that these messages were read, so the blue tick appears on that side
            if (senderId) {
                getSocket().emit("message_read", {
                    messageIds: unreadIds,
                    senderId
                })
            }
        }
        catch (error: unknown) {
            console.error("Failed to mark messages as read", error);
        }
    },

    //Deleting Messages
    deleteMessage: async (messageId) => {
        try {
            await axiosInstance.delete(`/chats/messages/${messageId}`);

            const deletedMessage = get().messages.find((msg) => msg._id === messageId);

            //Release any temporary object URL
            if (deletedMessage?.imageOrVideoURL?.startsWith("blob:")) URL.revokeObjectURL(deletedMessage.imageOrVideoURL);

            //Filter the messages to remove the one which we just deleted
            set((state) => ({
                messages: state.messages.filter((msg) => msg._id !== messageId)
            }))

            return true;
        }
        catch (error: unknown) {
            console.error("Error deleting message", error);
            set({ error: getErrorMessage(error, "Failed to delete message") })
            return false;
        }
    },

    //Add or Change Reactions
    addReaction: (messageId, emoji) => {

        //Get the current user first
        const currentUser = get().currentUser;

        //Return if no current user
        if (!currentUser) return;

        //Emit the socket event
        getSocket().emit("add_reactions", {
            messageId,
            emoji,
            userId: currentUser._id
        })
    },

    //Now we create typing indicator events which will be called when the user starts or stops typing
    //Starting typing indicator
    startTyping: (receiverId) => {
        const { currentConversation } = get();
        const socket = getSocket();
        if (!socket || !currentConversation || !receiverId) return;

        socket.emit("typing_start", {
            conversationId: currentConversation,
            receiverId
        })
    },

    //Stop typing indicator
    stopTyping: (receiverId) => {
        const { currentConversation } = get();
        const socket = getSocket();
        if (!socket || !currentConversation || !receiverId) return;

        socket.emit("typing_stop", {
            conversationId: currentConversation,
            receiverId
        })
    },

    //Check whether the user is typing or not
    isUserTyping: (userId) => {
        const { typingUsers, currentConversation } = get();
        if (!currentConversation || !userId) return false;

        return typingUsers.get(currentConversation)?.has(userId) ?? false;
    },

    //Is user online
    isUserOnline: (userId) => {
        if (!userId) return null;
        const { onlineUsers } = get();
        return onlineUsers.get(userId)?.isOnline ?? null;
    },

    getUserLastSeen: (userId) => {
        if (!userId) return null;
        const { onlineUsers } = get();
        return onlineUsers.get(userId)?.lastSeen ?? null;
    },

    //Reset the state using  the cleaner function
    cleanup: () => {

        const { messages } = get();

        //Releasing temporary media URLs
        messages.forEach((msg) => {
            if (msg.imageOrVideoURL?.startsWith("blob:")) URL.revokeObjectURL(msg.imageOrVideoURL);
        })
        set({
            conversations: [],
            currentConversation: null,
            currentUser: null,
            messages: [],
            loading: false,
            error: null,
            onlineUsers: new Map(),
            typingUsers: new Map(),
        })
    }


}))

export default useChatStore;