import { useTranslation } from 'react-i18next';
import type { ReflowOptions } from '../../core/reflow/reflow';

interface ReflowSettingsProps {
  readonly value: ReflowOptions;
  readonly disabled: boolean;
  readonly onChange: (next: ReflowOptions) => void;
}

/**
 * Controls for Reflow: whether to re-join wrapped lines, whether joining inserts
 * a space, and the Terminator set. Plain language (the audience is
 * non-developers); the live preview above shows the effect.
 */
export function ReflowSettings({ value, disabled, onChange }: ReflowSettingsProps): JSX.Element {
  const { t } = useTranslation();

  return (
    <>
      <label className="sw">
        {t('reflow.join')}
        <input
          type="checkbox"
          role="switch"
          checked={value.enabled}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
        />
      </label>
      <label className="sw">
        {t('reflow.joinSpace')}
        <input
          type="checkbox"
          role="switch"
          checked={value.joinWithSpace}
          disabled={disabled || !value.enabled}
          onChange={(e) => onChange({ ...value, joinWithSpace: e.target.checked })}
        />
      </label>
      <label className="txt-field">
        {t('reflow.terminators')}
        <input
          type="text"
          value={value.terminators}
          disabled={disabled || !value.enabled}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onChange({ ...value, terminators: e.target.value })}
        />
      </label>
    </>
  );
}
