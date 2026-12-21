import type { User } from "./user";
import type {Message} from "./message";

export interface Conversation{
    _id:string;
    participants:Pick<User,"_id">[];
    lastMessage?:Message|null;
    unreadCount:number;
}

