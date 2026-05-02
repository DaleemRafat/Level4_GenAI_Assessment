import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, LearningStyle } from '@/types'

interface UserState {
  activeUser: User | null
  theme: 'dark' | 'light'
  setActiveUser: (user: User) => void
  clearUser: () => void
  toggleTheme: () => void
  updateLearningStyle: (style: LearningStyle) => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      activeUser: null,
      theme: 'light',

      setActiveUser: (user) => set({ activeUser: user }),

      clearUser: () => set({ activeUser: null }),

      toggleTheme: () =>
        set((state) => {
          const next = state.theme === 'dark' ? 'light' : 'dark'
          document.documentElement.className = next
          return { theme: next }
        }),

      updateLearningStyle: (style) =>
        set((state) => ({
          activeUser: state.activeUser
            ? { ...state.activeUser, learning_style: style }
            : null,
        })),
    }),
    {
      name: 'study-buddy-user',
      onRehydrateStorage: () => (state) => {
        // Re-apply theme class on page load; default to light
        const theme = state?.theme ?? 'light'
        document.documentElement.className = theme
      },
    }
  )
)
