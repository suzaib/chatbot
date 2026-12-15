import type { User } from "./user";
import type { Reaction } from "./reaction";

export type MessageStatus = "send" | "delivered" | "read" | "failed";
export type MessageParticipant = Pick<User,"_id"> & 
    Partial<Pick<User, "username" | "profilePicture">>;

export interface Message {
    _id: string;
    conversation: string;
    sender: User;
    receiver: User;
    content?: string;
    imageOrVideoURL?: string;
    contentType?: "image" | "video" | "text";
    reactions: Reaction[];
    messageStatus: MessageStatus;
    createdAt: string;
    updatedAt: string;
}