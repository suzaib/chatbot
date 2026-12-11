import axios from "axios";

const BACKEND_URL=import.meta.env.VITE_BACKEND_URL;
if(!BACKEND_URL) throw new Error("Backend URL is missing");

const apiUrl=`${BACKEND_URL}/api`;

const axiosInstance=axios.create({
    baseURL:apiUrl,
    withCredentials:true, //Required to send cookies with credentials
})

export default axiosInstance;