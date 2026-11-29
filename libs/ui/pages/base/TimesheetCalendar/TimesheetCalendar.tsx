import { useMemo, useState } from 'react';
import { Box, Typography, IconButton, PageHeader, Tooltip, Button } from '../../../components';
import { Box as MuiBox } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { useNotification, useAppNavigation } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
/* The dashboard owns the timesheet status data and the month builders, so
   this page reuses them rather than keeping a second copy in sync. */
import { STATUS_BY_MONTH } from '../TimesheetDashboard/data/timesheetDashboard.data';
import { useStyles } from './styles';
import { SearchField } from '../Configuration/shared/SearchField';
import {
  buildCalendarWideMonth,
  buildCalendarWeek,
  buildCalendarYear,
  CALENDAR_LEGEND,
  CALENDAR_VIEW_OPTIONS,
  FULL_DAY_STATUSES,
  KPI_STATUSES,
  MONTH_NAMES,
  STATUS_COLORS,
  STATUS_LABELS,
  WEEKDAY_INITIALS,
  WEEKDAY_NAMES,
  filterMonthCells,
  matchesSearch,
} from './data/calendarDetails.data';
import { TODAY, isToday as isTodayFn } from './data/today';
import { CalendarDetailViewMode, DayStatus, TimesheetDay } from './types/timesheetCalendar.types';

const TimesheetCalendar = () => {
  const { classes, cx } = useStyles();
  const notify = useNotification();
  const { navigateToPath } = useAppNavigation();
  const { BasePath } = constants;

  const [year, setYear] = useState(TODAY.year);
  const [view, setView] = useState<CalendarDetailViewMode>('year');
  const [search, setSearch] = useState('');
  /* The focused week / month for the week and month views. */
  const [focus, setFocus] = useState({
    year: TODAY.year,
    monthIndex: TODAY.monthIndex,
    day: TODAY.day,
  });

  const months = useMemo(() => buildCalendarYear(year, STATUS_BY_MONTH), [year]);

  const wideMonth = useMemo(
    () => buildCalendarWideMonth(focus.year, focus.monthIndex, STATUS_BY_MONTH),
    [focus.year, focus.monthIndex],
  );

  const weekDays = useMemo(
    () => buildCalendarWeek(focus.year, focus.monthIndex, focus.day, STATUS_BY_MONTH),
    [focus.year, focus.monthIndex, focus.day],
  );

  /* Year roll-up for the summary strip above the grid. */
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

  const hasSearch = search.trim().length > 0;

  const isToday = isTodayFn;

  /* A day with an entry opens that day's timesheet; an empty day just reports
     its state, since there is nothing to open. Rejected leave counts as
     empty — the entry has to be re-filled before it exists again. */
  const openDay = (d: TimesheetDay) => {
    if (d.status === 'none' || d.status === 'rejected') {
      notify.info(
        d.status === 'rejected'
          ? `${MONTH_NAMES[d.monthIndex]} ${d.day} — leave rejected, refill the entry and resubmit`
          : `${MONTH_NAMES[d.monthIndex]} ${d.day} — no entry recorded`,
      );
      return;
    }
    /* Navigate to the submit page with both the Sunday (for display,
       matching the calendar row) and the Monday (for the API). */
    const dt = new Date(d.year, d.monthIndex, d.day);
    const jsDay = dt.getDay();
    const diff = jsDay === 0 ? 0 : -jsDay; // shift to Sunday
    const displayDate = new Date(dt);
    displayDate.setDate(displayDate.getDate() + diff);
    const displayStart = `${displayDate.getFullYear()}-${String(displayDate.getMonth() + 1).padStart(2, '0')}-${String(displayDate.getDate()).padStart(2, '0')}`;
    const mondayDate = new Date(displayDate);
    mondayDate.setDate(mondayDate.getDate() + 1);
    const weekStart = `${mondayDate.getFullYear()}-${String(mondayDate.getMonth() + 1).padStart(2, '0')}-${String(mondayDate.getDate()).padStart(2, '0')}`;
    navigateToPath(
      `${BasePath.TIMESHEET_SUBMIT}?weekStart=${weekStart}&displayStart=${displayStart}`,
    );
  };

  /* The colour rule shared with the dashboard card: timesheet days draw the
     line, PTO / public holidays fill the day, rejected days are colourless. */
  const statusLine = (s: DayStatus): string | null =>
    FULL_DAY_STATUSES[s] || s === 'rejected' || s === 'none' ? null : STATUS_COLORS[s];
  const statusFill = (s: DayStatus): string | null =>
    FULL_DAY_STATUSES[s] ? `${STATUS_COLORS[s]}1f` : null;

  /* ── Period stepping follows the active view ── */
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

  /* ── Year view: twelve mini months, framed by the shared card shell ── */
  const renderYearView = () => (
    <MuiBox className={classes.calendarCard}>
      <MuiBox className={classes.yearGrid}>
        {months.map((month) => (
          <MuiBox
            key={month.monthIndex}
            className={cx(
              classes.monthCard,
              hasSearch && filterMonthCells(month, search).length === 0 && classes.matchDim,
            )}
          >
            <MuiBox className={classes.monthCardHeader}>
              <Typography className={classes.monthCardTitle} title={month.label}>
                {MONTH_NAMES[month.monthIndex]} {month.year}
              </Typography>
            </MuiBox>

            <MuiBox className={classes.weekdayRow}>
              {WEEKDAY_INITIALS.map((wd) => (
                <span key={wd} className={classes.weekdayCell}>
                  {wd}
                </span>
              ))}
            </MuiBox>

            <MuiBox className={classes.daysGrid}>
              {Array.from({ length: month.cells.length }, (_, i) => {
                const cell = month.cells[i];
                if (!cell) {
                  return (
                    <MuiBox
                      key={`pad-${month.monthIndex}-${i}`}
                      className={cx(classes.dayCell, classes.dayCellEmpty)}
                    />
                  );
                }
                const today = isToday(cell.year, cell.monthIndex, cell.day);
                const dimmed = hasSearch && !cellMatches(cell);
                const line = statusLine(cell.status);
                const fill = statusFill(cell.status);
                const isEntry = cell.status !== 'none' && cell.status !== 'rejected';
                return (
                  <MuiBox
                    key={`${cell.year}-${cell.monthIndex}-${cell.day}`}
                    className={cx(
                      classes.dayCell,
                      today && classes.dayCellToday,
                      dimmed && classes.matchDim,
                    )}
                    title={`${MONTH_NAMES[cell.monthIndex]} ${cell.day}, ${cell.year} — ${
                      STATUS_LABELS[cell.status] ?? 'No Entry'
                    }`}
                    onClick={() => openDay(cell)}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      backgroundColor: today ? '#e2e8f0' : fill ? fill : '#f8fafc',
                      color: isEntry ? '#1e293b' : '#94a3b8',
                      fontWeight: isEntry ? 700 : 400,
                    }}
                  >
                    <Box
                      sx={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {cell.day}
                    </Box>
                    {/* status line (if any) */}
                    {line && (
                      <Box
                        sx={{
                          height: 4,
                          borderRadius: '2px 2px 0 0',
                          backgroundColor: line,
                        }}
                      />
                    )}
                    {/* "today" grey marker — always shows on today's cell */}
                    <Box
                      sx={{
                        height: 2,
                        backgroundColor: '#94a3b8',
                        borderRadius: 1,
                      }}
                    />
                  </MuiBox>
                );
              })}
            </MuiBox>
          </MuiBox>
        ))}
      </MuiBox>
    </MuiBox>
  );

  /* Days currently visible under the active search. */
  const cellMatches = (cell: TimesheetDay): boolean => !hasSearch || matchesSearch(cell, search);

  /* ── Month view: one wide month, tracked time under each day, framed by
     the shared card shell ── */
  const renderMonthView = () => (
    <MuiBox className={classes.calendarCard}>
      <MuiBox className={classes.monthWideWeekdayRow}>
        {WEEKDAY_NAMES.map((wd) => (
          <MuiBox key={wd} className={classes.monthWideWeekday}>
            {wd}
          </MuiBox>
        ))}
      </MuiBox>
      <MuiBox className={classes.daysGrid} sx={{ gap: 0 }}>
        {Array.from({ length: wideMonth.cells.length }, (_, i) => {
          const cell = wideMonth.cells[i];
          if (!cell) {
            return (
              <MuiBox
                key={`pad-${i}`}
                className={cx(classes.monthWideCell, classes.monthWideCellPad)}
              />
            );
          }
          const line = statusLine(cell.status);
          const fill = statusFill(cell.status);
          const today = isToday(cell.year, cell.monthIndex, cell.day);
          const dimmed = hasSearch && !cellMatches(cell);
          return (
            <MuiBox
              key={`${cell.year}-${cell.monthIndex}-${cell.day}`}
              className={cx(classes.monthWideCell, dimmed && classes.matchDim)}
              onClick={() => openDay(cell)}
              sx={
                fill && !today
                  ? { backgroundColor: fill }
                  : today
                    ? { backgroundColor: '#e2e8f0' }
                    : null
              }
            >
              <Typography
                className={cx(classes.monthWideDayNumber, today && classes.monthWideDayNumberToday)}
              >
                {cell.day}
              </Typography>
              {cell.times && cell.times.length > 0 ? (
                cell.times.map((t, i2) => (
                  <Typography key={i2} className={classes.monthWideTime}>
                    {t}
                  </Typography>
                ))
              ) : cell.status === 'holiday' ? (
                <Typography className={classes.monthWideTime}>Public Holiday</Typography>
              ) : cell.status === 'pto' ? (
                <Typography className={classes.monthWideTime}>PTO</Typography>
              ) : cell.status === 'rejected' ? (
                <Typography className={classes.monthWideTime}>Rejected — refill entry</Typography>
              ) : null}
              {/* status line (if any) */}
              {line && (
                <MuiBox
                  sx={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: line,
                  }}
                />
              )}
              {/* "today" grey marker line */}
              {today && <MuiBox className={classes.todayLine} />}
            </MuiBox>
          );
        })}
      </MuiBox>
    </MuiBox>
  );

  /* ── Week view: seven day cards for the focused week, framed by the
     shared card shell ── */
  const renderWeekView = () => (
    <MuiBox className={classes.calendarCard}>
      <MuiBox className={classes.weekGrid}>
        {weekDays.map((d, idx) => {
          const line = statusLine(d.status);
          const fill = statusFill(d.status);
          const dimmed = hasSearch && !cellMatches(d);
          return (
            <MuiBox
              key={`${d.year}-${d.monthIndex}-${d.day}-${idx}`}
              className={cx(classes.weekDayCard, dimmed && classes.matchDim)}
              onClick={() => openDay(d)}
              sx={fill ? { backgroundColor: fill } : null}
            >
              <MuiBox className={classes.weekDayHeader}>
                <Typography className={classes.weekDayName}>{WEEKDAY_NAMES[idx]}</Typography>
                <Typography
                  className={cx(classes.weekDayNumber, !d.inMonth && classes.weekDayNumberOutside)}
                >
                  {d.day}
                </Typography>
                <Typography className={classes.weekDayMonth}>
                  {MONTH_NAMES[d.monthIndex].slice(0, 3)}
                </Typography>
              </MuiBox>
              <MuiBox className={classes.weekTimes}>
                {d.times && d.times.length > 0 ? (
                  d.times.map((t, i) => (
                    <span key={i} className={classes.weekTimeChip}>
                      {t}
                    </span>
                  ))
                ) : (
                  <Typography className={classes.weekEmpty}>
                    {d.status === 'holiday'
                      ? 'Public Holiday'
                      : d.status === 'pto'
                        ? 'PTO'
                        : d.status === 'rejected'
                          ? 'Rejected — refill entry'
                          : 'No entry'}
                  </Typography>
                )}
              </MuiBox>
              {/* status line (if any) */}
              {line && (
                <MuiBox className={classes.weekStatusRule} style={{ backgroundColor: line }} />
              )}
              {/* today grey marker */}
              {isToday(d.year, d.monthIndex, d.day) && <MuiBox className={classes.todayLine} />}
            </MuiBox>
          );
        })}
      </MuiBox>
    </MuiBox>
  );

  const periodLabel =
    view === 'year'
      ? `${year} Calendar`
      : view === 'month'
        ? `${MONTH_NAMES[focus.monthIndex]} ${focus.year}`
        : (() => {
            const first = weekDays[0];
            const last = weekDays[6];
            const sameMonth = first.monthIndex === last.monthIndex && first.year === last.year;
            return sameMonth
              ? `${first.day}–${last.day} ${MONTH_NAMES[last.monthIndex]} ${last.year}`
              : `${first.day} ${MONTH_NAMES[first.monthIndex].slice(0, 3)} – ${last.day} ${MONTH_NAMES[last.monthIndex].slice(0, 3)} ${last.year}`;
          })();

  return (
    <Box className={classes.container}>
      <PageHeader
        title='Calendar Details'
        description='The full timesheet calendar — every entry, holiday and missed day at a glance.'
        className={classes.pageHeader}
      />

      {/* ── Toolbar area: two rows — back button top-right, then the
           period stepper (left) + search + view tabs (right) ── */}
      <MuiBox className={classes.toolbarArea}>
        {/* back button, top-right only */}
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
              <IconButton
                className={classes.navButton}
                aria-label={`Previous ${view}`}
                onClick={() => stepPeriod(-1)}
              >
                <NavigateBeforeIcon sx={{ fontSize: 18 }} />
              </IconButton>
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

          {/* spacer pushes the right group to the far edge */}
          <MuiBox sx={{ flex: 1 }} />

          {/* search + view tabs grouped on the right */}
          <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder='Search day, month or status'
            />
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
          </MuiBox>
        </MuiBox>
      </MuiBox>

      {/* ── KPI strip: the year roll-up as stat cards. Each card carries a
          4px accent bar down its left edge, tinted with the status colour
          (the "Entries" total reads navy) — the page header's accent-bar
          language, so the cards read the same colour system as the grid.
          All statuses use the thin line swatch for consistency. ── */}
      <MuiBox className={classes.kpisGrid}>
        <MuiBox className={classes.kpiCard}>
          <span
            className={classes.kpiAccent}
            style={{ backgroundColor: '#1e2a5e' }}
            aria-hidden='true'
          />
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

      {view === 'week' ? renderWeekView() : view === 'month' ? renderMonthView() : renderYearView()}
    </Box>
  );
};

export default TimesheetCalendar;
