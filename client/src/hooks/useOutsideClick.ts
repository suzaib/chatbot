import { useEffect, type RefObject } from "react";


const useOutsideClick=(ref:RefObject<HTMLElement | null>,callback:()=>void)=>{
    useEffect(()=>{
        const handleOutsideClick=(event:PointerEvent)=>{
            if(ref.current && event.target instanceof Node &&  !ref.current.contains(event.target)) callback();
        }

        //Whenver the user presses mouse down button anywhere, call the handleOutsideClick function
        document.addEventListener("pointerdown",handleOutsideClick);

        //When the component disappears, remove the attached event listener
        return ()=>{
            document.removeEventListener("pointerdown",handleOutsideClick);
        }
    },[ref,callback])
}

export default useOutsideClick;