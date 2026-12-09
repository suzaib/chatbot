import axiosInstance from "./url.service"
import type { Contact } from "../types/contact";
import type {User} from "../types/user";

interface UpdateProfileResponse{
    status:"success" | "error";
    message:string;
    data:User | null;
}

interface GetAllUsersResponse{
    status:"success" | "error";
    message:string;
    data:Contact[] | null;
}

const sendOtp=async(email)=>{
    try{
        const response=await axiosInstance.post("/auth/send-otp",{email});
        return response.data;
    }
    catch(error){
        throw error.response? error.response.data:error.message;
    }
}

const verifyOtp=async(email,otp)=>{
    try{
        const response=await axiosInstance.post("/auth/verify-otp",{email,otp});
        return response.data;
    }
    catch(error){
        throw error.response? error.response.data:error.message;
    }
}

const updateUserProfile=async(updatedData:FormData):Promise<UpdateProfileResponse>=>{
    const response=await axiosInstance.put<UpdateProfileResponse>("/auth/update-profile",updatedData);
    return response.data;
}

const checkUserAuth=async()=>{
    try{
        const response=await axiosInstance.get("/auth/check-auth");
        if(response.data.status==='success') return {isAuthenticated:true,user:response?.data?.data};
        return {isAuthenticated:false};
    }
    catch(error){
        throw error.response? error.response.data:error.message;
    }
}

const logoutUser=async()=>{
    try{
        const response=await axiosInstance.get("/auth/logout");
        return response.data;
    }
    catch(error){
        throw error.response? error.response.data:error.message;
    }
}

const getAllUsers=async():Promise<GetAllUsersResponse>=>{
    const response=await axiosInstance.get<GetAllUsersResponse>("/auth/users");
    return response.data;
}

export{
    sendOtp,
    verifyOtp,
    updateUserProfile,
    checkUserAuth,
    logoutUser,
    getAllUsers
}