import axiosInstance from "./url.service"
import type { Contact } from "../types/contact";
import type {User} from "../types/user";
import axios from "axios";

type ApiResponse<T>=
    | {
        status:"success";
        message:string;
        data:T;
    }
    | {
        status:"error";
        message:string;
        data:null;
    };

type UpdateProfileResponse=ApiResponse<User>;
type GetAllUsersResponse=ApiResponse<Contact[]>;
type SendOtpResponse=ApiResponse<{email:string}>;
type VerifyOtpResponse=ApiResponse<{user:User}>;
type CheckAuthResponse=ApiResponse<User>;
type LogoutResponse=ApiResponse<null>;

type AuthResult=|{isAuthenticated:true; user:User} | {isAuthenticated:false};

const handleApiError=(error:unknown):never=>{
    if(axios.isAxiosError<{message?:string}>(error)){
        throw new Error(error.response?.data.message || error.message);
    }

    if(error instanceof Error) throw error;
    throw new Error("An unexpected error occured");
}

const sendOtp=async(email:string):Promise<SendOtpResponse>=>{
    try{
        const response=await axiosInstance.post<SendOtpResponse>("/auth/send-otp",{email});
        return response.data;
    }
    catch(error){
        return handleApiError(error);
    }
}

const verifyOtp=async(email:string,otp:string):Promise<VerifyOtpResponse>=>{
    try{
        const response=await axiosInstance.post<VerifyOtpResponse>("/auth/verify-otp",{email,otp});
        return response.data;
    }
    catch(error){
        return handleApiError(error);
    }
}

const updateUserProfile=async(updatedData:FormData):Promise<UpdateProfileResponse>=>{
    try{
        const response=await axiosInstance.put<UpdateProfileResponse>("/auth/update-profile",updatedData);
        return response.data;
    }
    catch(error){
        return handleApiError(error);
    }
}

const checkUserAuth=async():Promise<AuthResult>=>{
    try{
        const response=await axiosInstance.get<CheckAuthResponse>("/auth/check-auth");
        if(response.data.status==='success') return {isAuthenticated:true,user:response.data.data};
        return {isAuthenticated:false};
    }
    catch(error){
        if(axios.isAxiosError(error) && error.response?.status===401) return {isAuthenticated:false};
         return handleApiError(error);
    }
}

const logoutUser=async():Promise<LogoutResponse>=>{
    try{
        const response=await axiosInstance.post<LogoutResponse>("/auth/logout");
        if(response.data.status!=="success") throw new Error(response.data.message || "Failed to log out");
        return response.data;
    }
    catch(error){
        return handleApiError(error);
    }
}

const getAllUsers=async():Promise<GetAllUsersResponse>=>{
    try{
        const response=await axiosInstance.get<GetAllUsersResponse>("/auth/users");
        return response.data;
    }
    catch(error){
        return handleApiError(error);
    }
}

export{
    sendOtp,
    verifyOtp,
    updateUserProfile,
    checkUserAuth,
    logoutUser,
    getAllUsers
}