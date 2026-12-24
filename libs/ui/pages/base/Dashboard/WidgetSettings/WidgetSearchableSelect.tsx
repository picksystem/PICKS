import React, { useEffect, useRef, useState } from 'react';
import { Box, TextField as DSTextField } from '@serviceops/component';
import {
  Checkbox,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  alpha,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { useStyles } from './WidgetSettings.styles';

export interface IWidgetSearchableOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

interface WidgetSearchableMultiFieldProps {
  label?: string;
  required?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  disabled?: boolean;
  /** Stored option values ('' = none selected). */
  value: string[];
  options: IWidgetSearchableOption[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

/**
 * Searchable MULTI-select that looks exactly like the single-select field above
 * (floating label + search/clear adornment, no caret), but opens a dropdown of
 * CHECKBOX options so one or more values can be picked. The input shows the
 * chosen values comma-joined; typing filters the list (debounced). Used for
 * the step-1 "Ticket type(s)" field.
 */
export const WidgetSearchableMultiField = ({
  label,
  required,
  error,
  helperText,
  disabled,
  value,
  options,
  onChange,
  placeholder = 'Search…',
}: WidgetSearchableMultiFieldProps) => {
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const labelFor = (v: string) =>
    String(options.find((o) => String(o.value) === v)?.label ?? v);

  // When not actively typing, the input mirrors the stored selection (comma
  // joined). Typing switches it to a free-text filter.
  useEffect(() => {
    if (!isEditing) setInput(value.map(labelFor).join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, isEditing]);

  const filterBy = (q: string) => {
    const query = q.trim().toLowerCase();
    return query ? options.filter((o) => o.label.toLowerCase().includes(query)) : options;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next = e.target.value;
    setIsEditing(true);
    setInput(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (filterBy(next).length > 0) setIsOpen(true);
    }, 200);
  };

  const handleFocus = () => {
    if (disabled) return;
    if (blurRef.current) clearTimeout(blurRef.current);
    setIsOpen(true);
  };

  const handleBlur = () => {
    if (disabled) return;
    if (blurRef.current) clearTimeout(blurRef.current);
    blurRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsEditing(false);
    }, 200);
  };

  const toggle = (opt: IWidgetSearchableOption) => {
    if (opt.disabled) return;
    const v = String(opt.value);
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };

  const handleClear = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    onChange([]);
    setIsEditing(false);
    setInput('');
  };

  const filtered = filterBy(isEditing ? input : '');

  return (
    <Box sx={{ position: 'relative', height: '100%' }}>
      <DSTextField
        {...(label ? { label, required } : {})}
        error={error}
        helperText={helperText}
        disabled={disabled}
        placeholder={placeholder}
        value={input}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        fullWidth
        size='small'
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position='end'>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {value.length ? (
                    <ClearIcon
                      onClick={handleClear}
                      sx={{ fontSize: 18, color: 'text.primary', cursor: 'pointer' }}
                    />
                  ) : (
                    <SearchIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                  )}
                </Box>
              </InputAdornment>
            ),
          },
        }}
      />
      {isOpen && !disabled && filtered.length > 0 && (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            mt: 0,
            maxHeight: 280,
            overflow: 'auto',
          }}
        >
          <List dense disablePadding>
            {filtered.map((opt) => {
              const selected = value.includes(String(opt.value));
              return (
                <ListItem key={String(opt.value)} disablePadding>
                  <ListItemButton
                    disabled={opt.disabled}
                    onClick={() => toggle(opt)}
                    onMouseDown={(e) => e.preventDefault()}
                    sx={{
                      py: 0.5,
                      px: 1.5,
                      minHeight: 34,
                      '&:hover': { bgcolor: alpha(WIDGET_ACCENT, 0.08) },
                    }}
                  >
                    <Checkbox
                      size='small'
                      checked={selected}
                      sx={{
                        p: 0,
                        mr: 1,
                        '& .MuiCheckbox-box': { width: 16, height: 16 },
                      }}
                    />
                    <ListItemText
                      primary={opt.label}
                      primaryTypographyProps={{ fontSize: '0.84rem', noWrap: true }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Paper>
      )}
    </Box>
  );
};

interface WidgetSearchableSelectProps {
  /** Rendered as the TextField's floating label ("*" when required). Omitted in
   *  the inline Filters rows, where the three fields sit side-by-side with no
   *  caption (so they keep the same height and align). */
  label?: string;
  required?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  disabled?: boolean;
  /** Stored option value ('' = nothing selected). */
  value: string;
  options: IWidgetSearchableOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}

const WIDGET_ACCENT = '#2563eb';

/**
 * Searchable single-select for the "+ Add Widget" wizard.
 *
 * A direct mirror of the Ticket Type / Service Line / Application / Queue
 * fields in the Configuration → Admin Controls → "Add Approved Estimate" dialog:
 * a small TextField with a floating label, a type-ahead dropdown, and a
 * search/clear end-adornment (no caret). Typing debounces (~200 ms) to filter
 * the option list; focusing opens it; blurring closes it after a short delay
 * so a click on an item lands. Selecting an option stores its value; clicking
 * the (×) clears it.
 */
export const WidgetSearchableSelect = ({
  label,
  required,
  error,
  helperText,
  disabled,
  value,
  options,
  onChange,
  placeholder = 'Search…',
}: WidgetSearchableSelectProps) => {
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const labelFor = (v: string) =>
    String(options.find((o) => String(o.value) === v)?.label ?? v);

  // Keep the input in sync when the stored value changes (dialog reset, preset
  // applied, etc.). Deps are [value] only: a free-text filter changes `input`
  // but not `value`, so typing must never wipe the in-progress filter text.
  useEffect(() => {
    setInput(value ? labelFor(value) : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const filterBy = (q: string) => {
    const query = q.trim().toLowerCase();
    return query ? options.filter((o) => o.label.toLowerCase().includes(query)) : options;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next = e.target.value;
    setInput(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (filterBy(next).length > 0) setIsOpen(true);
    }, 200);
  };

  const handleFocus = () => {
    if (disabled) return;
    if (blurRef.current) clearTimeout(blurRef.current);
    setIsOpen(filterBy(input).length > 0);
  };

  const handleBlur = () => {
    if (disabled) return;
    if (blurRef.current) clearTimeout(blurRef.current);
    // Delay so a click on a list item (which blurs the input first) still
    // registers as a selection.
    blurRef.current = setTimeout(() => setIsOpen(false), 200);
  };

  const handleSelect = (opt: IWidgetSearchableOption) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (blurRef.current) clearTimeout(blurRef.current);
    setInput(opt.label);
    onChange(String(opt.value));
    setIsOpen(false);
  };

  const handleClear = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setInput('');
    onChange('');
    setIsOpen(false);
  };

  const filtered = filterBy(input);

  return (
    <Box sx={{ position: 'relative', height: '100%' }}>
      <DSTextField
        {...(label ? { label, required } : {})}
        error={error}
        helperText={helperText}
        disabled={disabled}
        placeholder={placeholder}
        value={input}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        fullWidth
        size='small'
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position='end'>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {input ? (
                    <ClearIcon
                      onClick={handleClear}
                      sx={{ fontSize: 18, color: 'text.primary', cursor: 'pointer' }}
                    />
                  ) : (
                    <SearchIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                  )}
                </Box>
              </InputAdornment>
            ),
          },
        }}
      />
      {isOpen && !disabled && filtered.length > 0 && (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            mt: 0,
            maxHeight: 280,
            overflow: 'auto',
          }}
        >
          <List dense disablePadding>
            {filtered.map((opt) => (
              <ListItem key={String(opt.value)} disablePadding>
                <ListItemButton
                  disabled={opt.disabled}
                  selected={String(opt.value) === value}
                  onClick={() => handleSelect(opt)}
                  // Keep focus in the input so the blur-based close doesn't
                  // fire before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  sx={{
                    py: 1,
                    px: 1.5,
                    '&:hover': { bgcolor: alpha(WIDGET_ACCENT, 0.08) },
                  }}
                >
                  <ListItemText
                    primary={opt.label}
                    primaryTypographyProps={{ fontSize: '0.84rem', noWrap: true }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
};

interface WidgetSearchableMultiSelectProps {
  /** Stored option values ('' = none). For the list operators ("in / not in"). */
  value: string[];
  options: IWidgetSearchableOption[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Floating caption above the chip box (used outside the labelless filter rows). */
  label?: string;
}

/**
 * Searchable MULTI-select used by a filter row's value field for the "in /
 * not in list" operators. A type-ahead trigger box that shows the chosen
 * values as removable chips; clicking it opens a list of checkable options
 * that can be filtered by typing. Same visual treatment as the single-select
 * above, so the whole Filters section stays consistent.
 */
export const WidgetSearchableMultiSelect = ({
  value,
  options,
  onChange,
  placeholder = 'Select values…',
  disabled,
  label,
}: WidgetSearchableMultiSelectProps) => {
  const { classes } = useStyles();
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);

  const labelFor = (v: string) =>
    String(options.find((o) => String(o.value) === v)?.label ?? v);
  const filtered = filter
    ? options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()))
    : options;

  const toggle = (optValue: string | number) => {
    const v = String(optValue);
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  const remove = (v: string) => onChange(value.filter((x) => x !== v));

  return (
    <Box sx={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {label && <span className={classes.multiSelectLabel}>{label}</span>}
      <div
        className={classes.valuePicker}
        role='button'
        tabIndex={disabled ? -1 : 0}
        style={disabled ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
      >
        {value.length ? (
          <div className={classes.valueChips}>
            {value.map((v) => (
              <span key={v} className={classes.valueChip}>
                <span className={classes.valueChipLabel}>{labelFor(v)}</span>
                <span
                  className={classes.valueChipRemove}
                  role='button'
                  tabIndex={disabled ? -1 : 0}
                  aria-label={`Remove ${labelFor(v)}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!disabled) remove(v);
                  }}
                  onKeyDown={(e) => {
                    if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                      e.stopPropagation();
                      remove(v);
                    }
                  }}
                >
                  <ClearIcon sx={{ fontSize: 12 }} />
                </span>
              </span>
            ))}
          </div>
        ) : (
          <span className={classes.valuePickerPlaceholder}>
            {disabled ? '' : placeholder}
          </span>
        )}
      </div>
      {open && !disabled && (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            mt: 0,
          }}
        >
          <Box sx={{ p: 1, borderBottom: '1px solid #e2e8f0' }}>
            <DSTextField
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              size='small'
              fullWidth
              placeholder='Search…'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
          <List dense disablePadding sx={{ maxHeight: 220, overflow: 'auto' }}>
            {filtered.map((opt) => {
              const v = String(opt.value);
              const selected = value.includes(v);
              return (
                <ListItem key={v} disablePadding>
                  <ListItemButton
                    disabled={opt.disabled}
                    selected={selected}
                    onClick={() => toggle(opt.value)}
                    onMouseDown={(e) => e.preventDefault()}
                    sx={{
                      py: 0.5,
                      px: 1.5,
                      minHeight: 34,
                      '&:hover': { bgcolor: alpha(WIDGET_ACCENT, 0.08) },
                    }}
                  >
                    <Checkbox
                      size='small'
                      checked={selected}
                      sx={{
                        p: 0,
                        mr: 1,
                        '& .MuiCheckbox-box': { width: 16, height: 16 },
                      }}
                    />
                    <ListItemText
                      primary={opt.label}
                      primaryTypographyProps={{ fontSize: '0.84rem', noWrap: true }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Paper>
      )}
    </Box>
  );
};
