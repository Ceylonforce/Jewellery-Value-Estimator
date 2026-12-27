import React, { useEffect, useState } from 'react';
import { formatNumericInput, parseNumericInput } from '../utils/format';

interface FormattedNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  allowDecimals?: boolean;
  max?: number;
  min?: number;
  placeholder?: string;
  suffix?: string;
  prefix?: string;
  className?: string;
  inputClassName?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
}

/**
 * Numeric input that formats values with 3-digit thousand separators (e.g. 347,000)
 * both while displaying and cleanly during editing, without jumping cursors on decimals.
 */
export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({
  value,
  onChange,
  allowDecimals = true,
  max,
  min = 0,
  placeholder = '0',
  suffix,
  prefix,
  className = '',
  inputClassName = '',
  disabled = false,
  id,
  ariaLabel,
}) => {
  const [text, setText] = useState<string>(() =>
    formatNumericInput(value, allowDecimals)
  );
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatNumericInput(value, allowDecimals));
    }
  }, [value, allowDecimals, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow digits, commas, and a single decimal point if allowDecimals
    const pattern = allowDecimals ? /^[0-9,]*\.?[0-9]*$/ : /^[0-9,]*$/;
    if (!pattern.test(raw)) return;

    // Live format integer part with commas while preserving trailing dot/zeros
    const stripped = raw.replace(/,/g, '');
    if (stripped === '') {
      setText('');
      onChange(0);
      return;
    }

    let numeric = parseNumericInput(stripped);
    if (max !== undefined && numeric > max) {
      numeric = max;
      setText(formatNumericInput(numeric, allowDecimals));
      onChange(numeric);
      return;
    }
    if (min !== undefined && numeric < min) {
      numeric = min;
    }

    const parts = stripped.split('.');
    const formattedInt =
      parts[0] === '' ? '0' : Number(parts[0]).toLocaleString('en-US');
    const display =
      parts.length > 1 ? `${formattedInt}.${parts[1]}` : formattedInt;

    setText(display);
    onChange(numeric);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    // Select all on focus for rapid keyboard data entry like desktop accounting apps
    e.target.select();
  };

  const handleBlur = () => {
    setFocused(false);
    setText(formatNumericInput(value, allowDecimals));
  };

  return (
    <div
      className={`relative flex items-center rounded-lg border border-stone-300 bg-white transition-all focus-within:border-amber-700 focus-within:ring-2 focus-within:ring-amber-700/15 ${
        disabled ? 'bg-stone-100 opacity-70' : ''
      } ${className}`}
    >
      {prefix && (
        <span className="pointer-events-none select-none pl-2.5 text-xs font-medium text-stone-400">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode={allowDecimals ? 'decimal' : 'numeric'}
        aria-label={ariaLabel}
        value={text}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full bg-transparent px-2.5 py-1.5 text-right font-mono text-sm font-medium text-stone-900 tabular-nums outline-none placeholder:text-stone-300 ${inputClassName}`}
      />
      {suffix && (
        <span className="pointer-events-none select-none pr-2.5 text-xs font-medium text-stone-500">
          {suffix}
        </span>
      )}
    </div>
  );
};
