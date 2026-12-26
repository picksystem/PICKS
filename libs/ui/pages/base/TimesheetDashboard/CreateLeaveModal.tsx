import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  alpha,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  Info as InfoIcon,
  ErrorOutline as ErrorOutlineIcon,
} from '@mui/icons-material';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { Box, TextField } from '@serviceops/component';
import { DatePickerField } from '../Configuration/shared/GenericPanel/components/DatePickerField/DatePickerField';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import { useGetLeaveBalanceQuery, useSubmitLeaveRequestMutation } from '@serviceops/services';
import { ICreateLeaveRequestInput } from '@serviceops/interfaces';
import { useFieldError } from '@serviceops/hooks';
import { APPROVED_ESTIMATES_ACCENT } from '../Configuration/sections/General/components/ApprovedEstimates/shared/ApprovedEstimatesConfig';
import {
  RichTextEditor,
  parseRichText,
  serializeRichText,
} from '../Configuration/shared/RichTextEditor';

/**
 * The canonical leave types every balance view shows a card for. Callers
 * always offer these in the Create Time-Off type dropdown (even when the API
 * has no stored balance row yet), plus any extra types the balance API
 * happens to return — so "Absent" etc. stay pickable.
 */
export const KNOWN_LEAVE_TYPES = [
  'Privilege Leave',
  'Casual Leave',
  'Sick Leave',
  'Optional Holiday',
  'Absent',
] as const;

/**
 * Per-type policy shown in the "Leave balance" panel: the allowed day count
 * and the terms & conditions / notes specific to that leave type. Unknown
 * types fall back to the generic note.
 */
const LEAVE_TYPE_POLICY: Record<string, { allowedDays: number; notes: string[] }> = {
  'Privilege Leave': {
    allowedDays: 18,
    notes: [
      'Privilege leave is the main annual leave entitlement.',
      'Apply at least 30 days in advance for periods of 5 days or more.',
      'Unspent balance rolls over to the next calendar year up to a 5-day cap.',
      'Manager approval is required before the leave is confirmed.',
    ],
  },
  /* "Vacation" maps to the privilege/annual leave entitlement */
  Vacation: {
    allowedDays: 18,
    notes: [
      'Vacation (annual leave) is your main time away from work.',
      'Longer stretches (5+ days) need 30 days advance application.',
      'Unused days carry over to the next year up to a 5-day cap.',
    ],
  },
  'Casual Leave': {
    allowedDays: 8,
    notes: [
      'Casual leave is for short, one-off absences.',
      'Individual days do not need to be consecutive.',
      'Balance does not roll over and expires at year end.',
    ],
  },
  'Sick Leave': {
    allowedDays: 7,
    notes: [
      'Medical leave covers illness or injury preventing you from working.',
      'Absences of 3 days or more require a medical certificate on return.',
      'Half-day sick entries are allowed when you report back the same day.',
    ],
  },
  'Optional Holiday': {
    allowedDays: 5,
    notes: [
      'Optional holidays are personal floating days to use as you wish.',
      'They can be taken as full or half days in agreement with your manager.',
      'Any unused days lapse at the end of the year.',
    ],
  },
  'Paternity Leave': {
    allowedDays: 10,
    notes: [
      'Paternity leave covers the birth or adoption of a child.',
      'Apply within 30 days of the expected date; the start date must be within 6 months of it.',
      'Pay continues at full rate for the first 5 days, 80% thereafter.',
    ],
  },
};

/**
 * The leave a caller just submitted. Carried out of the dialog so callers
 * can react to it — e.g. the Timesheet form adds a matching line to its
 * table for the applied leave.
 */
export interface AppliedLeave {
  leaveType: string;
  /** inclusive, "YYYY-MM-DD" */
  startDate: string;
  /** inclusive, "YYYY-MM-DD" (equals startDate for a one-day leave) */
  endDate: string;
  days: number;
  reason: string | null;
}

interface CreateLeaveModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (leave: AppliedLeave) => void;
  /** Leave type labels taken from the user's balances (drives the type dropdown). */
  leaveTypes: string[];
  /** Pre-fill start date when the modal is opened from a calendar day ("YYYY-MM-DD"). */
  initialStartDate?: string;
  /** Pre-fill end date when the modal is opened from a calendar day ("YYYY-MM-DD"). */
  initialEndDate?: string;
}

/**
 * "Create Time-Off" submit dialog. Built on the shared ConfigFormDialog shell
 * with the same field styles as the Configuration form dialogs (e.g.
 * "Add Approved Estimate"): a searchable leave-type field, the shared
 * DatePicker, and the Configuration RichTextEditor for the wish/reason.
 * Posts a new leave request via /api/user/leave/requests and refreshes the
 * caller's data.
 */
const CreateLeaveModal = ({
  open,
  onClose,
  onSuccess,
  leaveTypes,
  initialStartDate,
  initialEndDate,
}: CreateLeaveModalProps) => {
  const reqError = useFieldError();
  const [leaveType, setLeaveType] = useState('');
  const [typeInput, setTypeInput] = useState('');
  const [typeOptionsOpen, setTypeOptionsOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [submit, { isLoading }] = useSubmitLeaveRequestMutation();

  const [leaveTouched, setLeaveTouched] = useState(false);
  const [dateTouched, setDateTouched] = useState(false);
  const [reasonTouched, setReasonTouched] = useState(false);

  /* The leave types come entirely from the API (the user's balance rows) —
     no hardcoded fallback list. */
  const allTypes = leaveTypes;
  const selected = leaveType || allTypes[0] || '';

  /* Inclusive day count between the two selected dates (1 day when only the
     start date is picked). */
  const days =
    startDate && endDate ? Math.max(1, dayjs(endDate).diff(dayjs(startDate), 'day') + 1) : 1;

  /* ── "Leave balance" panel: the selected type's policy (allowed days +
     type-specific terms/notes) and the balance math for the dates chosen ── */
  const { data: balances = [] } = useGetLeaveBalanceQuery();
  const balanceRow = balances.find((b) => b.leaveType === selected);
  const allowedDays = LEAVE_TYPE_POLICY[selected]?.allowedDays ?? balanceRow?.total ?? 0;
  const balanceBefore = balanceRow?.available ?? 0;
  const enteredDays = selected && startDate ? days : 0;
  const balanceAfter = balanceBefore - enteredDays;
  const insufficient = enteredDays > 0 && balanceAfter < 0;
  const policyNotes = LEAVE_TYPE_POLICY[selected]?.notes ?? [
    'Contact your HR representative for the terms and conditions of this leave type.',
  ];

  /* Reset the transient search state when the dialog opens, mirroring the
     currently selected type in the input. Also pre-fill dates when opened
     from a calendar day hover. */
  useEffect(() => {
    if (open) {
      setTypeInput(selected);
      if (initialStartDate) setStartDate(initialStartDate);
      if (initialEndDate) setEndDate(initialEndDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const reset = () => {
    setLeaveType('');
    setTypeInput('');
    setTypeOptionsOpen(false);
    setStartDate('');
    setEndDate('');
    setReason('');
  };

  const filteredTypes = typeInput.trim()
    ? allTypes.filter((t) => t.toLowerCase().includes(typeInput.trim().toLowerCase()))
    : allTypes;

  const handleTypeSelect = (t: string) => {
    setLeaveType(t);
    setTypeInput(t);
    setTypeOptionsOpen(false);
  };

  const handleTypeClear = () => {
    setLeaveType('');
    setTypeInput('');
    setTypeOptionsOpen(true);
  };

  const handleClose = () => {
    reset();
    setLeaveTouched(false);
    setDateTouched(false);
    setReasonTouched(false);
    onClose();
  };

  const handleSubmit = async () => {
    setLeaveTouched(true);
    setDateTouched(true);
    setReasonTouched(true);
    if (!selected || !startDate || !reason.trim()) return;
    const body: ICreateLeaveRequestInput = {
      leaveType: selected,
      startDate,
      endDate: endDate || startDate,
      days,
      reason: reason.trim() || null,
    };
    try {
      await submit(body).unwrap();
      const applied: AppliedLeave = {
        leaveType: selected,
        startDate,
        endDate: endDate || startDate,
        days,
        reason: reason.trim() || null,
      };
      reset();
      onSuccess(applied);
    } catch {
      // API errors surface through the app-level notification handling.
    }
  };

  return (
    <ConfigFormDialog
      open={open}
      onClose={handleClose}
      onSubmit={handleSubmit}
      isEdit={false}
      icon={<EventBusyIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent={APPROVED_ESTIMATES_ACCENT}
      title='Time-Off'
      newTitle='Create Time-Off'
      subtitle='Submit a leave request for approval'
      submitLabel='Submit'
      submitDisabled={isLoading}
      maxWidth='sm'
    >
      {/* ── Leave balance: the selected type's terms + the before / entered
          / after math for the dates chosen ── */}
      {selected && (
        <Paper
          variant='outlined'
          sx={{
            position: 'relative',
            borderRadius: 1,
            p: 1.5,
            pl: 2,
            bgcolor: '#fff',
            border: '1px solid #e5e7eb',
            '&::before': {
              content: '""',
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 3,
              borderRadius: '6px 0 0 6px',
              backgroundColor: APPROVED_ESTIMATES_ACCENT,
            },
          }}
        >
          {/* header row: the type's title (with icon) on the left, its
             "days allowed" pill on the right */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              flexWrap: 'wrap',
              mb: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
              <Box
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: alpha(APPROVED_ESTIMATES_ACCENT, 0.1),
                  flexShrink: 0,
                }}
              >
                <EventBusyIcon sx={{ fontSize: 15, color: APPROVED_ESTIMATES_ACCENT }} />
              </Box>
              <Typography
                sx={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#1e293b',
                  whiteSpace: 'nowrap',
                }}
              >
                Leave balance — {selected}
              </Typography>
            </Box>
            <Typography
              sx={{
                fontSize: '0.7rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                borderRadius: 999,
                px: 1,
                py: 0.25,
                ...(allowedDays > 0
                  ? {
                      color: APPROVED_ESTIMATES_ACCENT,
                      backgroundColor: alpha(APPROVED_ESTIMATES_ACCENT, 0.1),
                    }
                  : {
                      color: '#64748b',
                      backgroundColor: '#f1f5f9',
                    }),
              }}
            >
              {allowedDays} {allowedDays === 1 ? 'day' : 'days'} allowed
            </Typography>
          </Box>

          {/* the three balance figures as stat tiles: white cards with a
             bold value and a small unit; the "after" tile turns red when
             the entered period overdraws the balance */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 1,
              mb: 1.5,
            }}
          >
            {(
              [
                { label: 'Balance before Time-off', value: `${balanceBefore}`, unit: 'days' },
                enteredDays
                  ? { label: 'Time-Off entered', value: `${enteredDays}`, unit: 'days' }
                  : { label: 'Time-Off entered', value: '—', unit: undefined },
                enteredDays
                  ? {
                      label: 'Balance after Time-off',
                      value: `${balanceAfter}`,
                      unit: 'days',
                      negative: balanceAfter < 0,
                    }
                  : { label: 'Balance after Time-off', value: '—', unit: undefined },
              ] as { label: string; value: string; unit?: string; negative?: boolean }[]
            ).map(({ label, value, unit, negative }) => (
              <Box
                key={label}
                sx={{
                  minWidth: 0,
                  backgroundColor: negative ? 'rgba(211,47,41,0.06)' : '#f8fafc',
                  border: `1px solid ${negative ? 'rgba(211,47,41,0.35)' : '#e5e7eb'}`,
                  borderRadius: 1,
                  px: 1.25,
                  py: 1,
                }}
              >
                <Typography
                  sx={{
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    color: 'text.secondary',
                    lineHeight: 1.35,
                    mb: 0.25,
                  }}
                >
                  {label}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: negative ? 'error.main' : 'text.primary',
                  }}
                >
                  {value}
                  {unit && (
                    <Typography
                      component='span'
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        color: 'text.secondary',
                        ml: 0.5,
                      }}
                    >
                      {unit}
                    </Typography>
                  )}
                </Typography>
              </Box>
            ))}
          </Box>

          {insufficient && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 0.75,
                backgroundColor: 'rgba(211,47,41,0.07)',
                border: '1px solid rgba(211,47,41,0.25)',
                borderRadius: 1,
                px: 1.25,
                py: 0.75,
                mb: 1.5,
              }}
            >
              <ErrorOutlineIcon sx={{ fontSize: 16, color: 'error.main', mt: 0.1 }} />
              <Typography sx={{ fontSize: '0.74rem', fontWeight: 600, color: 'error.main' }}>
                Exceeds available balance by {Math.abs(balanceAfter)}{' '}
                {Math.abs(balanceAfter) === 1 ? 'day' : 'days'} — manager approval will be required.
              </Typography>
            </Box>
          )}

          {/* terms & conditions: a nested card so they read as a distinct
             section, not a loose list under the numbers */}
          <Box
            sx={{
              backgroundColor: alpha(APPROVED_ESTIMATES_ACCENT, 0.04),
              border: `1px solid ${alpha(APPROVED_ESTIMATES_ACCENT, 0.14)}`,
              borderRadius: 1,
              p: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
              <InfoIcon sx={{ fontSize: 13, color: APPROVED_ESTIMATES_ACCENT }} />
              <Typography
                sx={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: APPROVED_ESTIMATES_ACCENT,
                }}
              >
                Terms &amp; conditions for {selected}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {policyNotes.map((note) => (
                <Box key={note} sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-start' }}>
                  <Typography
                    component='span'
                    sx={{
                      fontSize: '0.72rem',
                      color: APPROVED_ESTIMATES_ACCENT,
                      fontWeight: 700,
                      lineHeight: 1.4,
                    }}
                  >
                    &bull;
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>
                    {note}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Paper>
      )}

      {/* Leave type — required searchable field (same pattern as the
          Service Line / Application / Queue fields in the reference
          dialog). */}
      <Box sx={{ position: 'relative' }}>
        <TextField
          label='Leave type'
          placeholder='Search leave types...'
          value={typeInput}
          onChange={(e) => {
            setTypeInput(e.target.value);
            setTypeOptionsOpen(true);
          }}
          onFocus={() => setTypeOptionsOpen(true)}
          onBlur={() => {
            setTimeout(() => setTypeOptionsOpen(false), 200);
            setLeaveTouched(true);
          }}
          fullWidth
          size='small'
          required
          error={Boolean(reqError(leaveTouched, selected ? undefined : 'required'))}
          helperText={reqError(leaveTouched, selected ? undefined : 'required')}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position='end'>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {typeInput ? (
                      <ClearIcon
                        onClick={handleTypeClear}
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
        {typeOptionsOpen && filteredTypes.length > 0 && (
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
            <List dense disablePadding>
              {filteredTypes.map((t) => (
                <ListItem key={t} disablePadding>
                  <ListItemButton
                    onClick={() => handleTypeSelect(t)}
                    sx={{
                      py: 1,
                      px: 1.5,
                      '&:hover': { bgcolor: alpha(APPROVED_ESTIMATES_ACCENT, 0.08) },
                    }}
                  >
                    <ListItemText
                      primary={t}
                      primaryTypographyProps={{ fontSize: '0.84rem', noWrap: true }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Paper>
        )}
      </Box>

      {/* Dates — the same Configuration DatePickerField used across the
          Configuration form dialogs (one-day leave when the end is left
          blank). */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box onBlur={() => setDateTouched(true)} sx={{ borderRadius: 1 }}>
            <DatePickerField
              label='Start date'
              value={startDate}
              onChange={setStartDate}
              required
              error={Boolean(reqError(dateTouched, startDate ? undefined : 'required'))}
            />
            <Typography
              variant='caption'
              sx={{
                color: reqError(dateTouched, startDate ? undefined : 'required')
                  ? '#d32f2f'
                  : 'transparent',
                fontSize: '0.7rem',
                mt: 0.5,
                display: 'block',
                lineHeight: 1,
                height: 16,
              }}
            >
              {reqError(dateTouched, startDate ? undefined : 'required') || '\u00A0'}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <DatePickerField label='End date (optional)' value={endDate} onChange={setEndDate} />
        </Box>
      </Box>

      {/* Your wish / reason — the Configuration RichTextEditor */}
      <Box onBlur={() => setReasonTouched(true)} sx={{ borderRadius: 1 }}>
        <RichTextEditor
          value={{ segments: parseRichText(reason).segments }}
          onChange={(value) => setReason(serializeRichText(value.segments))}
          showFooterActions={false}
          title='Your wish / reason'
          required
          error={Boolean(reqError(reasonTouched, reason.trim() ? undefined : 'required'))}
        />
        <Typography
          variant='caption'
          sx={{
            color: reqError(reasonTouched, reason.trim() ? undefined : 'required')
              ? '#d32f2f'
              : 'text.secondary',
            fontSize: '0.7rem',
            mt: 0.5,
            display: 'block',
          }}
        >
          {reqError(reasonTouched, reason.trim() ? undefined : 'required') || 'Enter your reason for taking time-off'}
        </Typography>
      </Box>
    </ConfigFormDialog>
  );
};

export default CreateLeaveModal;
