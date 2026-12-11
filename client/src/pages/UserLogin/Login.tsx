import { useState,useEffect } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {useForm} from "react-hook-form";
import {toast} from "react-toastify";
import useLoginStore from '../../store/useLoginStore.js';
import useUserStore from "../../store/useUserStore.js";
import useThemeStore from "../../store/useThemeStore";
import { motion } from 'framer-motion';
import { sendOtp, verifyOtp,updateUserProfile } from "../../services/user.service.js";



//Import everything from yup and put it inside an object named yup
import * as yup from 'yup';

import { yupResolver } from "@hookform/resolvers/yup";
import { FaArrowLeft, FaPlus, FaUser, FaWhatsapp } from 'react-icons/fa';
import Spinner from '../../utils/Spinner';

//Validation Schema
const loginValidationSchema = yup
  .object()//The data being validated is an object
  .shape({//Defines the shape/structure of the object
    email: yup.string().trim().email("Please enter valid email").required("Email is required")
  })


const otpValidationSchema = yup
  .object()
  .shape({
    otp: yup.string()
    .matches(/^[0-9]{6}$/,"OTP must be exactly 6 digits")
    .required("OTP is required")
  })

const profileValidationSchema = yup
  .object()
  .shape({
    username: yup.string().trim().required("username is required"),
    agreed: yup.boolean()
    .oneOf([true], "You must accept the terms and conditions")
    .required("You must accept the terms and conditions")
  })

type LoginFormData=yup.InferType<typeof loginValidationSchema>;
type OtpFormData=yup.InferType<typeof otpValidationSchema>;
type ProfileFormData=yup.InferType<typeof profileValidationSchema>;


//Avatars
const avatars = [
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Mimi',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Jasper',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Luna',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Zoe',
]
const Login = () => {
  const { step, setStep, userEmailData, setUserEmailData, resetLoginState } = useLoginStore();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [selectedAvatar, setSelectedAvatar] = useState(avatars[0]);

  const [profilePictureFile, setProfilePictureFile] = useState<File|null>(null); //This stores the actual file
  const [profilePicture, setProfilePicture] = useState<string|null>(null);  //This stores the url of the image

  const [error, setError] = useState("");
  const navigate = useNavigate();

  const theme=useThemeStore((state)=>state.theme);

  const { setUser } = useUserStore();

  const [loading, setLoading] = useState(false);

  const {
    register: loginRegister,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginFormData>({ resolver: yupResolver(loginValidationSchema) });

  const {
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpErrors },
    setValue: setOtpValue,
    reset:resetOtpForm
  } = useForm<OtpFormData>({ 
    resolver: yupResolver(otpValidationSchema),
    defaultValues:{otp:""}
  });

  const {
    register: profileRegister,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    watch
  } = useForm<ProfileFormData>({ 
    resolver: yupResolver(profileValidationSchema),
    defaultValues:{
      username:"",
      agreed:false
    } });

  const onLoginSubmit = async ({email}:LoginFormData) => {
    try {
      setError("");
      setLoading(true);
      if (email) {
        const response = await sendOtp(email);
        if(response.status!=='success') throw new Error(response.message || "Failed to send OTP");

        toast.info("OTP is sent to your email");
        setUserEmailData({ email });
        setStep(2);
      }
    }
    catch (error) {
      console.error(error);
      setError(
        error instanceof Error? error.message : "Failed to send OTP");
    }
    finally {
      setLoading(false);
    }
  }

  const onOtpSubmit = async ({otp:otpString}:OtpFormData) => {
    try {
      setError("");
      setLoading(true);
      if (!userEmailData?.email) throw new Error("Email data is missing");

      const response=await verifyOtp(userEmailData.email,otpString);
      if(response.status!=='success') throw new Error(response.message || "Failed to verify OTP");

      toast.success("Otp is verified successfully");
      const user = response.data?.user;
      if(!user) throw new Error("User data is missing");

      if (user.username && user.profilePicture) {
        setUser(user);
        toast.success("Welcome to sphinx");
        navigate('/home',{replace:true});
        resetLoginState();
      }
      else setStep(3);
    }
    catch (error) {
      console.error(error);
      setError(
        error instanceof Error? error.message : "Failed to verify OTP");
    }
    finally {
      setLoading(false);
    }
  }

  const handleFileChange = (e:ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if(!file.type.startsWith("image/")){
        setError("Please select a valid image");
        return;
      }
      setError("");
      setProfilePictureFile(file);
      setProfilePicture(URL.createObjectURL(file));
    }
  }

  useEffect(()=>{
    return ()=>{
      if(profilePicture) URL.revokeObjectURL(profilePicture);
    }
  },[profilePicture])

  const onProfileSubmit = async (data: ProfileFormData) => {
    try {
      setError("");
      setLoading(true);
      const formData = new FormData();
      formData.append("username", data.username);
      formData.append("agreed", String(data.agreed));
      if (profilePictureFile) formData.append("media", profilePictureFile);
      else formData.append("profilePicture", selectedAvatar);

      const response=await updateUserProfile(formData);
      if(response.status!=="success" || !response.data) throw new Error(response.message || "Failed to update profile");
      setUser(response.data);
      toast.success("Welcome back to sphinx");
      navigate('/home', {replace:true});
      resetLoginState();
    }
    catch (error) {
      console.error(error);
      setError(
        error instanceof Error ? error.message : "Failed to update user profile");
    }
    finally {
      setLoading(false);
    }
  }

  const handleOtpChange = (idx:number, val:string) => {
    if(!/^[0-9]?$/.test(val)) return;
    const newOtp = [...otp]; //Creating a copy of the old otp array
    newOtp[idx] = val;
    setOtp(newOtp);
    setOtpValue("otp", newOtp.join(""),{ shouldValidate:true});
    if (val && idx < 5) document.getElementById(`otp-${idx + 1}`)?.focus();
  }

  const handleBack = () => {
    setStep(1);
    setUserEmailData(null);
    setOtp(["", "", "", "", "", ""]);
    resetOtpForm();
    setError("");
  }

  const ProgressBar = () => (
    <div className={`w-full ${theme === 'dark' ? "bg-gray-700" : "bg-gray-200"} rounded-full h-2.5 mb-6`}>
      <div className="bg-green-500 h-2.5 rounded-full transition-all duration-500 ease-in-out"
        style={{ width: `${(step / 3) * 100}%` }}>
      </div>
    </div>
  )

  return (
    <div className={`min-h-screen ${theme === 'dark' ? "bg-gray-900" : "bg-gradient-to-br from-green-400 to-blue-500"} flex items-center justify-center p-4 overflow-hidden`}>
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`${theme === 'dark' ? "bg-gray-800 text-white" : "bg-white"} p-6 md:p-8 rounded-lg shadow-2xl w-full max-w-md relative z-10`}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2, type: 'spring', stiffness: 260, damping: 20 }}
          className="w-24 h-24 bg-green-500 rounded-full mx-auto mb-6 flex items-center justify-center"
        >
          <FaWhatsapp className="w-16 h-16 text-white" />
        </motion.div>

        <h1 className={`text-3xl font-bold text-center mb-6 ${theme === "dark" ? "text-white" : "text-gray-800"}`}>
        Whatsapp Login
        </h1>
      <ProgressBar />

      {error && <p className="text-red-500 text-center mb-4">{error}</p>}

      {step === 1 && (
        <form className="space-y-4" onSubmit={handleLoginSubmit(onLoginSubmit)}>
          <p className={`text-center ${theme === 'dark' ? "text-gray-300" : "text-gray-600"} mb-4  `}>
            Enter Your Email to recieve a verification code
          </p>
          <div className="relative">
            <div className="flex">
              <div className="relative w-1/3">
                <button
                  disabled={loading}
                  type="button"
                  className={`flex-shrink-0 z-10 inline-flex items-center py-2.5 px-4 text-sm font-medium text-center ${theme === 'dark' ? "text-white bg-gray-700 border-gray-600" : "text-gray-900 bg-gray-100 border-gray-300"} border rounded-s-lg hover:bg-gray-200 focus:right-4 focus:outline-none focus:ring-gray-100`}>

                </button>
              </div>
              <input
                type="text"
                {...loginRegister("email")}
                placeholder="Email"
                className={`w-2/3 px-4 py-2 border ${theme === 'dark' ? "bg-gray-700 border-gray-600 text-white" : "bg-white border-gray-300"} rounded-md focus:outline-none focus:right-2 focus:ring-green-500 ${loginErrors.email ? "border-red-500" : ""}`} />
            </div>
            {loginErrors.email && (
              <p className="text-red-500 text-sm">
                {loginErrors.email.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition">
            {loading ? <Spinner /> : "Send OTP"}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleOtpSubmit(onOtpSubmit)} className="space-y-4">
          <p className={`text-center ${theme === 'dark' ? "text-gray-300" : "text-gray-600"} mb-4`}>
            Please enter the 6 digit otp sent to {userEmailData?.email}
          </p>
          <div className='flex justify-between'>
            {otp.map((dig, idx) => (
              <input
                key={idx}
                id={`otp-${idx}`}
                type="text"
                inputMode='numeric'
                maxLength={1}
                value={dig}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                className={`w-12 h-12 text-center border ${theme === 'dark' ? "bg-gray-700 border-gray-600 text-white" : "bg-white border-gray-300"} rounded-md focus:outline-none focus:ring-green-500 ${otpErrors.otp ? "border-red-500" : ""}`}
              />
            ))}
          </div>
          {otpErrors.otp && (
            <p className="text-red-500 text-sm">
              {otpErrors.otp.message}
            </p>
          )}

          <button
            disabled={loading} 
            type="submit" 
            className="w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition">
            {loading ? <Spinner /> : "Verify OTP"}
          </button>

          <button 
            type="button" 
            disabled={loading}
            onClick={handleBack} 
            className={`w-full mt-2 ${theme === 'dark' ? "bg-gray-700 text-gray-300" : "bg-gray-200 text-gray-700"} py-2 rounded-md hover:bg-gray-300 transition flex items-center justify-center`}>
            <FaArrowLeft className="mr-2" />
            Wrong Email? Go Back
          </button>

        </form>
      )}


      {step === 3 && (
        <form onSubmit={handleProfileSubmit(onProfileSubmit)} className='space-y-4'>
          <div className='flex flex-col items-center mb-4'>
            <div className='relative w-24 h-24 mb-2'>
              <img src={profilePicture || selectedAvatar} alt="profile" className='w-full h-full rounded-full object-cover' />
              <label htmlFor='profile-picture' className='absolute bottom-0 right-0 bg-green-500 text-white p-2 rounded-full cursor-pointer hover:bg-green-600 transition duration-300'>
                <FaPlus className="w-4 h-4" />
              </label>
              <input type="file" id="profile-picture" accept='image/*' onChange={handleFileChange} className='hidden' />
            </div>

            <p className={`text-sm ${theme === 'dark' ? "text-gray-300" : "text-gray-500"} mb-2`}>
              Choose an avatar
            </p>

            <div className='flex flex-wrap justify-center gap-2'>
              {avatars.map((avatar, idx) => (
                <img 
                  key={idx} src={avatar} alt={`Avatar-${idx + 1}`} 
                  onClick={()=>{ 
                    setSelectedAvatar(avatar);
                    setProfilePicture(null);
                    setProfilePictureFile(null);
                    }
                  } 
                  className={`w-12 h-12 rounded-full cursor-pointer transition duration-300 ease-in-out transform hover:scale-110 ${!profilePicture && selectedAvatar === avatar ? "ring-2 ring-green-500" : ""}`} />
              ))}
            </div>
          </div>

          <div className='relative'>
            <FaUser className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === 'dark' ? "text-gray-400" : "text-gray-600"}`} />
            <input
              {...profileRegister("username")}
              type="text"
              placeholder="Username"
              className={`w-full pl-10 pr-3 py-2 border ${theme==='dark'? "bg-gray-700 border-gray-600 text-white":"bg-white border-gray-300"} rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-lg`}
            />

            {profileErrors.username && (
              <p className='text-red-500 text-sm mt-1'>
                {profileErrors.username.message}
              </p>
            )}
          </div>

          <div className='flex items-center space-x-2'>
            <input
              {...profileRegister('agreed')}
              id="terms"
              type="checkbox"
              className={`rounded ${theme === 'dark' ? "text-green-500 bg-gray-700" : "text-green-500"} focus:ring-green-500`}
            />
            <label htmlFor='terms' className={`text-sm ${theme === 'dark' ? "text-gray-300" : "text-gray-700"}`}>
              I agree to the {""}
              <a href="#" className='text-red-500 text-sm mt-1'>
                Terms and Conditions
              </a>
            </label>

          </div>
          
          {profileErrors.agreed && (
            <p className='text-red-500 hover:underline'>
              {profileErrors.agreed.message}
            </p>
          )}

          <button type="submit" disabled={!watch("agreed") || loading} className={`w-full bg-green-500 text-white font-bold py-3 px-4 rounded-md transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center text-lg ${loading ? "opacity-50 cursor-not-allowed" : ""}`}>
            {loading ? <Spinner /> : "Create Profile"}
          </button>

        </form>
      )}

    </motion.div> 
    </div >
  )
}

export default Login