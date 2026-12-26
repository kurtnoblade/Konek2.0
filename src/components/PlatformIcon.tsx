import { Globe, Mail } from 'lucide-react';
import type { SocialPlatform } from '../types/social';

interface PlatformIconProps {
  platform: SocialPlatform;
  className?: string;
}

export function KonekMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="7" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="17" cy="6.5" r="2.75" stroke="currentColor" strokeWidth="2" />
      <circle cx="17" cy="17.5" r="2.75" stroke="currentColor" strokeWidth="2" />
      <path
        d="M9.6 10.6L14.5 7.9M9.6 13.4L14.5 16.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PlatformIcon({ platform, className = 'w-4 h-4' }: PlatformIconProps) {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.2" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M13.8 21v-8.1h2.7l.4-3.1h-3.1V7.8c0-.9.3-1.5 1.6-1.5H17V3.5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.2H7.6v3.1h2.8V21h3.4z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M19.6 7.4a5.2 5.2 0 0 1-3.3-1.2 5.2 5.2 0 0 1-1.9-3.1h-3.1v12.2a2.8 2.8 0 1 1-2-2.7V9.4a6 6 0 1 0 5.1 5.9V9.1a8.2 8.2 0 0 0 5.2 1.8V7.4z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M18.2 3h2.9l-6.4 7.3L22.2 21h-5.9l-4.6-6-5.3 6H3.5l6.8-7.8L2.8 3h6l4.2 5.5L18.2 3zm-1 16.2h1.6L7.9 4.7H6.2l11 14.5z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M6.9 8.9V20H3.3V8.9h3.6zM5.1 3.7a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2zM20.7 20h-3.6v-5.7c0-1.4-.5-2.3-1.7-2.3-1 0-1.5.6-1.8 1.3-.1.2-.1.6-.1.9V20H9.9V8.9h3.4v1.6h.1c.5-.8 1.4-1.9 3.3-1.9 2.4 0 4 1.6 4 4.9V20z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
          <path d="M21 11.5a8.4 8.4 0 0 1-12.5 7.3L3 20l1.3-5.2A8.5 8.5 0 1 1 21 11.5z" />
          <path d="M9.4 9.1c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6a5.4 5.4 0 0 0 2.3 2.3l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.6.3-1.7.4-3.3-.4a10.2 10.2 0 0 1-4.1-4.1c-.8-1.6-.7-2.7-.4-3.3z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M21.4 4.5a1 1 0 0 0-1.1-.1L3.1 11.3a.9.9 0 0 0 .1 1.7l4.4 1.4 1.6 5.1c.1.4.6.5.9.2l2.4-2.3 4.6 3.4c.4.3 1 .1 1.1-.4l3.5-15a1 1 0 0 0-.3-.9zm-4.1 3.7l-7.2 6.5-.3 3.1-1.1-3.6 8.6-6z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
          <path d="M19 12a7 7 0 1 1-2.5-5.4" />
          <path d="M15.4 10.6c-.4-1.8-1.7-2.8-3.5-2.8-2.2 0-3.6 1.7-3.6 4.2s1.4 4.2 3.7 4.2c1.8 0 3.3-.9 3.6-2.4.2-1.3-.4-2.4-1.8-2.8-.9-.2-2-.1-2.5.5-.4.5-.3 1.3.3 1.6.7.4 1.8.2 2.4-.6" />
          <path d="M15.4 10.6c.2 1.2 1.1 2.2 2.4 2.2.8 0 1.2-.5 1.2-1.4" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.7c-2.6.6-3.2-1.3-3.2-1.3-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.5 2.2 1.1 2.8.8.1-.6.3-1.1.6-1.3-2.1-.2-4.3-1.1-4.3-4.8 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.2 9.2 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.6 0 3.7-2.2 4.5-4.4 4.8.3.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M19.5 6.3a15 15 0 0 0-3.7-1.2l-.2.4a12 12 0 0 0-7.2 0l-.2-.4a15 15 0 0 0-3.7 1.2C2.4 9.7 1.8 13 2.1 16.3a15.3 15.3 0 0 0 4.6 2.3l1-1.4c-.6-.2-1.1-.5-1.6-.8l.4-.3a11 11 0 0 0 11 0l.4.3c-.5.3-1 .6-1.6.8l1 1.4a15.3 15.3 0 0 0 4.6-2.3c.3-3.8-.6-7.1-2.4-10zM9.2 14.3c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8zm5.6 0c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" className={className}>
          <circle cx="12" cy="12" r="9.2" />
          <path d="M7.5 9.8c3-.9 6.6-.7 9.4.8" />
          <path d="M8.3 12.7c2.4-.7 5.2-.5 7.4.7" />
          <path d="M9.1 15.4c1.8-.5 3.9-.3 5.5.6" />
        </svg>
      );
    case 'email':
      return <Mail className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'website':
    default:
      return <Globe className={className} strokeWidth={1.9} aria-hidden="true" />;
  }
}
