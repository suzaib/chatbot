import type {User} from "./user";

export interface ContactLastMessage{
    _id:string;
    content?:string;
    createdAt:string;
    sender:string;
    receiver:string;
}

export interface ContactConversation{
    _id:string;
    participants:string[];
    lastMessage?:ContactLastMessage | null;
    unreadCount:number;
}

export interface Contact extends Pick<User,"_id" | "username" | "profilePicture" | "lastSeen" | "isOnline" | "about">{
    conversation:ContactConversation | null;
}