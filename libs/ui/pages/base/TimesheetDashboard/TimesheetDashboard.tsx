import { useMemo, useState, useEffect, useCallback } from 'react';
import { Box, Typography, IconButton, PageHeader, Tooltip, Loader } from '../../../components';
import { Menu, MenuItem, Stack, Box as MuiBox } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNotification, useAppNavigation } from '@serviceops/hooks';
import { useAppRole } from '@serviceops/theme';
import { constants } from '@serviceops/utils';
import { useStyles } from './styles';
import { DayMenu, DayStatus, TimesheetDay } from './types/timesheetDashboard.types';
import {
  approvalItems,
  buildMonthDays,
  DEFAULT_VIEW_DATE,
  events,
  holidays,
  MONTH_NAMES,
  STATUS_BY_MONTH,
} from './data/timesheetDashboard.data';
import { buildMyActionItems } from './data/myActionItems';
import dayjs from 'dayjs';
import CreateLeaveModal from './CreateLeaveModal';
import {
  addDaysIso,
  apiWeekDayDate,
  apiWeekForDate,
  bandFridayFromBandStart,
  toIsoDate,
} from '../Timesheet/timesheetWeeks';
import {
  useGetLeaveBalanceQuery,
  useGetLeaveRequestsQuery,
  useGetMissedTimesheetEntriesQuery,
  useGetTimesheetApprovalHistoryQuery,
  useLazyGetTimesheetQuery,
} from '@serviceops/services';
import type { ITimesheetDayKey, ITimesheetLine } from '@serviceops/interfaces';

/* Status → colour mapping for the holidays/PTO list items. */
const LEAVE_STATUS_COLORS: Record<string, string> = {
  public: '#7c3aed',
  approved: '#008a00',
  submitted: '#d97706',
};

/* Leave requests that count as "applied": pending approval ('submitted') or
   already 'approved'. Cancelled and rejected requests are not leaves the user
   is taking, so they are left out of the PTO list and day availability. */
const APPLIED_LEAVE_STATUSES: ReadonlySet<string> = new Set(['submitted', 'approved']);

/* Saturday-first column order (weekend leads, weekdays follow), matching the
   calendar reference: Sat, Sun, Mon, Tue, Wed, Thu, Fri. */
const WEEKDAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/* Colour rule for the calendar:
 * - timesheet days (draft / pending / approved / missed) draw a line-level
 *   colour under the day
 * - PTO and public holidays paint the FULL day
 * - a rejected leave application reverts to the colourless "no entry" state
 */
const STATUS_COLORS: Record<string, string> = {
  draft: '#2563eb',
  pending: '#d97706',
  approved: '#008a00',
  missed: '#d32029',
  pto: '#008a00',
  holiday: '#7c3aed',
  rejected: '#e2e8f0',
  none: '#e2e8f0',
};

/** Statuses that paint the whole day instead of the underline. */
const FULL_DAY_STATUSES: Record<string, boolean> = { pto: true, holiday: true };

/** The month the card shows; the arrows step it. */
interface ViewDate {
  year: number;
  monthIndex: number;
  day: number;
}

const TimesheetDashboard = () => {
  const { classes, cx } = useStyles();
  const notify = useNotification();
  const { navigateToPath } = useAppNavigation();

  const { BasePath, UserPath } = constants;
  const appRole = useAppRole();
  const submitPath = BasePath.TIMESHEET_SUBMIT || BasePath.TIMESHEET;

  const [viewDate, setViewDate] = useState<ViewDate>(DEFAULT_VIEW_DATE);

  const [triggerGetTimesheet] = useLazyGetTimesheetQuery();

  /* per-day hours keyed by "YYYY-MM-DD" — populated from the API.
     Days with no hours render with no time labels (empty by default). */
  const [dayHours, setDayHours] = useState<Record<string, string[]>>({});

  /* per-day statuses keyed by "YYYY-MM-DD" — derived from the API sheet
     status when hours exist on that day, 'none' otherwise. */
  const [dayStatuses, setDayStatuses] = useState<Record<string, DayStatus>>({});

  /* Tracks in-flight API calls for the calendar. When > 0, a full-screen
     Loader is shown so the user knows statuses are being fetched. */
  const [fetchCount, setFetchCount] = useState(0);

  /* Earliest editable date — timesheet data starts from October 2026. */
  const MIN_DATE_STR = '2026-10-01';

  /* Refetch trigger — incremented on window focus so returning from the
     submit page refreshes the calendar with the latest timesheet status. */
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onFocus = () => setRefreshTick((t) => t + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  /* Fetch every week that touches the displayed month so the calendar shows
     real hours when the API has data. Re-fires on month change AND when
     the window regains focus (e.g. after submitting a timesheet). */
  useEffect(() => {
    const { year } = viewDate;
    const { monthIndex } = viewDate;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const firstDay = new Date(year, monthIndex, 1);
    /* Saturday-first grid: the Saturday of the row containing the 1st, and
       how many whole Saturday-anchored rows the month spans. */
    const satIndex = (firstDay.getDay() + 1) % 7; // 0 = Saturday
    const gridStartSat = new Date(year, monthIndex, 1 - satIndex);
    const numRows = Math.ceil((satIndex + daysInMonth) / 7);

    /* Each Saturday→Friday display row is driven by ONE API week — the week
       whose Monday falls in that row. The row's Sat/Sun cells read that same
       week's saturday/sunday fields (the "band owns its weekend" rule the
       submit page's Sat/Sun columns follow), so only the row's own Monday
       needs fetching — no previous-week request. */
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const needed = new Set<string>();
    for (let r = 0; r < numRows; r++) {
      const satDate = new Date(gridStartSat);
      satDate.setDate(satDate.getDate() + r * 7);
      const rowMonday = new Date(satDate);
      rowMonday.setDate(rowMonday.getDate() + 2); // row's Monday
      needed.add(iso(rowMonday));
    }

    const fetchPromises: Promise<void>[] = [];
    needed.forEach((weekStart) => {
      setFetchCount((c) => c + 1);
      fetchPromises.push(
        triggerGetTimesheet({ weekStart })
          .unwrap()
          .then((sheet: { status?: string; lines?: ITimesheetLine[] }) => {
            if (!sheet.lines || sheet.lines.length === 0) return;
            const hoursMap: Record<string, number> = {};
            const statusesMap: Record<string, DayStatus> = {};
            /* Derive the day status from the sheet's overall status. */
            const sheetStatus = sheet.status || 'draft';
            /* Map API sheet status to calendar DayStatus. */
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
                'monday',
                'tuesday',
                'wednesday',
                'thursday',
                'friday',
                'saturday',
                'sunday',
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
          .catch(() => {
            /* leave hours empty on error */
          })
          .finally(() => {
            setFetchCount((c) => c - 1);
          }),
      );
    });
    return () => {
      // no cleanup needed — RTK Query handles dedup
    };
  }, [viewDate.year, viewDate.monthIndex, refreshTick, triggerGetTimesheet]);

  const approvalsBase =
    appRole === 'user' ? UserPath.TIMESHEET_APPROVALS : BasePath.TIMESHEET_APPROVALS;
  const openApprovalTab = (type?: string) =>
    navigateToPath(type ? `${approvalsBase}?type=${type}` : approvalsBase);

  const [menu, setMenu] = useState<DayMenu>({
    anchorEl: null,
    day: 0,
    open: false,
    side: 'left',
  });

  /* ── Apply Leave modal state ── */
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [selectedLeaveDate, setSelectedLeaveDate] = useState('');
  const { data: leaveBalances = [] } = useGetLeaveBalanceQuery();
  const { data: leaveRequests = [] } = useGetLeaveRequestsQuery();

  /* Missed-timesheet ranges (weeks with no hours up to today) — the live
     replacement for the old hardcoded "Missed Timesheet Entry" row. Provides
     the 'Timesheet' tag, so saving/submitting a sheet (which invalidates it)
     refreshes this list automatically; focus refetch catches the return from
     the submit page as well. */
  const { data: missedEntries = [], error: missedEntriesError } = useGetMissedTimesheetEntriesQuery(
    undefined,
    {
      refetchOnFocus: true,
      refetchOnReconnect: true,
    },
  );

  const leavePageTo = appRole === 'user' ? UserPath.LEAVE : BasePath.LEAVE;

  /* Open the submit page on the first week of a missed range. The page takes
     the display band (?weekStart=<Sat>&weekEnd=<Fri>), so convert the range's
     Monday start into its Saturday–Friday band. */
  const openMissedWeek = useCallback(
    (weekStart: string) => {
      const bandStart = addDaysIso(weekStart, -2);
      navigateToPath(
        `${submitPath}?weekStart=${bandStart}&weekEnd=${bandFridayFromBandStart(bandStart)}`,
      );
    },
    [navigateToPath, submitPath],
  );

  const openLeavePage = useCallback(
    () => navigateToPath(leavePageTo),
    [navigateToPath, leavePageTo],
  );

  /* My Action rows, built from live data — missed weeks + rejected leave. */
  const myActionItems = useMemo(
    () =>
      buildMyActionItems({
        missedEntries,
        leaveRequests,
        onOpenWeek: openMissedWeek,
        onOpenLeave: openLeavePage,
      }),
    [missedEntries, leaveRequests, openMissedWeek, openLeavePage],
  );

  /* My Approvals badges: the Timesheet row tracks the LIVE pending queue
     (submitted/pending sheets awaiting a decision — the same rows the
     approvals table renders). The other types have no backend yet, so they
     stay at their true zero. The static demo count is used only as a
     fallback before the live data resolves. */
  const { data: approvalHistory = [] } = useGetTimesheetApprovalHistoryQuery(undefined, {
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const pendingTimesheetCount = approvalHistory.filter(
    (item) => item.status === 'submitted' || item.status === 'pending',
  ).length;
  const approvalRows = useMemo(
    () =>
      approvalItems.map((item) =>
        item.approvalType === 'timesheet' ? { ...item, count: pendingTimesheetCount } : item,
      ),
    [pendingTimesheetCount],
  );

  /* The set of "YYYY-MM-DD" dates that already carry a submitted or approved
     leave request. Days in this set must not offer "Apply for leave" again
     (no tooltip, no dialog) — they are already on leave. */
  const leaveAppliedDates = useMemo(() => {
    const set = new Set<string>();
    for (const req of leaveRequests) {
      if (!APPLIED_LEAVE_STATUSES.has(req.status)) continue;
      /* Cover every calendar day from the request's start through its end.
         The dates are plain "YYYY-MM-DD" calendar strings, so parse with
         dayjs to iterate the calendar dates without UTC offset shifts. */
      let cursor = dayjs(req.startDate);
      const end = req.endDate ? dayjs(req.endDate) : cursor;
      while (cursor.isSame(end, 'day') || cursor.isBefore(end, 'day')) {
        set.add(cursor.format('YYYY-MM-DD'));
        cursor = cursor.add(1, 'day');
      }
    }
    return set;
  }, [leaveRequests]);

  const hasLeaveApplied = (d: TimesheetDay): boolean => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    return leaveAppliedDates.has(key);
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

  const monthDays = useMemo(
    () => buildMonthDays(viewDate.year, viewDate.monthIndex, STATUS_BY_MONTH),
    [viewDate.year, viewDate.monthIndex],
  );

  /* The eye button opens the full-year Calendar Details page — no in-card
     view switching; this card stays on its month view. */
  const openCalendarPage = () => navigateToPath(BasePath.TIMESHEET_CALENDAR);

  /* Month navigation: the arrows step the focused month. */
  const stepPeriod = (direction: -1 | 1) => {
    const nextMonth = viewDate.monthIndex + direction;
    setViewDate((prev) => ({
      ...prev,
      year: prev.year + (nextMonth > 11 ? 1 : nextMonth < 0 ? -1 : 0),
      monthIndex: (nextMonth + 12) % 12,
    }));
  };

  /* `side` controls which way the menu pops out of its anchor: day cells
     (interior of the grid) open it to the LEFT — the default; the week edit
     mark (far-right strip) opens it to the RIGHT, into the open space. */
  const openDayMenu = (
    event: React.MouseEvent<HTMLElement>,
    day: TimesheetDay,
    side: 'left' | 'right' = 'left',
    week?: TimesheetDay[],
  ) => {
    setMenu({ anchorEl: event.currentTarget, day: day.day, open: true, side, week });
  };

  const closeDayMenu = () => setMenu((m) => ({ ...m, open: false, anchorEl: null }));

  /* The display band (Saturday → Friday) that contains the given date, as the
     two URL params the submit page expects: ?weekStart=<Sat>&weekEnd=<Fri>.
     Saturday/Sunday open their own band ("band owns its weekend"). */
  const weekUrlFor = (d: Date): string => {
    const { bandStart } = apiWeekForDate(d);
    return `${submitPath}?weekStart=${bandStart}&weekEnd=${bandFridayFromBandStart(bandStart)}`;
  };

  /* A row is "before the start" when its Saturday (the row's first cell, the
     grid is Saturday-first) falls before the system start date (Oct 2026).
     Rows that begin on/after October stay enabled. */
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
    setLeaveModalOpen(true);
    setSelectedLeaveDate('');
  };

  const handleOnBehalfOf = () => {
    closeDayMenu();
    /* Same band target as "Edit/View": the Saturday → Friday range containing
       the clicked day. */
    const clicked =
      menu.week && menu.week.length > 0
        ? menu.week.find((d) => d.day === menu.day) || menu.week[0]
        : undefined;
    const date = clicked ? new Date(clicked.year, clicked.monthIndex, clicked.day) : new Date();
    navigateToPath(weekUrlFor(date));
  };

  const handleAddWeekEntry = (week: TimesheetDay[]) => {
    /* week[0] is the row's Saturday (Saturday-first grid) — the band start
       itself, with Friday six days later. */
    const bandStart = toIsoDate(new Date(week[0].year, week[0].monthIndex, week[0].day));
    navigateToPath(
      `${submitPath}?weekStart=${bandStart}&weekEnd=${bandFridayFromBandStart(bandStart)}`,
    );
  };

  /* ── Shared day look ── */
  const isToday = (d: TimesheetDay) => {
    const now = new Date();
    return (
      d.inMonth &&
      d.day === now.getDate() &&
      d.monthIndex === now.getMonth() &&
      d.year === now.getFullYear()
    );
  };

  /* Hours and status come from the API (keyed by "YYYY-MM-DD").
     Days with no API data render with no times and their mock status. */
  const getDayTimes = (d: TimesheetDay): string[] => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    return dayHours[key] || [];
  };

  const getDayStatus = (d: TimesheetDay): DayStatus => {
    const key = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    return dayStatuses[key] || d.status;
  };

  /* Open the Apply Leave dialog with the given day's date pre-filled. */
  const openLeaveModal = (d: TimesheetDay) => {
    const dateStr = `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    setSelectedLeaveDate(dateStr);
    setLeaveModalOpen(true);
  };

  /* ── Month view ── */
  const renderDayCell = (d: TimesheetDay, idx: number, week?: TimesheetDay[]) => {
    const isOutside = !d.inMonth;
    const status = getDayStatus(d);
    /* A day that already carries a submitted/approved leave request is "on
       leave" — it must not offer to apply for leave again. */
    const onLeave = !isOutside && hasLeaveApplied(d);
    /* Timesheet days get the coloured underline; PTO and public holidays get
       the full-day tint instead. Rejected (and out-of-month) days carry no
       colour — a rejected leave is back to "no entry". */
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
    /* PTO (green) and public holidays (purple) tint the whole cell; the
       today highlight and everything else keep the plain cell look. */
    const fullDay = FULL_DAY_STATUSES[status];
    const bgClass = isToday(d) ? classes.todayBg : '';
    const dayTimes = getDayTimes(d);
    /* Days the user can act on: in-month AND not already on leave AND not
       already carrying timesheet hours. A day with 8h of work logged is not
       available for leave. */
    const hasTimesheetHours = dayTimes.length > 0;
    const canApplyLeave = !isOutside && !onLeave && !hasTimesheetHours;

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

        {/* today grey marker line — sits at the bottom of the cell */}
        {isToday(d) && !fullDay && <MuiBox className={classes.todayMarkerLine} />}
      </MuiBox>
    );

    /* Only in-month, not-yet-on-leave days get the "Apply for leave" tooltip
       and the click that opens the dialog. Out-of-month spillover days and
       days that already have leave applied render as plain, non-interactive
       cells. */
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

  /* ── Calendar week: the 7 day cells plus a narrow marker strip on the
     far right. The strip pins the week's edit mark (a boxed note/pencil,
     like the reference) to its BOTTOM-RIGHT corner — the last position of
     the cell. Weeks that fall fully in the next month render the mark
     faded / empty, as in the reference. */
  const renderWeekRow = (week: TimesheetDay[]) => {
    const inMonthDays = week.filter((d) => d.inMonth);
    const disabled = isWeekBeforeMin(week);
    /* The mark sits on the far-right edge of the calendar, so it opens the
       menu to its RIGHT (into the open space) — day cells open to the left. */
    return (
      <MuiBox
        key={`w-${week[0]?.year}-${week[0]?.monthIndex}-${week[0]?.day}`}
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
                  : (e) => openDayMenu(e, inMonthDays[0] || week[0], 'right', week)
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

  const renderMonthView = () => (
    <MuiBox className={classes.calendarGrid}>
      <MuiBox className={classes.gridRow}>
        {WEEKDAYS.map((wd) => (
          <MuiBox key={wd} className={classes.weekdayCell}>
            {wd}
          </MuiBox>
        ))}
        {/* the marker strip has no header of its own */}
        <MuiBox className={classes.weekMarkSpacer} />
      </MuiBox>
      {Array.from({ length: monthDays.length / 7 }, (_, w) =>
        renderWeekRow(monthDays.slice(w * 7, w * 7 + 7)),
      )}
    </MuiBox>
  );

  /* The month the card shows; the arrows step it. Can't go before Oct 2026. */
  const isAtMinMonth = viewDate.year < 2026 || (viewDate.year === 2026 && viewDate.monthIndex <= 9);

  const periodLabel = `${MONTH_NAMES[viewDate.monthIndex]} ${viewDate.year}`;

  return (
    <Box className={classes.container}>
      {Object.keys(dayHours).length === 0 && <Loader text='Fetching timesheet status...' />}
      {/* ── Page header (matches existing base-page header style) ── */}
      <PageHeader
        title='Timesheet'
        description='Track your timesheet status, time-off balance, approvals, and upcoming events for the selected month.'
        className={classes.pageHeader}
      />

      <MuiBox className={classes.layout}>
        {/* ═══ Row 1: Calendar | My Action | My Approvals (equal height) ═══ */}
        {/* ── Calendar card ── */}
        <MuiBox className={classes.card}>
          <MuiBox className={classes.calendarHeaderBar}>
            {/* left: a small calendar glyph beside the view's name */}
            <MuiBox className={classes.headerStart}>
              <MuiBox className={classes.viewBadge}>
                <CalendarMonthOutlinedIcon className={classes.viewBadgeIcon} />
                <span>Month</span>
              </MuiBox>
            </MuiBox>

            {/* centre: prev / month title / next */}
            <MuiBox className={classes.headerCenter}>
              <Stack
                className={classes.calendarHeader}
                direction='row'
                spacing={1.5}
                alignItems='center'
              >
                <Tooltip
                  title={isAtMinMonth ? 'Cannot go before October 2026' : 'Previous month'}
                  arrow
                >
                  <span>
                    <IconButton
                      className={classes.navButton}
                      onClick={() => stepPeriod(-1)}
                      disabled={isAtMinMonth}
                    >
                      <NavigateBeforeIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <Typography className={classes.monthLabel}>{periodLabel}</Typography>
                <Tooltip title='Next month' arrow>
                  <IconButton className={classes.navButton} onClick={() => stepPeriod(1)}>
                    <NavigateNextIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
              </Stack>
            </MuiBox>

            {/* right: the "Calendar view page" caption and the eye icon that
                opens the full-year Calendar Details page */}
            <MuiBox className={classes.headerEnd}>
              <MuiBox className={classes.viewSwitcherLabel}>Calendar view page</MuiBox>
              <Tooltip title='Open the full-year calendar page' arrow>
                <IconButton
                  size='small'
                  aria-label='Open the full-year calendar page'
                  className={classes.viewSwitcherButton}
                  onClick={openCalendarPage}
                >
                  <VisibilityIcon sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip>
            </MuiBox>
          </MuiBox>

          {renderMonthView()}

          <MuiBox className={classes.legend}>
            {/* today marker */}
            <MuiBox className={classes.legendItem}>
              <span className={classes.legendLine} style={{ backgroundColor: '#94a3b8' }} />
              Today
            </MuiBox>
            {/* timesheet days — the line-level colours */}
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
            {/* full-day tints — square swatches so the shape tells you
               these paint the whole cell, not the underline */}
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

        {/* ── My Action card ── */}
        <MuiBox className={classes.card}>
          <Typography className={classes.cardTitle}>My Action</Typography>
          {/* Capped scroll area: long lists scroll in place instead of
              stretching the row and pushing the calendar / approvals down. */}
          <MuiBox className={classes.actionList}>
            {myActionItems.map((item) => (
              <MuiBox
                key={item.id}
                className={cx(classes.listRow, item.disabled && classes.listRowDisabled)}
                onClick={
                  item.disabled
                    ? undefined
                    : (item.onClick ?? (() => notify.info(`${item.title} coming soon`)))
                }
              >
                <MuiBox className={classes.listRowText}>
                  <Typography className={classes.listRowTitle}>{item.title}</Typography>
                  <Typography className={classes.listRowSubtitle}>{item.subtitle}</Typography>
                </MuiBox>
                <ChevronRightIcon className={classes.chevron} />
              </MuiBox>
            ))}
            {myActionItems.length === 0 && (
              <Typography
                variant='caption'
                color='text.secondary'
                sx={{ display: 'block', py: 2, textAlign: 'center' }}
              >
                {missedEntriesError ? "Couldn't load action items" : 'Nothing needs your attention'}
              </Typography>
            )}
          </MuiBox>
        </MuiBox>

        {/* ── My Approvals card ── */}
        <MuiBox className={classes.card}>
          <Typography className={classes.cardTitle}>My Approvals</Typography>
          {/* The Timesheet badge carries the live pending-queue count; the
              other rows are still their static (no-backend) values. */}
          {approvalRows.map((item) => (
            <MuiBox
              key={item.id}
              className={classes.approvalRow}
              onClick={() => openApprovalTab(item.approvalType)}
            >
              <MuiBox>{item.icon}</MuiBox>
              <Typography className={classes.approvalLabel}>{item.label}</Typography>
              <MuiBox className={classes.approvalCount}>{item.count}</MuiBox>
            </MuiBox>
          ))}
        </MuiBox>

        {/* ═══ Row 2: Upcoming Events | Holidays (equal height) ═══ */}
        {/* ── Upcoming Events card ── */}
        <MuiBox className={classes.card}>
          <Typography className={classes.cardTitle}>Upcoming Events</Typography>
          {events.map((ev) => (
            <MuiBox key={ev.id} className={classes.eventRow}>
              <MuiBox className={classes.eventDateBox}>
                <Typography className={classes.eventDateDay}>{ev.day}</Typography>
                <Typography className={classes.eventDateMonth}>{ev.month}</Typography>
              </MuiBox>
              <MuiBox sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant='body2' sx={{ fontWeight: 500 }}>
                  {ev.title}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {ev.subtitle}
                </Typography>
              </MuiBox>
              <IconButton size='small' onClick={() => notify.info('Opening event in new tab')}>
                <OpenInNewIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </MuiBox>
          ))}
        </MuiBox>

        {/* ── Holidays and Personal Time Off (PTO) card ── */}
        <MuiBox className={classes.card}>
          <Stack direction='row' alignItems='center' justifyContent='space-between'>
            <Typography className={classes.cardTitle} sx={{ marginBottom: 0 }}>
              Holidays and Personal Time Off (PTO)
            </Typography>
            <IconButton size='small' onClick={() => notify.info('Calendar coming soon')}>
              <CalendarMonthIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Stack>

          {(() => {
            const today = dayjs().startOf('day');

            const personalLeaves = leaveRequests
              .filter((r) => APPLIED_LEAVE_STATUSES.has(r.status))
              .flatMap((r) => {
                const start = dayjs(r.startDate);
                const end = r.endDate ? dayjs(r.endDate) : start;
                const days: {
                  id: string;
                  dateStr: string;
                  month: string;
                  day: string;
                  title: string;
                  leaveStatus: string;
                }[] = [];
                let cursor = start;
                while (cursor.isSame(end, 'day') || cursor.isBefore(end, 'day')) {
                  days.push({
                    id: `${r.id}-${cursor.format('YYYY-MM-DD')}`,
                    dateStr: cursor.format('YYYY-MM-DD'),
                    month: cursor.format('MMM').toUpperCase(),
                    day: cursor.format('D'),
                    title: r.leaveType,
                    leaveStatus: r.status,
                  });
                  cursor = cursor.add(1, 'day');
                }
                return days;
              });

            const combined = [...personalLeaves]
              .filter(
                (item) =>
                  dayjs(item.dateStr).isSame(today, 'day') || dayjs(item.dateStr).isAfter(today),
              )
              .sort((a, b) => a.dateStr.localeCompare(b.dateStr) || a.title.localeCompare(b.title));

            if (combined.length === 0) {
              return (
                <Typography
                  variant='body2'
                  color='text.secondary'
                  sx={{ py: 2, textAlign: 'center' }}
                >
                  No upcoming holidays or leave requests
                </Typography>
              );
            }

            return (
              <MuiBox className={classes.holidayListBody}>
                {combined.map((item) => {
                  const dotColor = LEAVE_STATUS_COLORS[item.leaveStatus] || '#7c3aed';
                  return (
                    <Stack
                      key={item.id}
                      direction='row'
                      spacing={1}
                      sx={{ mb: 1, alignItems: 'center' }}
                    >
                      <MuiBox className={classes.eventDateBox}>
                        <Typography className={classes.eventDateDay}>{item.day}</Typography>
                        <Typography className={classes.eventDateMonth}>{item.month}</Typography>
                      </MuiBox>
                      <MuiBox
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: dotColor,
                          flexShrink: 0,
                        }}
                      />
                      <Typography variant='body2' sx={{ fontWeight: 500, alignSelf: 'center' }}>
                        {item.title}
                      </Typography>
                    </Stack>
                  );
                })}
              </MuiBox>
            );
          })()}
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

      {/* ── Day edit/view popup ── */}
      <Menu
        anchorEl={menu.anchorEl}
        open={menu.open}
        onClose={closeDayMenu}
        className={classes.dayMenu}
        /* day cells (interior) open it BELOW the cursor; the week edit mark
           (far-right strip) opens it to the RIGHT of the icon, vertically
           centered on it (top of menu aligned with the icon, not below) */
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
        <MenuItem
          onClick={() => menu.week && handleAddWeekEntry(menu.week)}
          className={classes.dayMenuItem}
        >
          Copy from favourites
        </MenuItem>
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

export default TimesheetDashboard;
