import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { FontId } from '../../core/fonts/catalog';
import { reflow, type ReflowOptions } from '../../core/reflow/reflow';
import type { Style } from '../../core/types';

interface StylePreviewProps {
  readonly style: Style;
  readonly fontId: FontId;
  readonly reflow: ReflowOptions;
  /** Title of the first Book in the batch, shown in the caption. */
  readonly bookTitle: string;
}

const FADE_MS = 120;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Live preview of how a Book will read under the current Style and Reflow: a
 * hard-wrapped sample is reflowed with the real settings. Numeric values
 * interpolate in CSS; font family and paragraph structure cannot, so they crossfade.
 */
export function StylePreview({
  style,
  fontId,
  reflow: reflowOptions,
  bookTitle,
}: StylePreviewProps): JSX.Element {
  const { t } = useTranslation();
  // Joined to a string so the memo key is stable across renders.
  const sample = (t('preview.lines', { returnObjects: true }) as string[]).join('\n');
  const paragraphs = useMemo(
    () => reflow(sample, reflowOptions).filter((p) => p.length > 0),
    [sample, reflowOptions],
  );
  const target = useMemo(
    () => ({ fontFamily: style.fontFamily, paragraphs }),
    [style.fontFamily, paragraphs],
  );
  const [shown, setShown] = useState(target);
  const [fading, setFading] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current || reducedMotion()) {
      first.current = false;
      setShown(target);
      return;
    }
    setFading(true);
    const timer = window.setTimeout(() => {
      setShown(target);
      setFading(false);
    }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [target]);

  const vars = {
    '--ff': shown.fontFamily,
    '--fs': `${style.fontSizePx}px`,
    '--lh': style.lineHeight,
    '--ml': style.marginLeftEm,
    '--mr2': style.marginRightEm,
    '--st': style.paragraphSpacingTopEm,
    '--sb': style.paragraphSpacingBottomEm,
    '--ind': style.indentEm,
  } as CSSProperties;

  return (
    <figure className="pv">
      <div className="pv__page" role="img" aria-label={t('preview.title')}>
        <div className={`pv__inner${fading ? ' is-fading' : ''}`} style={vars}>
          <h3 className="pv__h">{t('preview.heading')}</h3>
          {shown.paragraphs.map((text, index) => (
            <p key={index} className="pv__p">
              {text}
            </p>
          ))}
        </div>
      </div>
      <figcaption className="pv__cap">
        <span>{bookTitle}</span>
        <span>{t('preview.caption', { font: t(`fonts.${fontId}`), size: style.fontSizePx })}</span>
      </figcaption>
    </figure>
  );
}
