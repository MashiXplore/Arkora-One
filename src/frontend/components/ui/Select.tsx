'use client';

import React, {
  SelectHTMLAttributes,
  forwardRef,
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ChevronDown, Check, X, Search } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'defaultValue' | 'size'> {
  label?: string;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  placeholder?: string;
  searchable?: boolean;
  size?: 'sm' | 'md';
  value?: string | number;
  defaultValue?: string | number;
  dropdownPlacement?: 'auto' | 'top' | 'bottom';
  leftIcon?: React.ReactNode;
  clearable?: boolean;
}

/**
 * Normaliza texto eliminando acentos y convirtiendo a minúsculas para búsquedas flexibles
 */
function normalizeText(text: string): string {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Distancia Levenshtein para tolerancia a pequeñas erratas
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Búsqueda flexible aproximada
 */
function fuzzyMatch(target: string, query: string): boolean {
  if (!query) return true;
  const nTarget = normalizeText(target);
  const nQuery = normalizeText(query);

  if (nTarget.includes(nQuery)) return true;

  const tokens = nQuery.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => nTarget.includes(tok))) {
    return true;
  }

  let targetIdx = 0;
  let queryIdx = 0;
  while (targetIdx < nTarget.length && queryIdx < nQuery.length) {
    if (nTarget[targetIdx] === nQuery[queryIdx]) {
      queryIdx++;
    }
    targetIdx++;
  }
  if (queryIdx === nQuery.length) return true;

  if (nQuery.length >= 4) {
    const words = nTarget.split(/\s+/);
    for (const w of words) {
      if (Math.abs(w.length - nQuery.length) <= 2) {
        const slice = w.slice(0, nQuery.length);
        if (levenshteinDistance(slice, nQuery) <= 1) {
          return true;
        }
      }
    }
  }

  return false;
}

function fuzzyMatchOption(opt: SelectOption, query: string): boolean {
  if (!query) return true;
  if (fuzzyMatch(opt.label, query)) return true;
  if (opt.badge && fuzzyMatch(opt.badge, query)) return true;
  if (opt.sublabel && fuzzyMatch(opt.sublabel, query)) return true;
  return false;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      options,
      error,
      helperText,
      placeholder = 'Seleccionar...',
      searchable = true,
      size = 'md',
      className,
      id,
      name,
      value: controlledValue,
      defaultValue,
      dropdownPlacement = 'auto',
      disabled,
      required,
      leftIcon,
      clearable = true,
      onChange,
      onBlur,
      ...props
    },
    ref
  ) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    const [internalValue, setInternalValue] = useState<string | number>(() => {
      if (controlledValue !== undefined && controlledValue !== null) return controlledValue;
      if (defaultValue !== undefined && defaultValue !== null) return defaultValue;
      return '';
    });

    const isControlled = controlledValue !== undefined;
    const currentValue = isControlled ? controlledValue : internalValue;

    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [openUpwards, setOpenUpwards] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const textInputRef = useRef<HTMLInputElement>(null);
    const hiddenSelectRef = useRef<HTMLSelectElement | null>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const updatePlacement = useCallback(() => {
      if (dropdownPlacement === 'top') {
        setOpenUpwards(true);
        return;
      }
      if (dropdownPlacement === 'bottom') {
        setOpenUpwards(false);
        return;
      }
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpwards(spaceBelow < 220 && spaceAbove > 180);
      }
    }, [dropdownPlacement]);

    const setRefs = useCallback(
      (element: HTMLSelectElement | null) => {
        hiddenSelectRef.current = element;
        if (typeof ref === 'function') {
          ref(element);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLSelectElement | null>).current = element;
        }
      },
      [ref]
    );

    useEffect(() => {
      if (isControlled) {
        setInternalValue(controlledValue ?? '');
      }
    }, [controlledValue, isControlled]);

    useEffect(() => {
      if (!isControlled && defaultValue !== undefined) {
        setInternalValue(defaultValue ?? '');
      }
    }, [defaultValue, isControlled]);

    useEffect(() => {
      if (isOpen) {
        updatePlacement();
      }
    }, [isOpen, updatePlacement]);

    // Filtrar opciones ficticias vacías como "Seleccionar..." del desplegable
    const validOptions = useMemo(() => {
      return options.filter(
        (opt) => String(opt.value) !== '' && !/^seleccionar/i.test(opt.label)
      );
    }, [options]);

    // Opción actualmente seleccionada
    const selectedOption = useMemo(() => {
      if (currentValue === null || currentValue === undefined || currentValue === '') return undefined;
      return options.find((opt) => String(opt.value) === String(currentValue));
    }, [options, currentValue]);

    // Opciones filtradas dinámicamente con soporte de scroll amplio
    const displayedOptions = useMemo(() => {
      let filtered = validOptions;
      if (searchTerm.trim()) {
        filtered = validOptions.filter((opt) => fuzzyMatchOption(opt, searchTerm));
      } else if (currentValue !== '' && currentValue !== undefined && currentValue !== null) {
        const selected = validOptions.find((opt) => String(opt.value) === String(currentValue));
        const others = validOptions.filter((opt) => String(opt.value) !== String(currentValue));
        filtered = selected ? [selected, ...others] : validOptions;
      }
      return filtered.slice(0, 50);
    }, [validOptions, searchTerm, currentValue]);

    // Cerrar al hacer clic fuera
    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setIsOpen(false);
          setIsTyping(false);
          setSearchTerm('');
        }
      };
      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [isOpen]);

    const handleSelectOption = (option: SelectOption) => {
      if (option.disabled) return;

      const newValue = option.value;
      if (!isControlled) {
        setInternalValue(newValue);
      }

      if (hiddenSelectRef.current) {
        hiddenSelectRef.current.value = String(newValue);
        const nativeEvent = new Event('change', { bubbles: true });
        hiddenSelectRef.current.dispatchEvent(nativeEvent);
      }

      if (onChange) {
        const syntheticEvent = {
          target: { name: name || selectId, value: newValue },
          currentTarget: { name: name || selectId, value: newValue },
        } as unknown as React.ChangeEvent<HTMLSelectElement>;
        onChange(syntheticEvent);
      }

      setIsTyping(false);
      setSearchTerm('');
      setIsOpen(false);
    };

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!isControlled) {
        setInternalValue('');
      }
      if (hiddenSelectRef.current) {
        hiddenSelectRef.current.value = '';
        const nativeEvent = new Event('change', { bubbles: true });
        hiddenSelectRef.current.dispatchEvent(nativeEvent);
      }
      if (onChange) {
        const syntheticEvent = {
          target: { name: name || selectId, value: '' },
          currentTarget: { name: name || selectId, value: '' },
        } as unknown as React.ChangeEvent<HTMLSelectElement>;
        onChange(syntheticEvent);
      }
      setIsTyping(false);
      setSearchTerm('');
      setIsOpen(true);
      textInputRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (disabled) return;

      if (!isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'Enter') {
          e.preventDefault();
          setIsOpen(true);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        setIsTyping(false);
        setSearchTerm('');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev < displayedOptions.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : displayedOptions.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < displayedOptions.length) {
          handleSelectOption(displayedOptions[activeIndex]);
        }
      }
    };

    // Texto visible del input
    const displayValue = isTyping
      ? searchTerm
      : selectedOption && String(selectedOption.value) !== ''
      ? selectedOption.badge
        ? `${selectedOption.badge} · ${selectedOption.label}`
        : selectedOption.label
      : '';

    return (
      <div
        ref={containerRef}
        className={clsx(
          'w-full flex flex-col relative',
          size === 'sm' ? 'gap-1' : 'gap-1.5'
        )}
      >
        {label && (
          <label
            htmlFor={selectId}
            className={clsx(
              'font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]',
              size === 'sm'
                ? 'text-[11px] leading-tight'
                : 'text-xs'
            )}
          >
            {label}
            {required && <span className="text-[#ba1a1a] ml-1">*</span>}
          </label>
        )}

        {/* Select nativo oculto para compatibilidad con formularios y React Hook Form */}
        <select
          ref={setRefs}
          id={selectId}
          name={name}
          value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
          required={required}
          disabled={disabled}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onBlur={onBlur}
          onChange={() => {}}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Input Text Combobox Buscable Directo */}
        <div className="relative w-full flex items-center">
          {leftIcon && (
            <div className="absolute left-2.5 text-[#605e5c] dark:text-[#a19f9d] pointer-events-none flex items-center justify-center shrink-0 z-10">
              {leftIcon}
            </div>
          )}
          <input
            ref={textInputRef}
            type="text"
            autoComplete="off"
            disabled={disabled}
            placeholder={placeholder}
            value={displayValue}
            onFocus={() => {
              if (!disabled) {
                setIsOpen(true);
              }
            }}
            onClick={() => {
              if (!disabled) setIsOpen(true);
            }}
            onChange={(e) => {
              if (searchable) {
                setIsTyping(true);
                setSearchTerm(e.target.value);
                setIsOpen(true);
                setActiveIndex(0);
              }
            }}
            onKeyDown={handleKeyDown}
            readOnly={!searchable}
            className={twMerge(
              clsx(
                'w-full rounded-[4px] border transition-colors bg-white dark:bg-[#1f2120] focus:outline-none focus:ring-1 focus:ring-[#0078d4]/30 focus:border-[#0078d4] text-[#1a1c1c] dark:text-[#f1f0ef] placeholder:text-[#8a8886] truncate',
                size === 'sm'
                  ? leftIcon
                    ? clearable
                      ? 'h-8 py-1 pl-8 pr-14 text-xs'
                      : 'h-8 py-1 pl-8 pr-8 text-xs'
                    : clearable
                    ? 'h-8 py-1 pl-2.5 pr-14 text-xs'
                    : 'h-8 py-1 pl-2.5 pr-8 text-xs'
                  : leftIcon
                  ? clearable
                    ? 'h-8 pl-8 pr-14 py-1 text-xs sm:text-[13px]'
                    : 'h-8 pl-8 pr-8 py-1 text-xs sm:text-[13px]'
                  : clearable
                  ? 'h-8 pl-3 pr-14 py-1 text-xs sm:text-[13px]'
                  : 'h-8 pl-3 pr-8 py-1 text-xs sm:text-[13px]',
                error
                  ? 'border-[#ba1a1a] focus:border-[#ba1a1a] focus:ring-[#ba1a1a]/20'
                  : isOpen
                  ? 'border-[#0078d4] ring-1 ring-[#0078d4]/30'
                  : 'border-[#c0c7d4] dark:border-[#404752] hover:border-[#8a8886] dark:hover:border-[#605e5c]',
                !searchable && 'cursor-pointer select-none',
                disabled && 'opacity-50 cursor-not-allowed bg-[#f4f3f2] dark:bg-[#252726]',
                className
              )
            )}
          />

          {/* Iconos de acción en la esquina derecha del input */}
          <div className="absolute right-2.5 flex items-center gap-1 text-[#605e5c] dark:text-[#a19f9d] pointer-events-none">
            {clearable && ((currentValue !== '' && currentValue !== undefined && !disabled) || searchTerm) ? (
              <button
                type="button"
                onClick={handleClear}
                tabIndex={-1}
                className="p-0.5 rounded-[4px] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] pointer-events-auto text-[#605e5c] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] transition-colors"
                title="Limpiar selección"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (!disabled) {
                  setIsOpen(!isOpen);
                  if (!isOpen) textInputRef.current?.focus();
                }
              }}
              tabIndex={-1}
              className="p-0.5 pointer-events-auto text-[#605e5c] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef]"
            >
              <ChevronDown
                className={clsx(
                  'w-4 h-4 transition-transform duration-200',
                  isOpen && 'rotate-180 text-[#0078d4]'
                )}
              />
            </button>
          </div>
        </div>

        {/* Dropdown flotante con scroll suave y opciones estructuradas */}
        {isOpen && !disabled && (
          <div
            className={clsx(
              'absolute left-0 right-0 z-50 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.08)] overflow-hidden flex flex-col animate-scaleUp',
              openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
            )}
          >
            <div
              ref={listRef}
              role="listbox"
              className="p-1 divide-y divide-[#edebe9]/60 dark:divide-[#2f3130]/60 max-h-48 overflow-y-auto"
            >
              {displayedOptions.length === 0 ? (
                <div className="px-3 py-3 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
                  Sin coincidencias
                </div>
              ) : (
                displayedOptions.map((opt, idx) => {
                  const isSelected = String(opt.value) === String(currentValue);
                  const isActive = idx === activeIndex;

                  return (
                    <div
                      key={String(opt.value)}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectOption(opt)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={clsx(
                        'px-2.5 py-1.5 text-xs rounded-[4px] flex items-center justify-between gap-2 cursor-pointer transition-colors select-none',
                        opt.disabled && 'opacity-40 cursor-not-allowed pointer-events-none',
                        isSelected
                          ? 'bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] font-semibold'
                          : isActive
                          ? 'bg-[#f4f3f2] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef]'
                          : 'text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] dark:hover:bg-[#252726]'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {opt.badge && (
                          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] shrink-0">
                            {opt.badge}
                          </span>
                        )}
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="truncate text-xs font-medium text-[#1a1c1c] dark:text-[#f1f0ef]">
                            {opt.label}
                          </span>
                          {opt.sublabel && (
                            <span className="truncate text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                              {opt.sublabel}
                            </span>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff] shrink-0" />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {validOptions.length > displayedOptions.length && (
              <div className="px-3 py-1 text-[10px] text-[#605e5c] dark:text-[#a19f9d] bg-[#faf9f8] dark:bg-[#252726] text-center border-t border-[#edebe9] dark:border-[#2f3130] select-none">
                Escribe para filtrar más ({validOptions.length} disponibles)
              </div>
            )}
          </div>
        )}

        {error && <span className="text-xs font-medium text-[#ba1a1a]">{error}</span>}
        {!error && helperText && (
          <span className="text-xs text-[#605e5c] dark:text-[#a19f9d]">{helperText}</span>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
