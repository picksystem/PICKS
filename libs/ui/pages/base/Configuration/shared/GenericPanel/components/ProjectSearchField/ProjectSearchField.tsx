import { useState, useEffect, useRef, useCallback } from 'react';
/* Box / TextField / Paper come from the shared component registry — the
   same sources as ClientSearchField / OptionsSearchField — so this field
   renders with identical border/outline styling inside the Timesheet
   lines table. (Importing them from '@mui/material' instead breaks the
   shared theme and the field's border looks different from its siblings.) */
import { Box, TextField, Paper } from '@serviceops/component';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';
import { Search as SearchIcon, Clear as ClearIcon } from '@mui/icons-material';
import { IConfigProject } from '@serviceops/interfaces';
import { useConfiguration } from '@serviceops/pages/base/Configuration/hooks/useConfiguration';

interface ProjectSearchFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  sx?: Record<string, unknown>;
}

const ProjectSearchField = ({
  label = 'Project',
  value,
  onChange,
  required = false,
  disabled = false,
  error,
  helperText,
  sx,
}: ProjectSearchFieldProps) => {
  const { clientsAndProjects } = useConfiguration();
  const [inputValue, setInputValue] = useState(value);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [filteredOptions, setFilteredOptions] = useState<{ id: string; label: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const projects: IConfigProject[] = clientsAndProjects?.projects ?? [];

  // Sync external value changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOptionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const buildOptions = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
      const options = q
        ? projects
            .filter((p) => p.projectName.toLowerCase().includes(q))
            .map((p) => ({ id: p.projectId, label: p.projectName }))
        : projects.map((p) => ({ id: p.projectId, label: p.projectName }));
      setFilteredOptions(options);
      return options;
    },
    [projects],
  );

  const handleInputChange = useCallback(
    (newValue: string) => {
      setInputValue(newValue);
      setLoading(true);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        buildOptions(newValue);
        setLoading(false);
        setOptionsOpen(true);
      }, 150);
    },
    [buildOptions],
  );

  /* Emit the display name (what the field shows) — not the raw project id.
     The Timesheet line stores `project` as a display string and feeds it back
     as `value`, so emitting the id (e.g. "234") would overwrite the visible
     label on the next sync. */
  const handleSelect = useCallback(
    (opt: { id: string; label: string }) => {
      setInputValue(opt.label);
      onChange(opt.label);
      setOptionsOpen(false);
    },
    [onChange],
  );

  const handleClear = useCallback(() => {
    setInputValue('');
    onChange('');
    setFilteredOptions([]);
    setOptionsOpen(false);
  }, [onChange]);

  const handleFocus = useCallback(() => {
    setFocused(true);
    buildOptions(inputValue);
    setOptionsOpen(true);
  }, [buildOptions, inputValue]);

  const handleBlur = useCallback(() => {
    setFocused(false);
    setTimeout(() => setOptionsOpen(false), 200);
  }, []);

  return (
    <Box ref={containerRef} sx={{ position: 'relative', ...sx }}>
      <TextField
        required={required}
        disabled={disabled}
        error={error}
        helperText={helperText}
        placeholder={loading ? 'Loading...' : 'Search projects...'}
        value={inputValue}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        fullWidth
        size='small'
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position='end'>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {loading ? (
                    <CircularProgress size={16} />
                  ) : inputValue ? (
                    <ClearIcon
                      onClick={handleClear}
                      sx={{
                        fontSize: 18,
                        color: 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': { color: 'text.primary' },
                      }}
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
      {optionsOpen && filteredOptions.length > 0 && !disabled && (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1000,
            mt: 0,
            maxHeight: 280,
            overflow: 'auto',
          }}
        >
          {filteredOptions.map((opt) => (
            <Box
              key={opt.id}
              onMouseDown={() => handleSelect(opt)}
              sx={{
                px: 1.5,
                py: 1,
                cursor: 'pointer',
                fontSize: '0.84rem',
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-child': { borderBottom: 'none' },
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              {opt.label}
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
};

export { ProjectSearchField };
