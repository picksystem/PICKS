import { useMemo, useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  PageHeader,
  Tooltip,
  Button,
  Loader,
  Menu,
  MenuItem,
  Box as MuiBox,
} from '../../../components';
import { Stack } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CancelIcon from '@mui/icons-material/Cancel';
import { useNotification, useAppNavigation, useAppRole, useFieldError } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
import { useLazyGetTimesheetQuery, useGetLeaveBalanceQuery, useGetLeaveRequestsQuery, useCancelLeaveRequestMutation } from '@serviceops/services';
import type { ITimesheetDayKey, ITimesheetLine, ILeaveRequest } from '@serviceops/interfaces';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import {
  parseRichText,
  serializeRichText,
  RichTextEditor,
} from '../Configuration/shared/RichTextEditor';
import { STATUS_BY_MONTH } from '../TimesheetDashboard/data/timesheetDashboard.data';
import CreateLeaveModal from '../TimesheetDashboard/CreateLeaveModal';
import {
  apiWeekDayDate,
  apiWeekForDate,
  bandFridayFromBandStart,
  toIsoDate,
} from '../Timesheet/timesheetWeeks';
import { useStyles } from './styles';
import { SearchField } from '../Configuration/shared/SearchField';
import {
  buildCalendarWeek,
  buildCalendarMonthWeeks,
  buildCalendarYear,
  CALENDAR_VIEW_OPTIONS,
  FULL_DAY_STATUSES,
  KPI_STATUSES,
  MONTH_NAMES,
  STATUS_COLORS,
  STATUS_LABELS,
  WEEKDAY_NAMES,
} from './data/calendarDetails.data';
import { TODAY } from './data/today';
import { CalendarDetailViewMode, DayStatus, TimesheetDay } from './types/timesheetCalendar.types';
import dayjs from 'dayjs';

const TimesheetCalendar = () => {
  const { classes, cx } = useStyles();
  const notify = useNotification();
  const reqError = useFieldError();
  const { navigateToPath } = useAppNavigation();
  const { BasePath, UserPath } = constants;
  const appRole = useAppRole();
  const submitPath = BasePath.TIMESHEET_SUBMIT || BasePath.TIMESHEET;

  const [view, setView] = useState<CalendarDetailViewMode>('year');
  const [search, setSearch] = useState('');
  /* The focused week / month for the week and month views. */
  const [focus, setFocus] = useState({
    year: TODAY.year,
    monthIndex: TODAY.monthIndex,
    day: TODAY.day,
  });
  const [year, setYear] = useState(TODAY.year);

  const [triggerGetTimesheet] = useLazyGetTimesheetQuery();
  const [dayHours, setDayHours] = useState<Record<string, string[]>>({});
  const [dayStatuses, setDayStatuses] = useState<Record<string, DayStatus>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  /* Earliest editable date — timesheet data starts from October 2026. */
  const MIN_DATE_STR = '2026-10-01';

  useEffect(() => {
    const onFocus = () => setRefreshTick((t) => t + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  /* Fetch every week that touches the visible months. */
  useEffect(() => {
    const visibleMonths: { year: number; monthIndex: number }[] =
      view === 'year'
        ? Array.from({ length: 12 }, (_, m) => ({ year, monthIndex: m }))
        : [{ year: focus.year, monthIndex: focus.monthIndex }];

    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const needed = new Set<string>();

    visibleMonths.forEach(({ year: y, monthIndex: m }) => {
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const satIndex = (new Date(y, m, 1).getDay() + 1) % 7;
      const gridStartSat = new Date(y, m, 1 - satIndex);
      const numRows = Math.ceil((satIndex + daysInMonth) / 7);
      for (let r = 0; r < numRows; r++) {
        /* Each Saturday→Friday display row is driven by the single API week
           whose Monday falls in the row — the row's Sat/Sun cells read that
           week's saturday/sunday fields ("band owns its weekend", matching
           the submit page), so only that Monday is fetched. */
        const satDate = new Date(gridStartSat);
        satDate.setDate(satDate.getDate() + r * 7);
        const rowMonday = new Date(satDate);
        rowMonday.setDate(rowMonday.getDate() + 2); // row's Monday
        needed.add(iso(rowMonday));
      }
    });

    const fetchPromises: Promise<void>[] = [];
    needed.forEach((weekStart) => {
      fetchPromises.push(
        triggerGetTimesheet({ weekStart })
          .unwrap()
          .then((sheet: { status?: string; lines?: ITimesheetLine[] }) => {
            if (!sheet.lines || sheet.lines.length === 0) return;
            const hoursMap: Record<string, number> = {};
            const statusesMap: Record<string, DayStatus> = {};
            const sheetStatus = sheet.status || 'draft';
            const statusMap: Record<string, DayStatus> = {
              approved: 'approved',
              submitted: 'pending',
              pending: 'pending',
              draft: 'draft',
              open: 'draft',
              rejected: 'none',
            };
            const dayStatus = statusMap[sheetStatus] || 'draft';
            for (const line of sheet.lines) {
              const DAY_KEYS: ITimesheetDayKey[] = [
                'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
              ];
              for (let di = 0; di < DAY_KEYS.length; di++) {
                const h = line.dayValues[DAY_KEYS[di]];
                if (h && h > 0) {
                  /* monday…friday land on the week's own Mon–Fri; the week's
                     saturday/sunday hours — entered in the owning band's
                     Sat/Sun cells two days earlier — map back onto that
                     band's Sat/Sun (Monday − 2 / − 1). */
                  const key = apiWeekDayDate(weekStart, di);
                  hoursMap[key] = (hoursMap[key] || 0) + h;
                  statusesMap[key] = dayStatus;
                }
              }
            }
            setDayHours((prev) => {
              const next = { ...prev };
              for (const [key, total] of Object.entries(hoursMap)) {
                next[key] = [`${total.toFixed(2)}h`];
              }
              return next;
            });
            setDayStatuses((prev) => {
              const next = { ...prev };
              for (const [key, status] of Object.entries(statusesMap)) {
                next[key] = status;
              }
              return next;
            });
          })
          .catch(() => { /* leave hours empty on error */ }),
      );
    });
    return () => { /* no cleanup needed — RTK Query handles dedup */ };
  }, [view, year, focus.year, focus.monthIndex, refreshTick, triggerGetTimesheet]);

  /* ── Apply Leave modal state ── */
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [selectedLeaveDate, setSelectedLeaveDate] = useState('');
  /* ── Cancel time-off dialog state ── */
  const [cancelLeaveOpen, setCancelLeaveOpen] = useState(false);
  const [cancelLeaveId, setCancelLeaveId] = useState<string | null>(null);
  const [cancelLeaveReason, setCancelLeaveReason] = useState('');
  const [cancelLeaveTouched, setCancelLeaveTouched] = useState(false);
  const [isCancellingLeave, setIsCancellingLeave] = useState(false);
  const { data: leaveBalances = [] } = useGetLeaveBalanceQuery();
  const { data: leaveRequests = [] } = useGetLeaveRequestsQuery();
  const [cancelLeaveRequest, { isLoading: cancellingLeave }] = useCancelLeaveRequestMutation();

  const leaveAppliedDates = useMemo(() => {
    const set = new Set<string>();
    for (const req of leaveRequests) {
      if (req.status !== 'submitted' && req.status !== 'approved') continue;
      let cursor = dayjs(req.startDate);
      const end = req.endDate ? dayjs(req.endDate) : cursor;
      while (cursor.isSame(end, 'day') || cursor.isBefore(end, 'day')) {
        set.add(cursor.format('YYYY-MM-DD'));
        cursor = cursor.add(1, 'day');
      }
    }
    return set;
  }, [leaveRequests]);

  const getLeaveRequestForDate = (d: TimesheetDay): ILeaveRequest | undefined => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    if (!leaveAppliedDates.has(key)) return undefined;
    return leaveRequests.find(
      (r) =>
        (r.status === 'submitted' || r.status === 'approved') &&
        key >= r.startDate &&
        (r.endDate ? key <= r.endDate : key === r.startDate),
    );
  };

  const handleLeaveModalClose = () => {
    setLeaveModalOpen(false);
    setSelectedLeaveDate('');
  };

  const handleLeaveSuccess = () => {
    setLeaveModalOpen(false);
    setSelectedLeaveDate('');
    notify.success('Time-Off request submitted successfully');
    setRefreshTick((t) => t + 1);
  };

  const handleCancelLeave = () => {
    setCancelLeaveTouched(true);
    if (!cancelLeaveReason.trim()) return;
    if (!cancelLeaveId) return;
    setIsCancellingLeave(true);
    cancelLeaveRequest({ id: cancelLeaveId, reason: cancelLeaveReason.trim() })
      .unwrap()
      .then(() => {
        setCancelLeaveOpen(false);
        setCancelLeaveId(null);
        setCancelLeaveReason('');
        setRefreshTick((t) => t + 1);
        notify.success('Time-Off request cancelled');
      })
      .catch(() => notify.error('Could not cancel the time-off request'))
      .finally(() => setIsCancellingLeave(false));
  };

  const openCancelLeave = (requestId: string) => {
    setCancelLeaveId(requestId);
    setCancelLeaveReason('');
    setCancelLeaveTouched(false);
    setCancelLeaveOpen(true);
  };

  const openLeaveModal = (d: TimesheetDay) => {
    const dateStr = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    setSelectedLeaveDate(dateStr);
    setLeaveModalOpen(true);
  };

  /* ── Day popup menu state ── */
  const [menu, setMenu] = useState<{
    anchorEl: HTMLElement | null;
    day: number;
    open: boolean;
    side: 'left' | 'right';
    week?: TimesheetDay[];
  }>({ anchorEl: null, day: 0, open: false, side: 'left' });

  const closeDayMenu = () => setMenu((m) => ({ ...m, open: false, anchorEl: null }));

  const openDayMenu = (
    event: React.MouseEvent<HTMLElement>,
    day: TimesheetDay,
    side: 'left' | 'right' = 'left',
    week?: TimesheetDay[],
  ) => {
    setMenu({ anchorEl: event.currentTarget, day: day.day, open: true, side, week });
  };

  const weekUrlFor = (d: Date): string => {
    const { bandStart } = apiWeekForDate(d);
    return `${submitPath}?weekStart=${bandStart}&weekEnd=${bandFridayFromBandStart(bandStart)}`;
  };

  const isWeekBeforeMin = (week: TimesheetDay[]): boolean => {
    if (!week || week.length === 0) return true;
    const d = new Date(week[0].year, week[0].monthIndex, week[0].day);
    const satStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return satStr < MIN_DATE_STR;
  };

  const handleEditView = () => {
    closeDayMenu();
    const clicked =
      menu.week && menu.week.length > 0
        ? menu.week.find((d) => d.day === menu.day) || menu.week[0]
        : undefined;
    const date = clicked ? new Date(clicked.year, clicked.monthIndex, clicked.day) : new Date();
    navigateToPath(weekUrlFor(date));
  };

  const handleCopyFromPrevWeek = () => {
    closeDayMenu();
    notify.success(`Entries for ${menu.day} copied from previous week`);
  };

  const handleApplyTimeOff = () => {
    closeDayMenu();
    navigateToPath(`${BasePath.LEAVE}`);
  };

  const handleOpenCancelLeaveFromMenu = (request: ILeaveRequest) => {
    closeDayMenu();
    openCancelLeave(request.id);
  };

  const handleOnBehalfOf = () => {
    closeDayMenu();
    const clicked =
      menu.week && menu.week.length > 0
        ? menu.week.find((d) => d.day === menu.day) || menu.week[0]
        : undefined;
    const date = clicked ? new Date(clicked.year, clicked.monthIndex, clicked.day) : new Date();
    navigateToPath(weekUrlFor(date));
  };

  const handleAddWeekEntry = (week: TimesheetDay[]) => {
    const bandStart = toIsoDate(new Date(week[0].year, week[0].monthIndex, week[0].day));
    navigateToPath(
      `${submitPath}?weekStart=${bandStart}&weekEnd=${bandFridayFromBandStart(bandStart)}`,
    );
  };

  /* Shared day look */
  const isToday = (d: TimesheetDay) => {
    const now = new Date();
    return (
      d.inMonth &&
      d.day === now.getDate() &&
      d.monthIndex === now.getMonth() &&
      d.year === now.getFullYear()
    );
  };

  const getDayTimes = (d: TimesheetDay): string[] => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    return dayHours[key] || [];
  };

  const getDayStatus = (d: TimesheetDay): DayStatus => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    return dayStatuses[key] || d.status;
  };

  /* ── Period stepping ── */
  const stepPeriod = (direction: -1 | 1) => {
    if (view === 'week') {
      const next = new Date(focus.year, focus.monthIndex, focus.day + direction * 7);
      setFocus({
        year: next.getFullYear(),
        monthIndex: next.getMonth(),
        day: next.getDate(),
      });
      return;
    }
    if (view === 'month') {
      const nextMonth = focus.monthIndex + direction;
      setFocus((prev) => ({
        ...prev,
        year: prev.year + (nextMonth > 11 ? 1 : nextMonth < 0 ? -1 : 0),
        monthIndex: (nextMonth + 12) % 12,
      }));
      return;
    }
    setYear((y) => y + direction);
  };

  /* The eye button opens the full-year Calendar Details page. */
  const openCalendarPage = () => navigateToPath(BasePath.TIMESHEET_CALENDAR);

  /* Month navigation guards. */
  const isAtMinYear = year <= 2026;
  const isAtMinMonth = focus.year < 2026 || (focus.year === 2026 && focus.monthIndex <= 9);

  const periodLabel = useMemo(() => {
    const weekDaysLocal = buildCalendarWeek(focus.year, focus.monthIndex, focus.day, STATUS_BY_MONTH);
    return view === 'year'
      ? `${year} Calendar`
      : view === 'month'
        ? `${MONTH_NAMES[focus.monthIndex]} ${focus.year}`
        : (() => {
            const first = weekDaysLocal[0];
            const last = weekDaysLocal[6];
            const sameMonth = first.monthIndex === last.monthIndex && first.year === last.year;
            return sameMonth
              ? `${first.day}–${last.day} ${MONTH_NAMES[last.monthIndex]} ${last.year}`
              : `${first.day} ${MONTH_NAMES[first.monthIndex].slice(0, 3)} – ${last.day} ${MONTH_NAMES[last.monthIndex].slice(0, 3)} ${last.year}`;
          })();
  }, [view, year, focus.year, focus.monthIndex, focus.day]);

  /* ── Data computations ── */
  const months = useMemo(() => buildCalendarYear(year, STATUS_BY_MONTH), [year]);

  const monthWeeks = useMemo(
    () => buildCalendarMonthWeeks(focus.year, focus.monthIndex, STATUS_BY_MONTH),
    [focus.year, focus.monthIndex],
  );

  const yearMonths = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => ({
        monthIndex: m,
        weeks: buildCalendarMonthWeeks(year, m, STATUS_BY_MONTH),
      })),
    [year],
  );

  const weekDays = useMemo(
    () => buildCalendarWeek(focus.year, focus.monthIndex, focus.day, STATUS_BY_MONTH),
    [focus.year, focus.monthIndex, focus.day],
  );

  const yearTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    let entries = 0;
    months.forEach((m) => {
      entries += m.entryCount;
      Object.entries(m.statusCounts).forEach(([status, count]) => {
        totals[status] = (totals[status] ?? 0) + (count ?? 0);
      });
    });
    return { entries, totals };
  }, [months]);

  /* ── Day cell rendering (matches dashboard exactly) ── */
  const renderDayCell = (d: TimesheetDay, idx: number, week?: TimesheetDay[]) => {
    const isOutside = !d.inMonth;
    const status = getDayStatus(d);
    const onLeave = !isOutside && !!getLeaveRequestForDate(d);
    const dayTimes = getDayTimes(d);
    const hasTimesheetHours = dayTimes.length > 0;
    const canApplyLeave = !isOutside && !onLeave && !hasTimesheetHours;

    const statusClass =
      status === 'missed'
        ? classes.dayBorderBottomMissed
        : status === 'draft'
          ? classes.dayBorderBottomDraft
          : status === 'pending'
            ? classes.dayBorderBottomPending
            : status === 'approved'
              ? classes.dayBorderBottomApproved
              : '';
    const fullDay = FULL_DAY_STATUSES[status];
    const bgClass = isToday(d) ? classes.todayBg : '';

    const cellContent = (
      <MuiBox
        key={`${d.year}-${d.monthIndex}-${d.day}-${idx}`}
        className={cx(classes.dayCell, statusClass, bgClass)}
        sx={{
          cursor: canApplyLeave ? 'pointer' : 'default',
          position: 'relative',
          ...(fullDay ? { backgroundColor: `${STATUS_COLORS[status]}1f` } : null),
        }}
        onClick={canApplyLeave ? () => openLeaveModal(d) : undefined}
      >
        <Typography
          variant='body2'
          className={cx(
            classes.dayNumber,
            isOutside && classes.dayNumberOutside,
            isToday(d) && classes.dayNumberToday,
          )}
        >
          {d.day}
        </Typography>

        {dayTimes.length > 0 && (
          <MuiBox className={classes.dayTimes}>
            {dayTimes.map((t, i) => (
              <Typography key={i} className={classes.dayTime}>
                {t}
              </Typography>
            ))}
          </MuiBox>
        )}

        {/* today grey marker line */}
        {isToday(d) && !fullDay && <MuiBox className={classes.todayMarkerLine} />}
      </MuiBox>
    );

    if (!canApplyLeave) return cellContent;

    return (
      <Tooltip
        title='click and Apply for leave'
        placement='top'
        arrow
        enterDelay={200}
        leaveDelay={100}
      >
        <Box sx={{ display: 'inline-block', cursor: 'pointer' }}>{cellContent}</Box>
      </Tooltip>
    );
  };

  /* ── Calendar week row ── */
  const renderWeekRow = (week: TimesheetDay[], keyPrefix: string) => {
    const inMonthDays = week.filter((d) => d.inMonth);
    const disabled = isWeekBeforeMin(week);
    return (
      <MuiBox
        key={`${keyPrefix}-w${week[0]?.year}-${week[0]?.monthIndex}-${week[0]?.day}`}
        className={classes.calendarWeek}
      >
        {week.map((d, i) => renderDayCell(d, i, week))}
        <MuiBox
          className={cx(classes.weekMarkColumn, disabled && classes.weekMarkFaded)}
          sx={{ cursor: disabled ? 'default' : 'pointer' }}
        >
          <Tooltip
            title={
              disabled
                ? 'No entries available before October 2026'
                : 'Click and view the week options'
            }
            placement='right'
            arrow
          >
            <MuiBox
              className={classes.weekMark}
              onClick={
                disabled
                  ? undefined
                  : (e: React.MouseEvent<HTMLElement>) => openDayMenu(e, inMonthDays[0] || week[0], 'right', week)
              }
            >
              <EditIcon sx={{ fontSize: 16, color: disabled ? '#cbd5e1' : STATUS_COLORS.draft }} />
            </MuiBox>
          </Tooltip>
          <Tooltip
            title={
              disabled
                ? 'No entries available before October 2026'
                : "Edit/View this week's timesheet entry"
            }
            placement='right'
            arrow
          >
            <MuiBox
              className={classes.weekMark}
              onClick={disabled ? undefined : () => handleAddWeekEntry(week)}
            >
              <AddIcon sx={{ fontSize: 16, color: disabled ? '#cbd5e1' : STATUS_COLORS.draft }} />
            </MuiBox>
          </Tooltip>
        </MuiBox>
      </MuiBox>
    );
  };

  /* ── Month view ── */
  const renderMonthView = () => (
    <MuiBox className={classes.calendarGrid}>
      <MuiBox className={classes.gridRow}>
        {WEEKDAY_NAMES.map((wd) => (
          <MuiBox key={wd} className={classes.weekdayCell}>
            {wd}
          </MuiBox>
        ))}
        <MuiBox className={classes.weekMarkSpacer} />
      </MuiBox>
      {monthWeeks.map((w, wi) => renderWeekRow(w, `mv-${focus.year}-${focus.monthIndex}-${wi}`))}
    </MuiBox>
  );

  /* ── Year view: 12 mini-month calendars, 2-per-row ── */
  const renderYearView = () => (
    <MuiBox className={classes.yearGrid}>
      {yearMonths.map(({ monthIndex, weeks }) => (
        <MuiBox key={`ym-${year}-${monthIndex}`} className={classes.monthCard}>
          <MuiBox className={classes.monthCardHeader}>
            <Typography className={classes.monthCardTitle}>{`${MONTH_NAMES[monthIndex]} ${year}`}</Typography>
          </MuiBox>
          <MuiBox className={classes.weekdayRow}>
            {WEEKDAY_NAMES.map((wd) => (
              <MuiBox key={wd} className={classes.weekdayCell}>
                {wd}
              </MuiBox>
            ))}
          </MuiBox>
          {weeks.map((w, wi) => renderWeekRow(w, `ym-${year}-${monthIndex}-${wi}`))}
        </MuiBox>
      ))}
    </MuiBox>
  );

  /* ── Week view: single week row ── */
  const renderWeekView = () => {
    const week = weekDays.map((d) => ({ ...d, times: d.times ?? [] }));
    return (
      <MuiBox className={classes.calendarGrid}>
        <MuiBox className={classes.gridRow}>
          {WEEKDAY_NAMES.map((wd) => (
            <MuiBox key={wd} className={classes.weekdayCell}>
              {wd}
            </MuiBox>
          ))}
          <MuiBox className={classes.weekMarkSpacer} />
        </MuiBox>
        {renderWeekRow(week, `wk-${focus.year}-${focus.monthIndex}-${focus.day}`)}
      </MuiBox>
    );
  };

  /* The label shown in the header badge */
  const viewLabel = view === 'week' ? 'Week' : view === 'month' ? 'Month' : 'Year';

  return (
    <Box className={classes.container}>
      {Object.keys(dayHours).length === 0 && <Loader text='Fetching timesheet status...' />}

      <PageHeader
        title='Calendar Details'
        description='The full timesheet calendar — every entry, holiday and missed day at a glance.'
        className={classes.pageHeader}
      />

      {/* ── Toolbar area: two rows ── */}
      <MuiBox className={classes.toolbarArea}>
        {/* Back button, top-right */}
        <MuiBox className={classes.toolbarTopRight}>
          <Button
            size='small'
            variant='outlined'
            startIcon={<NavigateBeforeIcon sx={{ fontSize: 16 }} />}
            label='Back'
            onClick={() => navigateToPath(BasePath.TIMESHEET)}
          />
        </MuiBox>

        <MuiBox className={classes.toolbarBottom}>
          {/* period stepper on the left */}
          <MuiBox className={classes.periodStepper}>
            <Tooltip title={`Previous ${view}`} arrow>
              <span>
                <IconButton
                  className={classes.navButton}
                  aria-label={`Previous ${view}`}
                  onClick={() => stepPeriod(-1)}
                  disabled={view === 'year' && isAtMinYear}
                >
                  <NavigateBeforeIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </span>
            </Tooltip>
            <Typography className={classes.periodLabel}>{periodLabel}</Typography>
            <Tooltip title={`Next ${view}`} arrow>
              <IconButton
                className={classes.navButton}
                aria-label={`Next ${view}`}
                onClick={() => stepPeriod(1)}
              >
                <NavigateNextIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </MuiBox>

          <MuiBox sx={{ flex: 1 }} />

          {/* search + view tabs grouped on the right */}
          <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <MuiBox className={classes.viewTabs} role='tablist' aria-label='Calendar view'>
              {CALENDAR_VIEW_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  role='tab'
                  aria-selected={view === opt.value}
                  className={cx(classes.viewTab, view === opt.value && classes.viewTabActive)}
                  onClick={() => setView(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </MuiBox>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder='Search day, month or status'
              width={220}
            />
          </MuiBox>
        </MuiBox>
      </MuiBox>

      {/* ── KPI strip ── */}
      <MuiBox className={classes.kpisGrid}>
        <MuiBox className={classes.kpiCard}>
          <span className={classes.kpiAccent} style={{ backgroundColor: '#1e2a5e' }} aria-hidden='true' />
          <MuiBox className={classes.kpiHeader}>
            <Typography className={classes.kpiLabel}>Entries in {year}</Typography>
          </MuiBox>
          <Typography className={classes.kpiValue}>{yearTotals.entries}</Typography>
        </MuiBox>
        {KPI_STATUSES.map((status) => {
          const count = yearTotals.totals[status] ?? 0;
          return (
            <MuiBox key={status} className={classes.kpiCard}>
              <span
                className={classes.kpiAccent}
                style={{ backgroundColor: STATUS_COLORS[status] }}
                aria-hidden='true'
              />
              <MuiBox className={classes.kpiHeader}>
                <span
                  className={classes.legendLine}
                  style={{ backgroundColor: STATUS_COLORS[status] }}
                />
                <Typography className={classes.kpiLabel}>{STATUS_LABELS[status]}</Typography>
              </MuiBox>
              <Typography className={classes.kpiValue}>{count}</Typography>
            </MuiBox>
          );
        })}
      </MuiBox>

      {/* ── Calendar card with header bar ── */}
      <MuiBox className={classes.card}>
        <MuiBox className={classes.calendarHeaderBar}>
          {/* left: view badge */}
          <MuiBox className={classes.headerStart}>
            <MuiBox className={classes.viewBadge}>
              <CalendarMonthOutlinedIcon className={classes.viewBadgeIcon} />
              <span>{viewLabel}</span>
            </MuiBox>
          </MuiBox>

          {/* centre: prev / label / next nav buttons */}
          <MuiBox className={classes.headerCenter}>
            <Stack className={classes.calendarHeader} direction='row' spacing={1.5} alignItems='center'>
              <Tooltip
                title={
                  view === 'year'
                    ? 'Cannot go before 2026'
                    : view === 'month'
                      ? isAtMinMonth
                        ? 'Cannot go before October 2026'
                        : 'Previous month'
                      : 'Previous week'
                }
                arrow
              >
                <span>
                  <IconButton
                    className={classes.navButton}
                    onClick={() => stepPeriod(-1)}
                    disabled={view === 'year' ? isAtMinYear : view === 'month' ? isAtMinMonth : false}
                  >
                    <NavigateBeforeIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </span>
              </Tooltip>
              <Typography className={classes.monthLabel}>{periodLabel}</Typography>
              <Tooltip title={`Next ${view}`} arrow>
                <IconButton className={classes.navButton} onClick={() => stepPeriod(1)}>
                  <NavigateNextIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </Stack>
          </MuiBox>

          {/* right: caption + eye button */}
          <MuiBox className={classes.headerEnd}>
            <MuiBox className={classes.viewSwitcherLabel}>Calendar view page</MuiBox>
            <Tooltip title='Open the full-year calendar page' arrow>
              <IconButton
                size='small'
                aria-label='Open the full-year calendar page'
                className={classes.viewSwitcherButton}
                onClick={openCalendarPage}
              >
                <OpenInNewIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
          </MuiBox>
        </MuiBox>

        {view === 'week' ? renderWeekView() : view === 'month' ? renderMonthView() : renderYearView()}

        {/* ── Legend ── */}
        <MuiBox className={classes.legend}>
          <MuiBox className={classes.legendItem}>
            <span className={classes.legendLine} style={{ backgroundColor: '#94a3b8' }} />
            Today
          </MuiBox>
          {[
            { label: 'Draft', color: STATUS_COLORS.draft },
            { label: 'Pending for Approval', color: STATUS_COLORS.pending },
            { label: 'Approved', color: STATUS_COLORS.approved },
            { label: 'Missed Entry', color: STATUS_COLORS.missed },
          ].map(({ label, color }) => (
            <MuiBox key={label} className={classes.legendItem}>
              <span className={classes.legendLine} style={{ backgroundColor: color }} />
              {label}
            </MuiBox>
          ))}
          {[
            { label: 'PTO', color: STATUS_COLORS.pto },
            { label: 'Public Holiday', color: STATUS_COLORS.holiday },
          ].map(({ label, color }) => (
            <MuiBox key={label} className={classes.legendItem}>
              <span className={classes.legendLine} style={{ backgroundColor: color }} />
              {label}
            </MuiBox>
          ))}
        </MuiBox>
      </MuiBox>

      {/* ── Apply Leave modal ── */}
      <CreateLeaveModal
        open={leaveModalOpen}
        onClose={handleLeaveModalClose}
        onSuccess={handleLeaveSuccess}
        leaveTypes={leaveBalances.map((b) => b.leaveType)}
        initialStartDate={selectedLeaveDate}
        initialEndDate={selectedLeaveDate}
      />

      {/* ── Cancel time-off dialog (ConfigFormDialog + RichTextEditor) ── */}
      <ConfigFormDialog
        open={cancelLeaveOpen}
        onClose={() => !isCancellingLeave && setCancelLeaveOpen(false)}
        onSubmit={handleCancelLeave}
        isEdit={false}
        icon={<CancelIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#dc2626'
        title='Time-Off'
        newTitle='Cancel Time-Off'
        subtitle='Provide a reason for cancelling this time-off request'
        submitLabel='Cancel Time-Off'
        submitColor='#dc2626'
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <Box onBlur={() => setCancelLeaveTouched(true)} sx={{ borderRadius: 1 }}>
            <RichTextEditor
              value={{ segments: parseRichText(cancelLeaveReason).segments }}
              onChange={(value) => setCancelLeaveReason(serializeRichText(value.segments))}
              showFooterActions={false}
              title='Cancellation Reason'
              required
              error={Boolean(reqError(cancelLeaveTouched, cancelLeaveReason.trim() ? undefined : 'required'))}
            />
            <Typography
              variant='caption'
              sx={{
                color: reqError(cancelLeaveTouched, cancelLeaveReason.trim() ? undefined : 'required')
                  ? '#d32f2f'
                  : 'text.secondary',
                fontSize: '0.7rem',
                mt: 0.5,
                display: 'block',
              }}
            >
              {reqError(cancelLeaveTouched, cancelLeaveReason.trim() ? undefined : 'required') || 'Please provide a reason for cancelling this time-off request'}
            </Typography>
          </Box>
        </Box>
      </ConfigFormDialog>

      {/* ── Day edit/view popup ── */}
      <Menu
        anchorEl={menu.anchorEl}
        open={menu.open}
        onClose={closeDayMenu}
        className={classes.dayMenu}
        anchorOrigin={
          menu.side === 'right'
            ? { vertical: 'center', horizontal: 'right' }
            : { vertical: 'bottom', horizontal: 'right' }
        }
        transformOrigin={
          menu.side === 'right'
            ? { vertical: 'center', horizontal: 'left' }
            : { vertical: 'top', horizontal: 'right' }
        }
      >
        <MenuItem onClick={() => menu.week && handleAddWeekEntry(menu.week)} className={classes.dayMenuItem}>
          Copy from favourites
        </MenuItem>
        {(() => {
          const clickedDay =
            menu.week && menu.week.length > 0
              ? menu.week.find((d) => d.day === menu.day) || menu.week[0]
              : undefined;
          const leaveReq = clickedDay ? getLeaveRequestForDate(clickedDay) : undefined;
          return leaveReq && (leaveReq.status === 'submitted' || leaveReq.status === 'approved') ? (
            <MenuItem
              onClick={() => handleOpenCancelLeaveFromMenu(leaveReq)}
              className={classes.dayMenuItem}
            >
              Cancel Time-Off
            </MenuItem>
          ) : null;
        })()}
        <MenuItem onClick={handleApplyTimeOff} className={classes.dayMenuItem}>
          Apply Time Off
        </MenuItem>
        <MenuItem onClick={handleOnBehalfOf} className={classes.dayMenuItem}>
          Enter Timesheet on Behalf of a Colleague
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default TimesheetCalendar;
