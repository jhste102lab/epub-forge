import {
  type CSSProperties,
  type MutableRefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_FONT_ID } from '../core/fonts/catalog';
import { DEFAULT_REFLOW_OPTIONS } from '../core/reflow/reflow';
import type { ShareableSettings } from '../core/settings/share';
import { DEFAULT_STYLE } from '../core/types';
import { BookList } from '../features/books/BookList';
import { useBookDrafts } from '../features/books/useBookDrafts';
import { type BookStatus, useBookConversion } from '../features/convert/useBookConversion';
import { LanguageSwitcher } from '../features/i18n/LanguageSwitcher';
import { PANEL_ID, SettingsPanel } from '../features/settings/SettingsPanel';
import { readSharedSettings, syncSharedSettings } from '../features/settings/shareUrl';
import { useTypography } from '../features/style/useTypography';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { useTheme } from '../features/theme/useTheme';
import {
  BrandIcon,
  CheckIcon,
  FileUpIcon,
  GitHubIcon,
  LockIcon,
  PlusIcon,
  SlidersIcon,
} from '../features/ui/icons';
import './App.css';

// Reflow starts off so the dropped text is left untouched until the user opts in.
const DEFAULT_SETTINGS: ShareableSettings = {
  reflow: { ...DEFAULT_REFLOW_OPTIONS, enabled: false, joinWithSpace: false },
  style: DEFAULT_STYLE,
  fontId: DEFAULT_FONT_ID,
};

const GITHUB_URL = 'https://github.com/jhste102lab/epub-forge';
const ACCEPT = '.txt,.docx,.hwpx,.hwp,.zip';
const MOBILE = '(max-width: 1023px)';
// dragover repeats every ~50ms while a file hovers the page; silence for longer means it left.
const DRAG_IDLE_MS = 150;

export function App(): JSX.Element {
  const { t } = useTranslation();
  const [theme, toggleTheme] = useTheme();
  const initial = useMemo(() => readSharedSettings(DEFAULT_SETTINGS), []);
  const [reflow, setReflow] = useState(initial.reflow);
  const typography = useTypography(initial.style, initial.fontId);
  const books = useBookDrafts();
  const conversion = useBookConversion({
    reflow,
    style: typography.style,
    fontId: typography.fontId,
  });
  const mobile = useMediaQuery(MOBILE);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sheetBtnRef = useRef<HTMLButtonElement>(null);
  const flyFrom = useRef<{ x: number; y: number } | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const focusProg = useRef(false);

  // Mirror the current settings into the URL so the page is shareable.
  useEffect(() => {
    syncSharedSettings(
      { reflow, style: typography.style, fontId: typography.fontId },
      DEFAULT_SETTINGS,
    );
  }, [reflow, typography.style, typography.fontId]);

  const { drafts, addFiles } = books;
  const { statuses } = conversion;
  const active = drafts.filter((d) => !d.removed);
  const empty = drafts.length === 0;
  const converting = conversion.busy;
  const locked = converting || conversion.activeId !== null;
  const doneCount = active.filter((d) => statuses.get(d.id) === 'done').length;
  const allDone = active.length > 0 && doneCount === active.length;
  // With every Book removed, the next step is adding files again.
  const step = active.length === 0 ? 0 : converting ? 2 : allDone ? 3 : 1;

  const intake = useCallback(
    (files: readonly File[], from: { x: number; y: number } | null) => {
      flyFrom.current = from;
      void addFiles(files);
    },
    [addFiles],
  );

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  // Return focus to the sheet button once the page behind the sheet is no longer inert.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !sheetOpen && window.matchMedia(MOBILE).matches) {
      sheetBtnRef.current?.focus();
    }
    wasOpen.current = sheetOpen;
  }, [sheetOpen]);

  useEffect(() => {
    if (!mobile || empty) setSheetOpen(false);
  }, [mobile, empty]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, closeSheet]);

  // Files can be dropped anywhere: the drop zone reacts while empty, a page veil once Books exist.
  useEffect(() => {
    let idle = 0;
    const hasFiles = (e: DragEvent): boolean => e.dataTransfer?.types.includes('Files') ?? false;
    const onOver = (e: DragEvent): void => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (locked) {
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
        return;
      }
      setDragging(true);
      window.clearTimeout(idle);
      idle = window.setTimeout(() => setDragging(false), DRAG_IDLE_MS);
    };
    const onDrop = (e: DragEvent): void => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      window.clearTimeout(idle);
      setDragging(false);
      if (!locked && e.dataTransfer)
        intake(Array.from(e.dataTransfer.files), { x: e.clientX, y: e.clientY });
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [locked, intake]);

  const pickFiles = (): void => fileInputRef.current?.click();

  const downloadAll = (): void => {
    setSheetOpen(false);
    focusProg.current = document.activeElement?.classList.contains('js-all') ?? false;
    const only = active[0];
    if (active.length === 1 && only) void conversion.convertOne(only);
    else void conversion.convertAll(active);
  };

  const convertOne = (id: string): void => {
    const draft = drafts.find((d) => d.id === id);
    if (draft) void conversion.convertOne(draft);
  };

  const allLabel =
    active.length > 1
      ? t(allDone ? 'batch.zipAgain' : 'batch.zip')
      : t(allDone ? 'batch.epubAgain' : 'batch.epub');
  const allButton = (
    <button
      type="button"
      className="btn btn--primary js-all"
      disabled={active.length === 0 || locked}
      onClick={downloadAll}
    >
      {allLabel}
    </button>
  );
  const progress = (
    <BatchProgress
      statuses={active.map((d) => statuses.get(d.id))}
      done={doneCount}
      finished={!converting}
      focusRef={focusProg}
    />
  );
  // While the sheet is open, everything behind it leaves the tab order and the a11y tree.
  const behindSheet = (el: HTMLElement | null): void => {
    if (el) el.inert = sheetOpen;
  };

  return (
    <div className="app">
      <header className="top" ref={behindSheet}>
        <span className="brand">
          <BrandIcon />
          epub-forge
        </span>
        <div className="top__ctl">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <LanguageSwitcher />
          <a
            className="icon-btn gh"
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            title="GitHub"
          >
            <GitHubIcon />
          </a>
        </div>
      </header>

      <main className="main">
        <Steps now={step} innerRef={behindSheet} />

        <input
          ref={fileInputRef}
          className="intake-input"
          type="file"
          multiple
          accept={ACCEPT}
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            const drop = dropRef.current?.getBoundingClientRect();
            e.target.value = '';
            if (files.length > 0) {
              intake(
                files,
                drop ? { x: drop.left + drop.width / 2, y: drop.top + drop.height / 2 } : null,
              );
            }
          }}
        />

        {empty ? (
          <section className="empty">
            <h1>{t('app.title')}</h1>
            <div
              ref={dropRef}
              className={`drop${dragging ? ' is-over' : ''}`}
              onClick={() => !locked && pickFiles()}
            >
              <FileUpIcon />
              <p className="drop__title js-desk-copy">{t('intake.title')}</p>
              <button
                type="button"
                className="btn btn--primary btn--lg js-pick"
                disabled={locked}
                onClick={(e) => {
                  e.stopPropagation();
                  pickFiles();
                }}
              >
                {t('intake.pick')}
              </button>
              <p className="drop__fmt">{t('intake.formats')}</p>
            </div>
            <p className="privacy">
              <LockIcon />
              {t('app.privacy')}
            </p>
            <Skipped names={books.skipped} />
          </section>
        ) : (
          <section className="work">
            <div ref={behindSheet}>
              <div className="list-head">
                <h2>{t('batch.count', { count: active.length })}</h2>
                <div className="batch">
                  <button
                    type="button"
                    className="btn btn--ghost js-pick js-lock"
                    disabled={locked}
                    onClick={pickFiles}
                  >
                    <PlusIcon />
                    {t('intake.add')}
                  </button>
                  <div className="prog-slot">{(converting || allDone) && progress}</div>
                  {!converting && allButton}
                </div>
              </div>
              <Skipped names={books.skipped} />
              {conversion.failures.map((failure) => (
                <p key={failure.id} className="notice" role="alert">
                  <strong>{failure.sourceName}</strong> — {failure.message}
                </p>
              ))}
              <BookList
                drafts={drafts}
                statuses={statuses}
                disabled={locked}
                flyFrom={flyFrom}
                onPatch={books.patch}
                onRemove={books.remove}
                onRestore={books.restore}
                onSetCover={(id, file) => void books.setCover(id, file)}
                onResetCover={books.clearCover}
                onDownloadOne={convertOne}
              />
            </div>
            <SettingsPanel
              open={sheetOpen}
              sheet={mobile}
              onClose={closeSheet}
              disabled={locked}
              reflow={reflow}
              onReflowChange={setReflow}
              typography={typography}
              bookTitle={active[0]?.title ?? ''}
            />
          </section>
        )}
      </main>

      <div className="bottombar" hidden={empty} ref={behindSheet}>
        <button
          ref={sheetBtnRef}
          type="button"
          className="btn js-sheet js-sheet-only"
          aria-controls={PANEL_ID}
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          <SlidersIcon />
          {t('settings.open')}
        </button>
        {converting ? (
          <div className="prog-slot" style={{ display: 'contents' }}>
            {progress}
          </div>
        ) : (
          allButton
        )}
      </div>
      <div className={`backdrop${sheetOpen ? ' is-on' : ''}`} onClick={closeSheet} />
      <div className={`veil${dragging && !empty ? ' is-on' : ''}`} aria-hidden="true">
        <span>{t('intake.dropToAdd')}</span>
      </div>
    </div>
  );
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = (): void => setMatches(list.matches);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

function Skipped({ names }: { readonly names: readonly string[] }): JSX.Element | null {
  const { t } = useTranslation();
  if (names.length === 0) return null;
  return <p className="notice">{t('app.skipped', { names: names.join(', ') })}</p>;
}

const STEP_KEYS = ['steps.add', 'steps.review', 'steps.get'] as const;

function Steps({
  now,
  innerRef,
}: {
  readonly now: number;
  readonly innerRef: (el: HTMLElement | null) => void;
}): JSX.Element {
  const { t } = useTranslation();
  return (
    <ol className="steps" aria-label={t('steps.label')} ref={innerRef}>
      {STEP_KEYS.map((key, i) => (
        <li
          key={key}
          className="step"
          data-s={i < now ? 'done' : i === now ? 'now' : ''}
          aria-current={i === now ? 'step' : undefined}
        >
          <span className="step__dot">
            <span className="step__n">{i + 1}</span>
            <CheckIcon size={14} width={3} className="step__ck" />
          </span>
          <span className="step__lbl">{t(key)}</span>
          {i < STEP_KEYS.length - 1 && (
            <span className="step__bar" aria-hidden="true">
              <i />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

const DIGITS = '0123456789';

/** Batch counter: each digit rolls like an odometer; one segment per Book fills as it finishes. */
function BatchProgress({
  statuses,
  done,
  finished,
  focusRef,
}: {
  readonly statuses: readonly (BookStatus | undefined)[];
  readonly done: number;
  readonly finished: boolean;
  readonly focusRef: MutableRefObject<boolean>;
}): JSX.Element {
  const { t } = useTranslation();
  const total = statuses.length;
  const digits = [...String(done)];
  return (
    <div
      className={`prog${finished ? ' is-done' : ''}`}
      tabIndex={-1}
      ref={(el) => {
        // 전체 받기 disappears while converting; keep keyboard focus on the progress that replaces it.
        if (el && focusRef.current && el.offsetParent) {
          focusRef.current = false;
          el.focus();
        }
      }}
    >
      <span className="prog__count">
        <span className="odo" aria-hidden="true">
          {digits.map((d, i) => (
            <span key={digits.length - i} className="odo__d">
              <span className="odo__s" style={{ transform: `translateY(${-Number(d)}em)` }}>
                {[...DIGITS].map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          ))}
        </span>
        <span className="odo__tot">/{total}</span>
      </span>
      <span className="prog__lbl">
        {finished ? (
          <span className="prog__ok">
            <CheckIcon />
            {t('batch.done')}
          </span>
        ) : (
          t('batch.converting')
        )}
      </span>
      <span className="segbar" aria-hidden="true">
        {statuses.map((status, i) => (
          <i
            key={i}
            className={status === 'busy' ? 'is-busy' : undefined}
            style={{ '--p': status === 'done' ? 1 : 0 } as CSSProperties}
          />
        ))}
      </span>
      <span className="sr" aria-live="polite">
        {finished ? t('batch.srDone', { total }) : t('batch.srConverting', { done, total })}
      </span>
    </div>
  );
}
