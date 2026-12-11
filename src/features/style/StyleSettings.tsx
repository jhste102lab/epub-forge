import { useTranslation } from 'react-i18next';
import { type FontId, FONT_OPTIONS } from '../../core/fonts/catalog';
import type { Style } from '../../core/types';

interface StyleSettingsProps {
  /** `type`: font, size and line spacing; `spacing`: margins, paragraph spacing, indent. */
  readonly group: 'type' | 'spacing';
  readonly style: Style;
  readonly fontId: FontId;
  readonly disabled: boolean;
  readonly onFontChange: (id: FontId) => void;
  readonly onStyleChange: (patch: Partial<Style>) => void;
}

type NumericKey = Exclude<keyof Style, 'fontFamily'>;

interface RangeSpec {
  readonly key: NumericKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly format: (value: number) => string;
}

const px = (v: number): string => `${v}px`;
const fixed = (v: number): string => v.toFixed(1);
const em = (v: number): string => `${v.toFixed(1)}em`;

const TYPE_RANGES: readonly RangeSpec[] = [
  { key: 'fontSizePx', label: 'style.fontSize', min: 12, max: 28, step: 1, format: px },
  { key: 'lineHeight', label: 'style.lineHeight', min: 1.2, max: 2.6, step: 0.1, format: fixed },
];

const SPACING_RANGES: readonly RangeSpec[] = [
  { key: 'marginLeftEm', label: 'style.marginLeft', min: 0, max: 4, step: 0.1, format: em },
  { key: 'marginRightEm', label: 'style.marginRight', min: 0, max: 4, step: 0.1, format: em },
  {
    key: 'paragraphSpacingTopEm',
    label: 'style.spacingTop',
    min: 0,
    max: 2,
    step: 0.1,
    format: em,
  },
  {
    key: 'paragraphSpacingBottomEm',
    label: 'style.spacingBottom',
    min: 0,
    max: 2,
    step: 0.1,
    format: em,
  },
  { key: 'indentEm', label: 'style.indent', min: 0, max: 3, step: 0.1, format: em },
];

/**
 * Batch-wide formatting controls, split into the settings tabs: the font picker
 * with size and line spacing, or margins, paragraph spacing and indent.
 */
export function StyleSettings({
  group,
  style,
  fontId,
  disabled,
  onFontChange,
  onStyleChange,
}: StyleSettingsProps): JSX.Element {
  const { t } = useTranslation();
  const ranges = group === 'type' ? TYPE_RANGES : SPACING_RANGES;

  return (
    <>
      {group === 'type' && (
        <fieldset className="fonts" disabled={disabled}>
          <legend className="sr">{t('style.font')}</legend>
          {FONT_OPTIONS.map((option) => (
            <label key={option.id} className="font-opt">
              <input
                type="radio"
                name="font"
                value={option.id}
                checked={fontId === option.id}
                onChange={() => onFontChange(option.id)}
              />
              <b style={{ fontFamily: option.cssFamily }}>가나다 Aa</b>
              <span>{t(`fonts.${option.id}`)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {ranges.map((range) => (
        <label key={range.key} className="rng">
          {t(range.label)}
          <output>{range.format(style[range.key])}</output>
          <input
            type="range"
            min={range.min}
            max={range.max}
            step={range.step}
            value={style[range.key]}
            disabled={disabled}
            onChange={(e) => onStyleChange({ [range.key]: Number(e.target.value) })}
          />
        </label>
      ))}
    </>
  );
}
