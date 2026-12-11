import {
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { extensionOf } from '../../core/parse/types';
import type { BookStatus } from '../convert/useBookConversion';
import {
  CameraIcon,
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  DownloadIcon,
  ImageIcon,
  PasteIcon,
  TrashIcon,
  UndoIcon,
} from '../ui/icons';
import type { BookDraft, BookDraftPatch } from './types';

/** A viewport point new rows fly in from (the drop point), or null to just settle in place. */
export type FlyFrom = MutableRefObject<{ x: number; y: number } | null>;

interface BookListProps {
  readonly drafts: readonly BookDraft[];
  readonly statuses: ReadonlyMap<string, BookStatus>;
  readonly disabled: boolean;
  readonly flyFrom: FlyFrom;
  readonly onPatch: (id: string, patch: BookDraftPatch) => void;
  readonly onRemove: (id: string) => void;
  readonly onRestore: (id: string) => void;
  readonly onSetCover: (id: string, file: File) => void;
  readonly onResetCover: (id: string) => void;
  readonly onDownloadOne: (id: string) => void;
}

const MOBILE = '(max-width: 1023px)';
const DESKTOP = '(min-width: 1024px)';
const COVER_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif';
const SWIPE_REMOVE_RATIO = 0.35;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The Book list: one collapsible row per Book with its Cover, Title, TOC title
 * and author. Editing here is what removes the need to fix titles and covers in
 * Sigil after conversion.
 */
export function BookList({ drafts, flyFrom, ...rowProps }: BookListProps): JSX.Element {
  const listRef = useRef<HTMLUListElement>(null);
  const seen = useRef(new Set<string>());

  // New rows fly in from the drop point (or settle in place) once, right after they mount.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const added = drafts.filter((d) => !seen.current.has(d.id));
    for (const d of drafts) seen.current.add(d.id);
    const from = flyFrom.current;
    flyFrom.current = null;
    if (added.length === 0 || reducedMotion()) return;
    added.forEach((draft, index) => {
      const li = list.querySelector<HTMLElement>(`[data-id="${draft.id}"]`);
      if (!li) return;
      const r = li.getBoundingClientRect();
      const start = from
        ? `translate(${from.x - (r.left + r.width / 2)}px, ${from.y - (r.top + r.height / 2)}px) scale(.5)`
        : 'translateY(8px)';
      li.animate(
        [
          { transform: start, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 240,
          delay: index * 50,
          easing: 'cubic-bezier(.2,.7,.2,1)',
          fill: 'backwards',
        },
      );
    });
  }, [drafts, flyFrom]);

  return (
    <ul className="books" ref={listRef}>
      {drafts.map((draft) => (
        <BookRow key={draft.id} draft={draft} {...rowProps} />
      ))}
    </ul>
  );
}

type RowProps = Omit<BookListProps, 'drafts' | 'flyFrom'> & { readonly draft: BookDraft };

function BookRow({
  draft,
  statuses,
  disabled,
  onPatch,
  onRemove,
  onRestore,
  onSetCover,
  onResetCover,
  onDownloadOne,
}: RowProps): JSX.Element {
  const { t } = useTranslation();
  const id = draft.id;
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [coverOver, setCoverOver] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const coverBtnRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const removedBefore = useRef(draft.removed);

  const status = statuses.get(id) ?? 'idle';
  const title = draft.title.trim() || draft.sourceName.replace(/\.[^.]+$/, '');
  const error = coverError ?? draft.coverError;
  const expanded = open && !draft.removed;

  // Removing collapses the row; focus follows to the control that replaces the one pressed.
  useEffect(() => {
    if (removedBefore.current === draft.removed) return;
    removedBefore.current = draft.removed;
    if (draft.removed) setOpen(false);
    (draft.removed ? undoRef : toggleRef).current?.focus({ preventScroll: true });
  }, [draft.removed]);

  const setCover = (files: readonly File[]): void => {
    if (disabled) return;
    if (files.length !== 1) {
      setCoverError(files.length > 1 ? 'book.coverMultiple' : 'book.coverInvalid');
      return;
    }
    const file = files[0];
    if (!file || !/^image\/(?:png|jpeg|webp|gif|bmp|avif)$/i.test(file.type)) {
      setCoverError('book.coverInvalid');
      return;
    }
    setCoverError(null);
    onSetCover(id, file);
  };

  const pasteCover = async (): Promise<void> => {
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((candidate) => candidate.startsWith('image/'));
        if (type) {
          setCover([new File([await item.getType(type)], 'clipboard', { type })]);
          return;
        }
      }
    } catch {
      // Denied permission, an insecure origin, or no Async Clipboard API all land here.
    }
    setCoverError('book.coverClipboardError');
  };

  // Swipe left removes (mobile layout only); the red layer underneath fades in with the drag.
  const swipe = useRef<{ x: number; y: number; dx: number; axis: 'x' | 'y' | null } | null>(null);
  const onPointerDown = (e: ReactPointerEvent): void => {
    if (!window.matchMedia(MOBILE).matches || disabled || draft.removed || e.button !== 0) return;
    if ((e.target as Element).closest('input, .get, .card__more')) return;
    swipe.current = { x: e.clientX, y: e.clientY, dx: 0, axis: null };
  };
  const onPointerMove = (e: ReactPointerEvent): void => {
    const s = swipe.current;
    const body = bodyRef.current;
    if (!s || !body) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!s.axis && Math.hypot(mx, my) > 8) {
      s.axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (s.axis === 'x') body.setPointerCapture(e.pointerId);
    }
    if (s.axis !== 'x') return;
    s.dx = Math.min(0, mx);
    body.style.transition = 'none';
    body.style.transform = `translateX(${s.dx}px)`;
    if (bgRef.current) bgRef.current.style.opacity = String(Math.min(1, -s.dx / 80));
  };
  const onPointerEnd = (): void => {
    const s = swipe.current;
    swipe.current = null;
    const body = bodyRef.current;
    if (!s || s.axis !== 'x' || !body) return;
    swiped.current = true;
    window.setTimeout(() => (swiped.current = false), 50);
    body.style.transition = 'transform 200ms cubic-bezier(.2,.7,.2,1)';
    body.style.transform = '';
    if (bgRef.current) {
      bgRef.current.style.transition = 'opacity 200ms';
      bgRef.current.style.opacity = '0';
    }
    if (-s.dx > body.offsetWidth * SWIPE_REMOVE_RATIO) onRemove(id);
  };

  const getLabel = {
    idle: 'book.getIdle',
    wait: 'book.getWait',
    busy: 'book.getBusy',
    done: 'book.getDone',
  }[status];

  return (
    <li
      className={`card${expanded ? ' is-open' : ''}${draft.removed ? ' is-removed' : ''}`}
      data-id={id}
    >
      <div className="card__bg" aria-hidden="true" ref={bgRef}>
        <TrashIcon />
        {t('book.remove')}
      </div>
      <div
        className="card__body"
        ref={bodyRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="card__row">
          <span className="js-cover">
            <Cover draft={draft} title={title} />
          </span>
          <span className="card__txt">
            <span className="card__title" id={`t-${id}`}>
              {title}
            </span>
            <span className="card__gone">{t('book.removed')}</span>
            <span className="card__meta">
              <span>
                {draft.file.kind === 'image-zip'
                  ? 'ZIP'
                  : extensionOf(draft.sourceName).toUpperCase()}{' '}
                · {formatSize(draft.file.bytes.byteLength)}
              </span>
            </span>
          </span>
          <button
            ref={toggleRef}
            type="button"
            className="card__toggle"
            aria-expanded={expanded}
            aria-controls={`d-${id}`}
            aria-labelledby={`t-${id} e-${id}`}
            tabIndex={draft.removed ? -1 : 0}
            onClick={() => {
              if (!swiped.current && !draft.removed) setOpen((v) => !v);
            }}
          >
            <span className="sr" id={`e-${id}`}>
              {t('book.edit')}
            </span>
            <ChevronIcon />
          </button>
          <button
            type="button"
            className="get"
            data-s={status}
            disabled={disabled || status === 'wait'}
            aria-label={t(getLabel, { title })}
            onClick={() => onDownloadOne(id)}
          >
            <span className="get__fill" />
            <span className="get__l get__idle">
              <DownloadIcon />
              {t('book.download')}
            </span>
            <span className="get__l get__wait">{t('book.wait')}</span>
            <span className="get__l get__busy">
              <span className="spin" />
            </span>
            <span className="get__l get__done">
              <CheckIcon />
              {t('book.done')}
            </span>
          </button>
          <button
            ref={undoRef}
            type="button"
            className="btn card__undo js-lock"
            disabled={disabled}
            aria-label={t('book.undoLabel', { title })}
            onClick={() => onRestore(id)}
          >
            <UndoIcon />
            {t('book.undo')}
          </button>
        </div>
        <div
          className="card__more"
          id={`d-${id}`}
          ref={(el) => {
            if (el) el.inert = !expanded;
          }}
        >
          <div className="card__more-in">
            <div className="card__edit">
              <div
                className={`cover-ed${coverOver ? ' is-over' : ''}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
                  setCoverOver(!disabled);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setCoverOver(false);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setCoverOver(false);
                  setCover(Array.from(event.dataTransfer.files));
                }}
              >
                <button
                  ref={coverBtnRef}
                  type="button"
                  className="cover-btn js-lock"
                  disabled={disabled}
                  aria-haspopup="dialog"
                  aria-expanded={menuOpen}
                  aria-label={t('book.cover')}
                  onClick={() => setMenuOpen(true)}
                  onPaste={(event) => {
                    // Text and URLs remain ordinary paste; only clipboard files target this cover.
                    if (event.clipboardData.files.length === 0) return;
                    event.preventDefault();
                    event.stopPropagation();
                    setCover(Array.from(event.clipboardData.files));
                  }}
                >
                  <span className="js-cover-lg">
                    <Cover draft={draft} title={title} large />
                  </span>
                  <span className="cover-btn__badge">
                    <CameraIcon />
                  </span>
                </button>
                <span className="cover-ed__hint">{t('book.coverHint')}</span>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept={COVER_TYPES}
                  disabled={disabled}
                  hidden
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) setCover(files);
                    e.target.value = '';
                  }}
                />
              </div>
              <div className="fields">
                {error && (
                  <p className="notice cover-error" role="alert">
                    {t(error)}
                  </p>
                )}
                <label className="field">
                  {t('book.title')}
                  <input
                    className="js-lock"
                    value={draft.title}
                    disabled={disabled}
                    onChange={(e) => onPatch(id, { title: e.target.value })}
                  />
                </label>
                <label className="field">
                  {t('book.tocTitle')}
                  <input
                    className="js-lock"
                    value={draft.tocTitle}
                    disabled={disabled}
                    placeholder={t('book.tocTitlePlaceholder')}
                    onChange={(e) => onPatch(id, { tocTitle: e.target.value })}
                  />
                </label>
                <label className="field">
                  {`${t('book.author')} ${t('book.authorPlaceholder')}`}
                  <input
                    className="js-lock"
                    value={draft.author}
                    disabled={disabled}
                    onChange={(e) => onPatch(id, { author: e.target.value })}
                  />
                </label>
              </div>
            </div>
            <div className="card__foot">
              <span className="card__file">{draft.sourceName}</span>
              <button
                type="button"
                className="btn btn--danger js-lock js-remove"
                disabled={disabled}
                onClick={() => onRemove(id)}
              >
                <TrashIcon />
                {t('book.remove')}
              </button>
            </div>
          </div>
        </div>
      </div>
      <CoverMenu
        open={menuOpen}
        opener={coverBtnRef}
        canReset={draft.cover.kind === 'image'}
        onClose={() => setMenuOpen(false)}
        onFile={() => coverInputRef.current?.click()}
        onPaste={() => void pasteCover()}
        onReset={() => {
          setCoverError(null);
          onResetCover(id);
        }}
      />
    </li>
  );
}

function Cover({
  draft,
  title,
  large = false,
}: {
  readonly draft: BookDraft;
  readonly title: string;
  readonly large?: boolean;
}): JSX.Element {
  const cls = `cover${large ? ' cover--lg' : ''}`;
  if (draft.cover.kind === 'image') {
    return (
      <span className={`${cls} cover--img`} aria-hidden="true">
        <img src={draft.cover.previewUrl} alt="" />
      </span>
    );
  }
  return (
    <span className={cls} aria-hidden="true">
      {[...title][0] ?? ''}
    </span>
  );
}

interface CoverMenuProps {
  readonly open: boolean;
  readonly opener: RefObject<HTMLButtonElement>;
  readonly canReset: boolean;
  readonly onClose: () => void;
  readonly onFile: () => void;
  readonly onPaste: () => void;
  readonly onReset: () => void;
}

/**
 * Cover actions: a popover anchored to the cover on desktop, a modal action
 * sheet on mobile. Esc, outside press, and Cancel close it and return focus.
 */
function CoverMenu({
  open,
  opener,
  canReset,
  onClose,
  onFile,
  onPaste,
  onReset,
}: CoverMenuProps): JSX.Element {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [sheet, setSheet] = useState(false);

  const close = (): void => {
    onClose();
    opener.current?.focus({ preventScroll: true });
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useLayoutEffect(() => {
    const el = ref.current;
    const anchor = opener.current;
    if (!open || !el || !anchor) return;
    const desktop = window.matchMedia(DESKTOP).matches;
    setSheet(!desktop);
    if (desktop) {
      const r = anchor.getBoundingClientRect();
      setPos({
        left: Math.min(r.left, window.innerWidth - el.offsetWidth - 8),
        top: Math.min(r.bottom + 8, window.innerHeight - el.offsetHeight - 8),
      });
    } else setPos(null);
    el.querySelector<HTMLElement>('.as__act')?.focus({ preventScroll: true });
  }, [open, opener]);

  useEffect(() => {
    if (!open) return;
    const root = document.getElementById('root');
    // The mobile sheet is modal: everything behind it leaves the tab order and the a11y tree.
    if (root && sheet) root.inert = true;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') closeRef.current();
    };
    const onDown = (e: PointerEvent): void => {
      const target = e.target as Node;
      if (ref.current?.contains(target) || opener.current?.contains(target)) return;
      if (sheet) closeRef.current();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      if (root) root.inert = false;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, sheet, opener, onClose]);

  const act = (run: () => void) => (): void => {
    close();
    run();
  };

  return createPortal(
    <>
      <div className={`backdrop${open && sheet ? ' is-on' : ''}`} />
      <div
        ref={ref}
        className={`as${open ? ' is-open' : ''}`}
        style={pos ?? undefined}
        role="dialog"
        aria-modal={sheet || undefined}
        aria-label={t('book.coverMenu')}
        tabIndex={-1}
        onBlur={(e) => {
          // Desktop popover: tabbing out of it closes it.
          if (!sheet && open && !e.currentTarget.contains(e.relatedTarget)) onClose();
        }}
      >
        <div className="as__head">
          <h2>{t('book.coverMenu')}</h2>
          <button type="button" className="icon-btn" aria-label={t('book.cancel')} onClick={close}>
            <CloseIcon />
          </button>
        </div>
        <div className="as__body">
          <div className="as__acts">
            <button type="button" className="as__act" onClick={act(onFile)}>
              <ImageIcon />
              {t('book.coverFile')}
            </button>
            <button type="button" className="as__act" onClick={act(onPaste)}>
              <PasteIcon />
              {t('book.coverPaste')}
            </button>
            {canReset && (
              <button type="button" className="as__act as__act--danger" onClick={act(onReset)}>
                <TrashIcon />
                {t('book.coverReset')}
              </button>
            )}
            <button type="button" className="as__act as__act--cancel" onClick={close}>
              {t('book.cancel')}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}

function formatSize(bytes: number): string {
  return bytes > 1e6
    ? `${(bytes / 1e6).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1e3))}KB`;
}
