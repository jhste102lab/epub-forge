import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReflowOptions } from '../../core/reflow/reflow';
import { StylePreview } from '../style/StylePreview';
import { StyleSettings } from '../style/StyleSettings';
import type { Typography } from '../style/useTypography';
import { CloseIcon } from '../ui/icons';
import { ReflowSettings } from './ReflowSettings';
import { ShareSettings } from './ShareSettings';

export const PANEL_ID = 'panel';
const TABS = ['settings.tabType', 'settings.tabSpacing', 'settings.tabReflow'] as const;
const DISMISS_DRAG_PX = 100;

interface SettingsPanelProps {
  /** Open as the mobile bottom sheet (ignored by the desktop layout, where it is always shown). */
  readonly open: boolean;
  /** The mobile layout is active, so an open panel is a modal sheet. */
  readonly sheet: boolean;
  readonly onClose: () => void;
  readonly disabled: boolean;
  readonly reflow: ReflowOptions;
  readonly onReflowChange: (next: ReflowOptions) => void;
  readonly typography: Typography;
  readonly bookTitle: string;
}

/**
 * Batch-wide settings: live preview on top, then the three setting groups as
 * tabs. A sticky side panel on desktop; a draggable bottom sheet on mobile.
 */
export function SettingsPanel({
  open,
  sheet,
  onClose,
  disabled,
  reflow,
  onReflowChange,
  typography,
  bookTitle,
}: SettingsPanelProps): JSX.Element {
  const { t } = useTranslation();
  const [tab, setTab] = useState(0);
  const [dragY, setDragY] = useState<number | null>(null);
  const dragStart = useRef(0);
  const panelRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const modal = sheet && open;

  useEffect(() => {
    if (!modal) return;
    const timer = window.setTimeout(() => panelRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [modal]);

  const selectTab = (index: number, focus: boolean): void => {
    setTab(index);
    if (focus) tabRefs.current[index]?.focus();
  };

  return (
    <aside
      ref={panelRef}
      id={PANEL_ID}
      className={`panel${open ? ' is-open' : ''}${dragY !== null ? ' is-drag' : ''}`}
      style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      aria-labelledby="panelTitle"
      tabIndex={-1}
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
    >
      <div
        className="panel__head"
        onPointerDown={(e) => {
          if ((e.target as Element).closest('button')) return;
          dragStart.current = e.clientY;
          setDragY(0);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragY !== null) setDragY(Math.max(0, e.clientY - dragStart.current));
        }}
        onPointerUp={() => {
          if (dragY !== null && dragY > DISMISS_DRAG_PX) onClose();
          setDragY(null);
        }}
        onPointerCancel={() => setDragY(null)}
      >
        <h2 id="panelTitle">
          {t('settings.title')} <span className="sr">· {t('settings.appliesToAll')}</span>
        </h2>
        <button
          type="button"
          className="icon-btn js-close"
          aria-label={t('settings.close')}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </div>

      <StylePreview
        style={typography.style}
        fontId={typography.fontId}
        reflow={reflow}
        bookTitle={bookTitle}
      />

      <div className="seg" role="tablist" aria-label={t('settings.groups')}>
        <span className="seg__ind" aria-hidden="true" style={{ '--i': tab } as CSSProperties} />
        {TABS.map((label, index) => (
          <button
            key={label}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${index}`}
            aria-controls={`tp-${index}`}
            aria-selected={tab === index}
            tabIndex={tab === index ? 0 : -1}
            onClick={() => selectTab(index, false)}
            onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (step === undefined) return;
              e.preventDefault();
              selectTab((index + step + TABS.length) % TABS.length, true);
            }}
          >
            {t(label)}
          </button>
        ))}
      </div>

      <div className="tabp" role="tabpanel" id="tp-0" aria-labelledby="tab-0" hidden={tab !== 0}>
        <StyleSettings
          group="type"
          style={typography.style}
          fontId={typography.fontId}
          disabled={disabled}
          onFontChange={typography.setFont}
          onStyleChange={typography.patchStyle}
        />
      </div>
      <div className="tabp" role="tabpanel" id="tp-1" aria-labelledby="tab-1" hidden={tab !== 1}>
        <StyleSettings
          group="spacing"
          style={typography.style}
          fontId={typography.fontId}
          disabled={disabled}
          onFontChange={typography.setFont}
          onStyleChange={typography.patchStyle}
        />
      </div>
      <div className="tabp" role="tabpanel" id="tp-2" aria-labelledby="tab-2" hidden={tab !== 2}>
        <ReflowSettings value={reflow} disabled={disabled} onChange={onReflowChange} />
      </div>

      <ShareSettings />
    </aside>
  );
}
