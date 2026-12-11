//io is a function provided by socket.io and we use it to create a connection
import {io} from 'socket.io-client';
import type { Socket } from 'socket.io-client';

import useUserStore from '../store/useUserStore';




//We declare socket outside the initialize socket, therefore it persists for the lifetime of this javascript
let socket:Socket | null=null;

//Since we have initialised socket outside, therefore even when initialize socket is called multiple times, it won't create a new socket each time
const initializeSocket=():Socket=>{

    //If the connection is lost and then restored again, we need to connect the socket again
    if(socket){

        //If the socket is not connected to the user and not active
        //Checking both prevents us from unnecessarily interfering with an ongoing automatic reconnection attempt
        if(!socket.connected && !socket.active) socket.connect();
        return socket;
    }



    const BACKEND_URL=import.meta.env.VITE_BACKEND_URL;

    if(!BACKEND_URL) throw new Error("Backend URL is missing");

    //Giving the backend url to connect this socket to the one running at backend
    socket=io(BACKEND_URL,{
        withCredentials:true, //Allow credentials such as cookies to be included in cross origin communication
        transports:["websocket","polling"], //How communication is transported
        reconnectionAttempts:5,
        reconnectionDelay:1000
    })

    //Connection Events
    socket.on("connect",()=>{

        //Get the user and don't sync with changes 
        const user=useUserStore.getState().user;
        if(user?._id) socket?.emit("user_connected",user._id);
    })

    socket.on("connect_error",(error)=>{
        console.error("socket connection error",error)
    })

    //Disconnected Events
    socket.on("disconnect",(reason)=>{
        console.log("socket disconnected",reason);
    })

    return socket;
}

const getSocket=():Socket=>{
    return initializeSocket();
}

const disconnectSocket=():void=>{
    if(socket){
        socket.disconnect();
        socket=null;
    }
}

export {
    initializeSocket,
    getSocket,
    disconnectSocket
}