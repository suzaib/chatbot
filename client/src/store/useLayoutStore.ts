import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types/user';


interface LayoutState {
    selectedContact: User | null;
    setSelectedContact: (contact: User | null) => void; //void here means the function doesn't return a value
}

const useLayoutStore = create<LayoutState>()(
    persist(
        (set) => ({
            selectedContact: null,
            setSelectedContact: (contact) => set({ selectedContact: contact }),
        }),
        {
            name: "layout-storage"
        }
    )
)

export default useLayoutStore;