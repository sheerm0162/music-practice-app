// App settings shared by many screens (no need to pass them down through every page).
import { createContext, useContext } from 'react'

// "I play with a capo" – OFF by default (decision #36). Saved in the account like the other data.
export const CapoContext = createContext({ useCapo: false, setUseCapo: () => {} })
export const useCapoSetting = () => useContext(CapoContext)

// "Easy chords" (#133) – OFF by default: hard chords are shown as their basic chord (E7/G# → E, Fm6 → Fm).
export const EasyContext = createContext({ easy: false, setEasy: () => {} })
export const useEasySetting = () => useContext(EasyContext)

// My guitar (from My Profile) + my own guitar marks per song (v0.5, decision #39).
export const GuitarContext = createContext({ guitar: null, overrides: {}, setOverrides: () => {} })
export const useGuitarSetting = () => useContext(GuitarContext)
