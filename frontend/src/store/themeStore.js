import { create } from 'zustand'

const getInitialTheme = () => {
  const stored = localStorage.getItem('theme')
  if (stored) return stored === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const useThemeStore = create((set) => ({
  dark: getInitialTheme(),
  toggle: () =>
    set((state) => {
      const dark = !state.dark
      localStorage.setItem('theme', dark ? 'dark' : 'light')
      if (dark) document.documentElement.classList.add('dark')
      else document.documentElement.classList.remove('dark')
      return { dark }
    }),
  init: () => {
    const dark = getInitialTheme()
    if (dark) document.documentElement.classList.add('dark')
    return { dark }
  },
}))

export default useThemeStore
