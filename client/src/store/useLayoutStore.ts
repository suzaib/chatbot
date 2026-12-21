import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Contact } from '../types/contact';

interface LayoutState {
    selectedContact: Contact | null;
    setSelectedContact: (contact: Contact | null) => void; //void here means the function doesn't return a value
}

const useLayoutStore = create<LayoutState>()(
    persist(
        (set) => ({
            selectedContact: null,
            setSelectedContact: (contact) => 
                set({ selectedContact: contact }),
        }),
        {
            name: "layout-storage",
            partialize:(state)=>({
                selectedContact:state.selectedContact
            })
        }
    )
)

export default useLayoutStore;