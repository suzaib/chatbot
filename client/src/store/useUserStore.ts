import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "../types/user";

interface UserStore{
    user:User | null;
    isAuthenticated:boolean;
    setUser:(user:User)=>void;
    clearUser:()=>void;
}

const useUserStore=create<UserStore>()(
    persist(
        (set)=>({
            user:null,
            isAuthenticated:false,

            setUser:(user)=>set({user,isAuthenticated:true}),
            clearUser:()=>set({user:null,isAuthenticated:false}),
        }),
        {
            name:"user-storage",
            partialize:(state)=>({
                user:state.user ? {
                    _id:state.user._id,
                    username:state.user.username,
                    email:state.user.email,
                    profilePicture:state.user.profilePicture,
                    about:state.user.about,
                    lastSeen:state.user.lastSeen,
                    isOnline:state.user.isOnline,
                    isVerified:state.user.isVerified,
                    agreed:state.user.agreed,
                    createdAt:state.user.createdAt,
                    updatedAt:state.user.updatedAt,
                }
                : null,
                isAuthenticated:state.isAuthenticated
            })
        }
    )
)

export default useUserStore;