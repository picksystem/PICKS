import { useEffect, useMemo, useState } from 'react';
import { Box, Typography, IconButton, PageHeader, Tooltip, Button, Loader } from '../../../components';
import { Box as MuiBox } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import { useNotification, useAppNavigation } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
import { useLazyGetTimesheetQuery } from '@serviceops/services';
import type { ITimesheetDayKey, ITimesheetLine } from '@serviceops/interfaces';
/* The dashboard owns the timesheet status data and the month builders, so
   this page reuses them rather than keeping a second copy in sync. */
import { STATUS_BY_MONTH } from '../TimesheetDashboard/data/timesheetDashboard.data';
import { useStyles } from './styles';
import { SearchField } from '../Configuration/shared/SearchField';
import {
  buildCalendarWeek,
  buildCalendarMonthWeeks,
  buildCalendarYear,
  CALENDAR_LEGEND,
  CALENDAR_VIEW_OPTIONS,
  FULL_DAY_STATUSES,
  KPI_STATUSES,
  MONTH_NAMES,
  STATUS_COLORS,
  STATUS_LABELS,
  WEEKDAY_NAMES,
  matchesSearch,
  type CalendarMonthDay,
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

  /* ── API hours / statuses — the dashboard card reads the same feed, so
     the month and year grids show real tracked time when the API has data
     (e.g. "8.00h" under each day), keyed by "YYYY-MM-DD". ── */
  const [triggerGetTimesheet] = useLazyGetTimesheetQuery();
  const [dayHours, setDayHours] = useState<Record<string, string[]>>({});
  const [dayStatuses, setDayStatuses] = useState<Record<string, DayStatus>>({});
  const [fetchCount, setFetchCount] = useState(0);

  /* Fetch every API (Monday-anchored) week that touches the visible months,
     then drop the per-day hours/statuses into the maps above. Same coverage
     rule the dashboard uses: a Sat→Fri row spans two API weeks (its
     Sat/Sun belong to the week that ended two days earlier). */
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
        const satDate = new Date(gridStartSat);
        satDate.setDate(satDate.getDate() + r * 7);
        const rowMonday = new Date(satDate);
        rowMonday.setDate(rowMonday.getDate() + 2);
        const prevMonday = new Date(rowMonday);
        prevMonday.setDate(prevMonday.getDate() - 7);
        needed.add(iso(prevMonday));
        needed.add(iso(rowMonday));
      }
    });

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
            /* Map the API sheet status to a calendar DayStatus the same way the
               dashboard card does. */
            const statusMap: Record<string, DayStatus> = {
              approved: 'approved',
              submitted: 'pending',
              pending: 'pending',
              draft: 'draft',
              open: 'draft',
              rejected: 'none',
            };
            const dayStatus = statusMap[sheet.status || 'draft'] || 'draft';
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
                  const dayDate = new Date(weekStart);
                  dayDate.setDate(dayDate.getDate() + di);
                  const key = iso(dayDate);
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
  }, [view, year, focus.year, focus.monthIndex, triggerGetTimesheet]);

  /* Resolve a day's hours/status, preferring the API over the static mock.
     Both callers carry a `status` (the mock) as the fallback. */
  const dayKey = (d: { year: number; monthIndex: number; day: number }) =>
    `${d.year}-${String(d.monthIndex + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
  const getDayTimes = (d: { year: number; monthIndex: number; day: number }): string[] =>
    dayHours[dayKey(d)] || [];
  const getDayStatus = (d: {
    year: number;
    monthIndex: number;
    day: number;
    status: DayStatus;
  }): DayStatus => dayStatuses[dayKey(d)] || d.status;

  const months = useMemo(() => buildCalendarYear(year, STATUS_BY_MONTH), [year]);

  /* Month view: one month's week rows (Sat→Fri, with out-of-month spillover,
     exactly as the dashboard grid). Year view: the same for all twelve. */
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
    /* Navigate to the submit page for the API week (Monday anchor) that
       CONTAINS the clicked day: Sat → 5 days back, Sun → 6 days back,
       Mon–Fri → their own week's Monday. (The submit page's header reads
       the Monday week; displayStart was dropped with ServiceOps-209.) */
    const dt = new Date(d.year, d.monthIndex, d.day);
    const w = dt.getDay();
    const diff = w === 0 ? -6 : w === 6 ? -5 : 1 - w;
    dt.setDate(dt.getDate() + diff);
    const weekStart = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    navigateToPath(`${BasePath.TIMESHEET_SUBMIT}?weekStart=${weekStart}`);
  };

  /* The colour rule shared with the dashboard card: timesheet days draw the
     line, PTO / public holidays fill the day, rejected days are colourless. */
  const statusLine = (s: DayStatus): string | null =>
    FULL_DAY_STATUSES[s] || s === 'rejected' || s === 'none' ? null : STATUS_COLORS[s];
  const statusFill = (s: DayStatus): string | null =>
    FULL_DAY_STATUSES[s] ? `${STATUS_COLORS[s]}1f` : null;

  /* Days currently visible under the active search. */
  const cellMatches = (cell: TimesheetDay): boolean => !hasSearch || matchesSearch(cell, search);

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

  /* ── Dashboard-style month grid: one month's week rows (Sat → Fri) plus
     the far-right marker strip with each week's edit / add buttons — the
     same layout as the timesheet dashboard card. ── */

  /* Earliest editable date — the same system start the dashboard enforces:
     week rows that begin before it keep their marker but read as disabled. */
  const MIN_DATE_STR = '2026-10-01';
  const isWeekBeforeMin = (week: CalendarMonthDay[]): boolean => {
    if (!week || week.length === 0) return true;
    const d = new Date(week[0].year, week[0].monthIndex, week[0].day);
    const satStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return satStr < MIN_DATE_STR;
  };

  /* The API week (Monday anchor) a Sat→Fri row belongs to: the row's Monday
     is two days after its Saturday. */
  const openWeek = (week: CalendarMonthDay[]) => {
    const sat = new Date(week[0].year, week[0].monthIndex, week[0].day);
    const monday = new Date(sat);
    monday.setDate(sat.getDate() + 2);
    const weekStart = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
    navigateToPath(`${BasePath.TIMESHEET_SUBMIT}?weekStart=${weekStart}`);
  };

  const renderDgDayCell = (d: CalendarMonthDay, keyPrefix: string) => {
    const status = getDayStatus(d);
    const isOutside = !d.inMonth;
    const fullDay = FULL_DAY_STATUSES[status];
    const today = !isOutside && isToday(d.year, d.monthIndex, d.day);
    const times = getDayTimes(d);
    const line = statusLine(status);
    const fill = statusFill(status);
    const dimmed = hasSearch && !isOutside && !cellMatches(d);

    return (
      <MuiBox
        key={`${keyPrefix}-${d.year}-${d.monthIndex}-${d.day}`}
        className={cx(classes.dgDayCell, dimmed && classes.matchDim)}
        onClick={isOutside ? undefined : () => openDay(d)}
        sx={{
          position: 'relative' as const,
          cursor: isOutside ? 'default' : 'pointer',
          ...(fullDay && !today ? { backgroundColor: fill } : null),
          ...(today ? { backgroundColor: '#f1f5f9' } : null),
          ...(line ? { borderBottom: `4px solid ${line}` } : null),
        }}
      >
        <Typography
          className={cx(
            classes.dgDayNumber,
            isOutside && classes.dgDayNumberOutside,
            today && classes.dgDayNumberToday,
          )}
        >
          {d.day}
        </Typography>

        {times.length > 0 && !isOutside && (
          <MuiBox className={classes.dgDayTimes}>
            {times.map((t, i) => (
              <Typography key={i} className={classes.dgDayTime}>
                {t}
              </Typography>
            ))}
          </MuiBox>
        )}

        {/* today grey marker line — sits at the bottom of the cell */}
        {today && !fullDay && <MuiBox className={classes.dgTodayMarker} />}
      </MuiBox>
    );
  };

  const renderDgWeekRow = (week: CalendarMonthDay[], keyPrefix: string) => {
    const disabled = isWeekBeforeMin(week);
    return (
      <MuiBox
        key={`${keyPrefix}-w${week[0]?.year}-${week[0]?.monthIndex}-${week[0]?.day}`}
        className={classes.dgWeek}
      >
        {week.map((d) => renderDgDayCell(d, keyPrefix))}
        <MuiBox
          className={cx(classes.dgWeekMarks, disabled && classes.dgWeekMarksFaded)}
          sx={{ cursor: disabled ? 'default' : 'pointer' }}
        >
          <Tooltip
            title={disabled ? 'No entries available before October 2026' : 'View or edit this week'}
            placement='right'
            arrow
          >
            <MuiBox
              className={classes.dgWeekMark}
              onClick={disabled ? undefined : () => openWeek(week)}
            >
              <EditIcon sx={{ fontSize: 16, color: disabled ? '#cbd5e1' : STATUS_COLORS.draft }} />
            </MuiBox>
          </Tooltip>
          <Tooltip
            title={
              disabled ? 'No entries available before October 2026' : "Add this week's timesheet entry"
            }
            placement='right'
            arrow
          >
            <MuiBox
              className={classes.dgWeekMark}
              onClick={disabled ? undefined : () => openWeek(week)}
            >
              <AddIcon sx={{ fontSize: 16, color: disabled ? '#cbd5e1' : STATUS_COLORS.draft }} />
            </MuiBox>
          </Tooltip>
        </MuiBox>
      </MuiBox>
    );
  };

  const renderMonthGrid = (
    weeks: CalendarMonthDay[][],
    keyPrefix: string,
    title?: string,
    dimmed = false,
  ) => (
    <MuiBox key={keyPrefix} className={cx(classes.dgMonthBlock, dimmed && classes.matchDim)}>
      {title && <Typography className={classes.dgMonthTitle}>{title}</Typography>}
      <MuiBox className={classes.dgGridRow}>
        {WEEKDAY_NAMES.map((wd) => (
          <MuiBox key={wd} className={classes.dgWeekdayCell}>
            {wd}
          </MuiBox>
        ))}
        {/* the marker strip has no header of its own */}
        <MuiBox className={classes.dgWeekMarkSpacer} />
      </MuiBox>
      {weeks.map((w, wi) => renderDgWeekRow(w, `${keyPrefix}-${wi}`))}
    </MuiBox>
  );

  /* A month block is dimmed when neither its name nor any in-month day
     matches the active search. */
  const monthBlockDimmed = (monthIndex: number, weeks: CalendarMonthDay[][], y: number): boolean => {
    if (!hasSearch) return false;
    const words = search.trim().toLowerCase().split(/\s+/);
    const nameFacets = [
      MONTH_NAMES[monthIndex].toLowerCase(),
      MONTH_NAMES[monthIndex].toLowerCase().slice(0, 3),
      String(y),
    ];
    if (words.every((w) => nameFacets.some((f) => f.includes(w)))) return false;
    return !weeks.flat().some((c) => c.inMonth && cellMatches(c));
  };

  /* The colour legend — the same rows as the dashboard card, centered
     under the grid. */
  const renderLegend = () => (
    <MuiBox className={classes.dgLegend}>
      {/* today marker */}
      <MuiBox className={classes.dgLegendItem}>
        <span className={classes.dgLegendLine} style={{ backgroundColor: '#94a3b8' }} />
        Today
      </MuiBox>
      {CALENDAR_LEGEND.map((item) => (
        <MuiBox key={item.status} className={classes.dgLegendItem}>
          <span
            className={classes.dgLegendLine}
            style={{ backgroundColor: STATUS_COLORS[item.status] }}
          />
          {item.label}
        </MuiBox>
      ))}
    </MuiBox>
  );

  /* ── Month view: the single focused month, rendered exactly like the
     dashboard's calendar card ── */
  const renderMonthView = () => (
    <MuiBox className={classes.calendarCard}>
      {renderMonthGrid(monthWeeks, `m-${focus.year}-${focus.monthIndex}`)}
      {renderLegend()}
    </MuiBox>
  );

  /* ── Year view: all twelve months of the year, each in the dashboard's
     calendar-card layout, stacked in the shared card shell ── */
  const renderYearView = () => (
    <MuiBox className={classes.calendarCard}>
      {yearMonths.map(({ monthIndex, weeks }) =>
        renderMonthGrid(
          weeks,
          `y-${year}-${monthIndex}`,
          `${MONTH_NAMES[monthIndex]} ${year}`,
          monthBlockDimmed(monthIndex, weeks, year),
        ),
      )}
      {renderLegend()}
    </MuiBox>
  );

  /* ── Week view: seven day cards for the focused week, framed by the
     shared card shell ── */
  const renderWeekView = () => (
    <MuiBox className={classes.calendarCard}>
      <MuiBox className={classes.weekGrid}>
        {weekDays.map((d, idx) => {
          const status = getDayStatus(d);
          const times = getDayTimes(d);
          const line = statusLine(status);
          const fill = statusFill(status);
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
                {times.length > 0 ? (
                  times.map((t, i) => (
                    <span key={i} className={classes.weekTimeChip}>
                      {t}
                    </span>
                  ))
                ) : (
                  <Typography className={classes.weekEmpty}>
                    {status === 'holiday'
                      ? 'Public Holiday'
                      : status === 'pto'
                        ? 'PTO'
                        : status === 'rejected'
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
      {fetchCount > 0 && <Loader text='Fetching timesheet status...' />}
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
