const PATHS = {
  play: 'M8 5v14l11-7z',
  trophy:
    'M7 3h10v4a5 5 0 0 1-10 0V3zM4 3h3v2a5 5 0 0 0 4 4.9V12a7 7 0 0 1-7-7V3zm13 0h3v2a7 7 0 0 1-7 7V9.9A5 5 0 0 0 17 5V3zM9 18h6l1 3H8l1-3z',
  book: 'M4 3h7v18H4V3zm9 0h7v18h-7V3z',
  target:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  ball:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3l3.2 2.3-1.2 3.8h-4L8.8 7.3 12 5zM6.2 10l2.9-1 2.4 2.9L10 16H6.6L5 11.6l1.2-1.6zm11.6 0L19 11.6 17.4 16H14l-1.5-4.1 2.4-2.9 2.9 1zM9 17h6l1 3.2a8 8 0 0 1-8 0L9 17z',
  lock: 'M7 10V8a5 5 0 0 1 10 0v2h1v10H6V10h1zm2 0h6V8a3 3 0 0 0-6 0v2z',
  star: 'M12 2l3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 17.6 5.9 20.8l1.2-6.8L2.2 9.2l6.8-1L12 2z',
  back: 'M15.5 4l-8 8 8 8z',
  sound: 'M4 9h4l5-4v14l-5-4H4V9z',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm7 8h-2a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z',
  restart: 'M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
  whistle: 'M3 9h8l6-3v10l-6-3H9a4 4 0 1 1-4-4z',
  chevron: 'M9 6l6 6-6 6z',
}

export default function Icon({ name, size = 22, className = '' }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={PATHS[name] || ''} />
    </svg>
  )
}

export function CloseIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function MuteIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4V9z" />
      <path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}
