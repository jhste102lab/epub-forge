import type { ReactNode } from 'react';

// Stroke icons shared by the app shell, book rows and settings (24px grid).
type IconProps = { readonly size?: number; readonly className?: string | undefined };

function Stroke({
  size = 18,
  width = 2,
  className,
  children,
}: IconProps & { readonly width?: number; readonly children: ReactNode }): JSX.Element {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const CheckIcon = ({
  size = 16,
  width = 2.6,
  className,
}: IconProps & { width?: number }) => (
  <Stroke size={size} width={width} className={className}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Stroke>
);

export const ChevronIcon = () => (
  <Stroke size={20} className="card__chev">
    <path d="M6 9l6 6 6-6" />
  </Stroke>
);

export const DownloadIcon = () => (
  <Stroke size={16} width={2.2}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </Stroke>
);

export const TrashIcon = () => (
  <Stroke>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Stroke>
);

export const CameraIcon = () => (
  <Stroke size={15}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Stroke>
);

export const ImageIcon = () => (
  <Stroke>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="m21 16-5-5-9 9" />
  </Stroke>
);

export const PasteIcon = () => (
  <Stroke>
    <rect x="6" y="4" width="12" height="17" rx="2" />
    <path d="M9 4V3h6v1M9 10h6M9 14h4" />
  </Stroke>
);

export const UndoIcon = () => (
  <Stroke size={16}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Stroke>
);

export const CloseIcon = () => (
  <Stroke size={20}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Stroke>
);

export const PlusIcon = () => (
  <Stroke>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
);

export const SlidersIcon = () => (
  <Stroke>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Stroke>
);

export const LinkIcon = () => (
  <Stroke>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Stroke>
);

export const LockIcon = () => (
  <Stroke size={14}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Stroke>
);

export const FileUpIcon = () => (
  <Stroke size={48} width={1.6} className="drop__icon">
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M12 18v-6M9 14.5l3-3 3 3" />
  </Stroke>
);

export const MoonIcon = () => (
  <Stroke size={20}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </Stroke>
);

export const SunIcon = () => (
  <Stroke size={20}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Stroke>
);

export function BrandIcon(): JSX.Element {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#146bff" />
      <path d="M9 8h9l5 5v11H9z" fill="#fff" />
      <path d="M18 8v5h5" fill="#cfe0ff" />
      <path d="M12 17h8M12 20.5h6" stroke="#11b9a6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function GitHubIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.9c-2.9.6-3.5-1.2-3.5-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.7-1.4-2.3-.3-4.7-1.2-4.7-5A3.9 3.9 0 0 1 6.6 7.5c-.1-.3-.4-1.3.1-2.6 0 0 .9-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.3.2 2.3.1 2.6a3.9 3.9 0 0 1 1.1 2.8c0 3.8-2.4 4.7-4.7 5 .4.3.8 1 .8 2V21c0 .3.2.6.8.5A10 10 0 0 0 12 2Z" />
    </svg>
  );
}
