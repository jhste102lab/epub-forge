import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LinkIcon } from '../ui/icons';

const TOAST_MS = 2400;

/**
 * "Copy settings link": copies the current URL — which carries the active
 * Reflow/Style/font in its hash — and confirms with a short toast.
 */
export function ShareSettings(): JSX.Element {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const share = (): void => {
    void copyToClipboard(window.location.href);
    setShown(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(false), TOAST_MS);
  };

  return (
    <>
      <button type="button" className="btn btn--ghost panel__share" onClick={share}>
        <LinkIcon />
        {t('share.save')}
      </button>
      {/* Portaled: the mobile settings sheet is transformed, which would re-anchor a fixed toast. */}
      {createPortal(
        <div className={`toast${shown ? ' is-on' : ''}`} role="status" aria-live="polite">
          <span className="toast__msg">{shown ? t('share.copied') : ''}</span>
        </div>,
        document.body,
      )}
    </>
  );
}

/** Copy text, falling back to a textarea for insecure origins (e.g. a LAN IP). */
async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to the legacy path
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } finally {
    textarea.remove();
  }
}
