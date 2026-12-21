//Create is the function that creates the zustand store
import {create} from 'zustand';

//Persist saves the zustand store with a storage backend
//It synchronizes both therefore each time you change the state using set, persist automatically writes the updated state to storage
import {persist} from 'zustand/middleware';

//Persist signature is roughly : persist(stateCreator,options)  

//This will create an instance for zustand store which can be accessed by all components importing this store

interface UserEmailData{
    email:string;
}

//Declaring the login step
type LoginStep=1|2|3;
//1 to enter email
//2 to verify otp
//3 to create profile


//Creating a interface for LoginStore
interface LoginState{
    step:LoginStep;
    userEmailData:UserEmailData | null;
    
    setStep:(step:LoginStep)=>void;
    setUserEmailData:(data:UserEmailData|null)=>void;
    resetLoginState:()=>void;
}

//We create the login store using create function
const useLoginStore=create<LoginState>()(

    //We wrap everything inside persist, so that each time any state is created or modified, persists immediately updates the storage
    //Otherwise the changes made would have been lost
    //In other words whenever state changes through set(), persist automatically saves the selected state to browser storage
    //When the store is initialised, persist retrieves the previously saved state and restores it, which is called rehydration
    persist(

        //StateCreator (What our store looks like)
        (set)=>({

            //These are the intial state
            step:1,
            userEmailData:null,

            //These are the functions that will be used to modify the state
            setStep:(step)=>set({step}),
            setUserEmailData:(data)=>set({userEmailData:data}),
            resetLoginState:()=>set({step:1,userEmailData:null})
        }),

        //Options (How persist should behave)
        {

            //Save my persisted state under name login-storage
            name:"login-storage",

            //At the top we wrote some states and some functios. But functions don't change and therefore there is no point in modifying them
            //Therefore partialize is used to tell persist which states to store
            //Also functions can't be stored in JSON
            partialize:(state)=>({
                step:state.step,
                userEmailData:state.userEmailData,
            })
        }
    )
)

export default useLoginStore;