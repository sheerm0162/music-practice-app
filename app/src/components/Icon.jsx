// Our own line icons – no emojis, so the app looks the same on every device (#75).
const P = {
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" strokeLinejoin="round" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  star: <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  lock: <><rect x="5.5" y="11" width="13" height="9" rx="2.5" /><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></>,
  book: <path d="M12 6.5C10 5 7.5 4.5 4 4.5v13.500c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V4.500c-3.500 0-6 .5-8 2zM12 6.500V20" />,
  mic: <><rect x="9" y="3.500" width="6" height="11" rx="3" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></>,
  bolt: <path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z" />,
  guitar: <><path d="M14.500 9.500c1.500 1.500 1.200 3 0 4-1 .9-.6 2-1.300 3.400-1.400 2.700-5.400 3.700-7.700 1.400s-1.300-6.300 1.400-7.700c1.400-.7 2.500-.3 3.400-1.300 1-1.200 2.500-1.500 4.200.2z" /><circle cx="10" cy="14" r="1.500" /><path d="m14 10 6-6M18.500 3.500l2 2" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  refresh: <path d="M19.500 9A8 8 0 0 0 5 8M4.500 15A8 8 0 0 0 19 16M5 3.500V8h4.500M19 20.500V16h-4.500" />,
  plus: <path d="M12 5v14M5 12h14" />,
  // (#205) profile settings rows
  capo: <path d="M4 9h16M7 9v6a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9" />,
  bars: <path d="M5 19v-6M12 19V8M19 19V4" />,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  steps: <path d="m4 12 3 3 5-6M14 9h6M14 15h6M4 20h16" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
  bug: <><circle cx="12" cy="13" r="6" /><path d="M12 7V4M8 9 6 7M16 9l2-2M12 13v3" /></>,
  logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8v.1" /></>,
  down: <path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14" />,
  up: <path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19.500h14" />,
  wrench: <path d="M14.500 6.500a4 4 0 0 1 5-1l-2.700 2.700 1 2 2 1 .700-.700a4 4 0 0 1-5.500 3L8 20.500 3.500 16l7-7a4 4 0 0 1 4-2.500z" />,
  alert: <><path d="M12 4 2.500 20h19z" strokeLinejoin="round" /><path d="M12 10v4.500M12 17.200v.1" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  left: <path d="m14.500 5.500-6.500 6.500 6.500 6.500" />,
  right: <path d="m9.500 5.500 6.500 6.500-6.500 6.500" />,
  out: <path d="M9 5H5v14h14v-4M13 4h7v7M20 4l-9.500 9.500" />,
  unlock: <><rect x="5.500" y="11" width="13" height="9" rx="2.500" /><path d="M8.500 11V8a3.500 3.500 0 0 1 6.500-1.800" /></>,
  note: <><path d="M9 18V6l10-2v12" /><circle cx="6.500" cy="18" r="2.500" /><circle cx="16.500" cy="16" r="2.500" /></>,
  flame: <path d="M12 2.500c.5 4 5.500 6 5.500 11.500a5.500 5.500 0 0 1-11 0c0-2.500 1.300-4 2.300-5.200.3 1.500 1 2.200 1.700 2.500C10.200 8 10.500 5 12 2.500z" />,
  sound: <><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" strokeLinejoin="round" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></>,
  user: <><circle cx="12" cy="8.500" r="4" /><path d="M4.500 20.500c1.500-4 4.300-5.500 7.500-5.500s6 1.500 7.500 5.500" /></>,
}

export default function Icon({ name, size = 18, fill = false, className = '' }) {
  return (
    <svg className={'icon ' + className} width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  )
}
