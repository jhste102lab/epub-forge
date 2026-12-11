import { useCallback, useEffect, useMemo, useState } from 'react';
import { type FontId, fontOption } from '../../core/fonts/catalog';
import { uuid } from '../../core/id';
import type { ReflowOptions } from '../../core/reflow/reflow';
import type { Cover, Style } from '../../core/types';
import type { WorkerConvertOptions } from '../../workers/conversion.api';
import { getConversionApi } from '../../workers/conversionClient';
import type { BookDraft } from '../books/types';
import { generateCover } from '../cover/image';
import { downloadBytes, EPUB_MIME, ZIP_MIME } from '../download/download';
import { type EpubFile, zipBooks } from '../download/zipBooks';

/** The batch-wide settings every conversion shares. */
export interface ConversionSettings {
  readonly reflow: ReflowOptions;
  readonly style: Style;
  readonly fontId: FontId;
}

export interface FailedBook {
  readonly id: string;
  readonly sourceName: string;
  readonly message: string;
}

/** Per-Book conversion state; a Book with no entry is idle. */
export type BookStatus = 'wait' | 'busy' | 'done';

export interface BookConversion {
  /** A whole-batch conversion is running. */
  readonly busy: boolean;
  /** Id of the single Book being converted on its own, if any. */
  readonly activeId: string | null;
  /** Status by Book id. `done` is cleared whenever the shared settings change. */
  readonly statuses: ReadonlyMap<string, BookStatus>;
  readonly failures: readonly FailedBook[];
  readonly convertOne: (draft: BookDraft) => Promise<void>;
  readonly convertAll: (drafts: readonly BookDraft[]) => Promise<void>;
}

/**
 * Drives conversion off the main thread (via the worker) and tracks its UI
 * state. A single Book downloads its EPUB; the whole batch downloads one ZIP.
 * Failures are collected rather than thrown so one bad Document never stops the
 * batch.
 */
export function useBookConversion(settings: ConversionSettings): BookConversion {
  const [busy, setBusy] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<ReadonlyMap<string, BookStatus>>(new Map());
  const [failures, setFailures] = useState<readonly FailedBook[]>([]);

  const setStatus = useCallback((id: string, status: BookStatus | null) => {
    setStatuses((prev) => {
      const next = new Map(prev);
      if (status) next.set(id, status);
      else next.delete(id);
      return next;
    });
  }, []);

  // A finished EPUB no longer matches once the shared settings change.
  useEffect(() => {
    setStatuses((prev) => (prev.size === 0 ? prev : new Map()));
  }, [settings.fontId, settings.reflow, settings.style]);

  const buildRequest = useCallback(
    async (draft: BookDraft): Promise<WorkerConvertOptions> => {
      const font = draft.file.kind === 'document' ? fontOption(settings.fontId) : undefined;
      return {
        title: draft.title,
        author: draft.author,
        tocTitle: draft.tocTitle,
        reflow: settings.reflow,
        style: settings.style,
        cover: await resolveCover(draft),
        ...(font ? { font: { family: font.family, assetPath: font.assetPath } } : {}),
      };
    },
    [settings.fontId, settings.reflow, settings.style],
  );

  const convertOne = useCallback(
    async (draft: BookDraft) => {
      setActiveId(draft.id);
      setStatus(draft.id, 'busy');
      try {
        const result = await getConversionApi().convert(draft.file, await buildRequest(draft));
        downloadBytes(result.bytes, result.fileName, EPUB_MIME);
        setStatus(draft.id, 'done');
        setFailures((prev) => prev.filter((f) => f.sourceName !== draft.sourceName));
      } catch (error) {
        setStatus(draft.id, null);
        setFailures([toFailure(draft, error)]);
      } finally {
        setActiveId(null);
      }
    },
    [buildRequest, setStatus],
  );

  const convertAll = useCallback(
    async (drafts: readonly BookDraft[]) => {
      if (drafts.length === 0) return;
      setBusy(true);
      setFailures([]);
      setStatuses(new Map(drafts.map((draft) => [draft.id, 'wait'])));
      const api = getConversionApi();
      const converted: EpubFile[] = [];
      const failed: FailedBook[] = [];

      for (const draft of drafts) {
        setStatus(draft.id, 'busy');
        try {
          const result = await api.convert(draft.file, await buildRequest(draft));
          converted.push({ fileName: result.fileName, bytes: result.bytes });
          setStatus(draft.id, 'done');
        } catch (error) {
          failed.push(toFailure(draft, error));
          setStatus(draft.id, null);
        }
      }

      if (converted.length > 0) {
        downloadBytes(zipBooks(converted), `epub-forge-${converted.length}.zip`, ZIP_MIME);
      }
      setFailures(failed);
      setBusy(false);
    },
    [buildRequest, setStatus],
  );

  return useMemo(
    () => ({ busy, activeId, statuses, failures, convertOne, convertAll }),
    [busy, activeId, statuses, failures, convertOne, convertAll],
  );
}

/** The Cover to embed: the user's image, or one generated from Title/author. */
async function resolveCover(draft: BookDraft): Promise<Cover> {
  if (draft.cover.kind === 'image') {
    return { kind: 'image', bytes: draft.cover.bytes, mediaType: draft.cover.mediaType };
  }
  const generated = await generateCover(draft.title, draft.author);
  URL.revokeObjectURL(generated.previewUrl); // only the bytes are needed here
  return { kind: 'image', bytes: generated.bytes, mediaType: generated.mediaType };
}

function toFailure(draft: BookDraft, error: unknown): FailedBook {
  const message = error instanceof Error ? error.message : String(error);
  return { id: uuid(), sourceName: draft.sourceName, message };
}
