export interface User{
    _id:string;
    username?:string;
    email:string;
    profilePicture?:string;
    about?:string;
    lastSeen?:string|null;
    isOnline:boolean;
    isVerified:boolean;
    agreed:boolean;
    createdAt?:string;
    updatedAt?:string;
}