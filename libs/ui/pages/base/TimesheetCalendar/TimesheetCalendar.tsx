import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  PageHeader,
  Tooltip,
  Button,
  TextField,
} from '../../../components';
import { Box as MuiBox } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import SearchIcon from '@mui/icons-material/Search';
import { useNotification, useAppNavigation } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
/* The dashboard owns the timesheet status data and the month builders, so
   this page reuses them rather than keeping a second copy in sync. */
import { STATUS_BY_MONTH } from '../TimesheetDashboard/data/timesheetDashboard.data';
import { useStyles } from './styles';
import {
  buildCalendarWideMonth,
  buildCalendarWeek,
  buildCalendarYear,
  CALENDAR_LEGEND,
  CALENDAR_VIEW_OPTIONS,
  FULL_DAY_STATUSES,
  MONTH_NAMES,
  STATUS_COLORS,
  STATUS_LABELS,
  WEEKDAY_INITIALS,
  WEEKDAY_NAMES,
  filterMonthCells,
  matchesSearch,
} from './data/calendarDetails.data';
import { CalendarDetailViewMode, DayStatus, TimesheetDay } from './types/timesheetCalendar.types';

/** Month the page opens on — today's cell gets the ring. */
const TODAY = { year: 2026, monthIndex: 9, day: 20 };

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

  const isToday = (y: number, m: number, d: number) =>
    y === TODAY.year && m === TODAY.monthIndex && d === TODAY.day;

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
    navigateToPath(BasePath.TIMESHEET_SUBMIT);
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

  /* ── Year view: twelve mini months ── */
  const renderYearView = () => (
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
                    /* timesheet days: plain cell + the thick status line;
                       PTO / holiday: the full-day tint; nothing else: blank */
                    ...(fill
                      ? { backgroundColor: fill }
                      : {
                          backgroundColor: '#f8fafc',
                          ...(line ? { borderBottom: `4px solid ${line}` } : null),
                        }),
                    color: isEntry ? '#1e293b' : '#94a3b8',
                    fontWeight: isEntry ? 700 : 400,
                  }}
                >
                  {cell.day}
                </MuiBox>
              );
            })}
          </MuiBox>
        </MuiBox>
      ))}
    </MuiBox>
  );

  /* Days currently visible under the active search. */
  const cellMatches = (cell: TimesheetDay): boolean => !hasSearch || matchesSearch(cell, search);

  /* ── Month view: one wide month, tracked time under each day ── */
  const renderMonthView = () => (
    <MuiBox className={classes.monthWide}>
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
              sx={fill ? { backgroundColor: fill } : null}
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
              {/* the dashboard card's status line, thickened (4px) and drawn
                 only on timesheet days — full-day statuses use the fill */}
              {line && (
                <MuiBox
                  sx={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: line,
                    marginTop: 'auto',
                  }}
                />
              )}
            </MuiBox>
          );
        })}
      </MuiBox>
    </MuiBox>
  );

  /* ── Week view: seven day cards for the focused week ── */
  const renderWeekView = () => (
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
            {/* the status line under the card — drawn only on timesheet
               days; full-day states rely on the fill, colourless ones on
               nothing */}
            {line && (
              <MuiBox className={classes.weekStatusRule} style={{ backgroundColor: line }} />
            )}
          </MuiBox>
        );
      })}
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

      {/* Search first, then Back — right-aligned under the page header */}
      <MuiBox className={classes.searchRow}>
        <TextField
          className={classes.searchField}
          size='small'
          placeholder='Search day, month or status (e.g. "20", "October", "Draft")'
          icon={<SearchIcon sx={{ fontSize: 18 }} />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label='Search the calendar'
        />
        <Button
          size='small'
          variant='outlined'
          startIcon={<NavigateBeforeIcon sx={{ fontSize: 16 }} />}
          label='Back'
          onClick={() => navigateToPath(BasePath.TIMESHEET)}
        />
      </MuiBox>

      <MuiBox className={classes.toolbar}>
        {/* view switcher: Week / Month / Year */}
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

        {/* the stepper unit follows the active view: week, month or year */}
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

        <MuiBox className={classes.legend}>
          {CALENDAR_LEGEND.map(({ label, status, shape }) => (
            <span key={label} className={classes.legendItem}>
              {shape === 'line' ? (
                <span
                  className={classes.legendLine}
                  style={{ backgroundColor: STATUS_COLORS[status] }}
                />
              ) : (
                <span
                  className={classes.legendSwatch}
                  style={{ backgroundColor: STATUS_COLORS[status] }}
                />
              )}
              {label}
            </span>
          ))}
        </MuiBox>
      </MuiBox>

      <MuiBox className={classes.summaryRow}>
        <span>
          <span className={classes.summaryValue}>{yearTotals.entries}</span> entries recorded in{' '}
          {year}
        </span>
        {Object.entries(yearTotals.totals)
          .sort((a, b) => b[1] - a[1])
          .map(([status, count]) => (
            <span key={status}>
              <span
                className={classes.legendSwatch}
                style={{
                  backgroundColor: `${STATUS_COLORS[status as DayStatus]}59`,
                  marginRight: 6,
                  verticalAlign: 'middle',
                }}
              />
              {STATUS_LABELS[status as DayStatus] ?? status}:{' '}
              <span className={classes.summaryValue}>{count}</span>
            </span>
          ))}
      </MuiBox>

      {view === 'week' ? renderWeekView() : view === 'month' ? renderMonthView() : renderYearView()}
    </Box>
  );
};

export default TimesheetCalendar;
