import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import React, { lazy, Suspense } from 'react';
import { List, ListItemIcon, ListItemText, Collapse, alpha, ListItemButton } from '@mui/material';
import { Box, Typography, Loader } from '@serviceops/component';
import TuneIcon from '@mui/icons-material/Tune';
import SettingsIcon from '@mui/icons-material/Settings';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import TimerIcon from '@mui/icons-material/Timer';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import FileCopyIcon from '@mui/icons-material/FileCopy';
import CommentIcon from '@mui/icons-material/Comment';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { useCollapse, useDevice } from '@serviceops/hooks';
import { getAccordionDescriptorsForPath, TAB_TARGETS } from './config/accordionDescriptors';

// Lazy load all sections for better performance
const General = lazy(() => import('./sections/General'));
const TicketTypes = lazy(() => import('./sections/TicketTypes'));
const Priorities = lazy(() => import('./sections/Priorities/Priorities'));
const Statuses = lazy(() => import('./sections/Statuses/Statuses'));
const Categorization = lazy(() => import('./sections/Categorization/Categorization'));
const ConsultantProfiles = lazy(() => import('./sections/ConsultantProfiles/ConsultantProfiles'));
const Approvals = lazy(() => import('./sections/Approvals'));
const UserConfig = lazy(() => import('./sections/UserConfig/UserConfig'));
const Templates = lazy(() => import('./sections/Templates/Templates'));
const ReasonCodes = lazy(() => import('./sections/ReasonCodes/ReasonCodes'));
const Calendars = lazy(() => import('./sections/Calendars/Calendars'));
const Timesheets = lazy(() => import('./sections/Timesheets'));
const Reports = lazy(() => import('./sections/Reports'));
const Expenses = lazy(() => import('./sections/Expenses/Expenses'));
const SLAs = lazy(() => import('./sections/SLAs'));

const BASE = '/app/admin/configuration';
const INNER_NAV_WIDTH = 240;
const colorAccent = '#2563eb';

export const NAV_ITEMS = [
  { label: 'Admin Controls', path: BASE + '/general', Icon: SettingsIcon, accent: colorAccent },
  {
    label: 'Ticket Types',
    path: BASE + '/ticket-types',
    Icon: ConfirmationNumberIcon,
    accent: colorAccent,
  },
  { label: 'Priorities', path: BASE + '/priorities', Icon: PriorityHighIcon, accent: colorAccent },
  {
    label: 'Statuses',
    path: BASE + '/statuses',
    Icon: RadioButtonCheckedIcon,
    accent: colorAccent,
  },
  { label: 'SLAs', path: BASE + '/slas', Icon: TimerIcon, accent: colorAccent },
  {
    label: 'Categorization',
    path: BASE + '/categorization',
    Icon: AccountTreeIcon,
    accent: colorAccent,
  },
  {
    label: 'Consultant Profiles',
    path: BASE + '/consultant-profiles',
    Icon: BusinessCenterIcon,
    accent: colorAccent,
  },
  {
    label: 'Approvals',
    path: BASE + '/approvals',
    Icon: HowToRegIcon,
    accent: colorAccent,
  },
  {
    label: 'User Config',
    path: BASE + '/user-config',
    Icon: ManageAccountsIcon,
    accent: colorAccent,
  },
  { label: 'Reason Codes', path: BASE + '/reason-codes', Icon: CommentIcon, accent: colorAccent },
  {
    label: 'Templates',
    path: BASE + '/templates',
    Icon: FileCopyIcon,
    accent: colorAccent,
  },
  { label: 'Calendars', path: BASE + '/calendars', Icon: CalendarMonthIcon, accent: colorAccent },
  { label: 'Timesheets', path: BASE + '/timesheets', Icon: TimerIcon, accent: colorAccent },
  {
    label: 'Reports',
    path: BASE + '/reports',
    Icon: AssessmentIcon,
    accent: colorAccent,
  },
  {
    label: 'Expenses',
    path: BASE + '/expenses',
    Icon: ReceiptLongIcon,
    accent: colorAccent,
  },
];

export const VISIBLE_NAV_ITEMS = NAV_ITEMS.filter((item) => !item.hidden);

// ── Desktop inner nav list ─────────────────────────────────────────────────────
const DesktopNavList = ({
  activePath,
  onNavigate,
  onAccordionClick,
  expandedPage,
  onTogglePage,
}: {
  activePath: string;
  onNavigate: (path: string) => void;
  onAccordionClick: (accordionId: string) => void;
  expandedPage: string | null;
  onTogglePage: (path: string) => void;
}) => (
  <List disablePadding sx={{ px: 0.5, py: 0.5 }}>
    {VISIBLE_NAV_ITEMS.map(({ label, path, Icon, accent }) => {
      const isActive = activePath === path;
      const isExpanded = expandedPage === path;
      const accordions = getAccordionDescriptorsForPath(path);

      return (
        <Box key={path} sx={{ mb: 0.25 }}>
          <ListItemButton
            onClick={() => {
              if (accordions.length > 0) {
                onTogglePage(path);
              }
              onNavigate(path);
            }}
            sx={{
              borderRadius: 1.5,
              px: 1.25,
              py: 0.75,
              transition: 'all 0.18s ease',
              color: isActive ? accent : 'text.secondary',
              bgcolor: isActive ? alpha(accent, 0.1) : 'transparent',
              borderLeft: isActive ? '3px solid ' + accent : '3px solid transparent',
              '&:hover': {
                bgcolor: isActive ? alpha(accent, 0.1) : 'action.hover',
                color: isActive ? accent : 'text.primary',
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 'auto',
                mr: 1.25,
                color: 'inherit',
                '& .MuiSvgIcon-root': { fontSize: '1.1rem' },
              }}
            >
              <Icon fontSize='small' />
            </ListItemIcon>
            <ListItemText
              primary={label}
              primaryTypographyProps={{
                fontSize: '0.82rem',
                fontWeight: isActive ? 700 : 500,
                noWrap: true,
              }}
            />
            {isActive && (
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: accent,
                  flexShrink: 0,
                  ml: 0.5,
                }}
              />
            )}
          </ListItemButton>

          {/* Accordion sub-items */}
          <Collapse in={isExpanded} timeout='auto' unmountOnExit>
            <List disablePadding sx={{ pl: 3, pr: 0.5 }}>
              {accordions.map((acc) => (
                <ListItemButton
                  key={acc.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAccordionClick(acc.id);
                  }}
                  sx={{
                    borderRadius: 1,
                    py: 0.5,
                    px: 1.5,
                    mb: 0.25,
                    transition: 'all 0.15s ease',
                    color: 'text.secondary',
                    '&:hover': {
                      bgcolor: alpha(accent, 0.08),
                      color: accent,
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      bgcolor: 'divider',
                      flexShrink: 0,
                      mr: 1.5,
                      transition: 'background-color 0.15s ease',
                    }}
                    className='accordion-sub-dot'
                  />
                  <ListItemText
                    primary={acc.label}
                    primaryTypographyProps={{
                      fontSize: '0.76rem',
                      fontWeight: 500,
                      noWrap: true,
                    }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Collapse>
        </Box>
      );
    })}
  </List>
);

// ── Mobile horizontal pill nav ─────────────────────────────────────────────────
const MobilePillNav = ({
  activePath,
  onNavigate,
}: {
  activePath: string;
  onNavigate: (path: string) => void;
}) => (
  <Box
    sx={{
      display: 'flex',
      gap: 0.75,
      px: 1.25,
      py: 0.875,
      overflowX: 'auto',
      borderBottom: '1px solid',
      borderColor: 'divider',
      bgcolor: 'background.paper',
      '&::-webkit-scrollbar': { display: 'none' },
      scrollbarWidth: 'none',
    }}
  >
    {VISIBLE_NAV_ITEMS.map(({ label, path, Icon, accent }) => {
      const isActive = activePath === path;
      return (
        <Box
          key={path}
          onClick={() => onNavigate(path)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            flexShrink: 0,
            px: 1.25,
            py: 0.5,
            borderRadius: 5,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            userSelect: 'none',
            bgcolor: isActive ? accent : 'grey.100',
            color: isActive ? 'white' : 'text.secondary',
            fontSize: '0.72rem',
            fontWeight: isActive ? 700 : 500,
            boxShadow: isActive ? '0 2px 8px ' + alpha(accent, 0.4) : 'none',
            '&:hover': {
              bgcolor: isActive ? accent : alpha(accent, 0.1),
              color: isActive ? 'white' : accent,
            },
            '&:active': { transform: 'scale(0.97)' },
          }}
        >
          <Icon sx={{ fontSize: '0.82rem' }} />
          <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
        </Box>
      );
    })}
  </Box>
);

// ── Section routes ─────────────────────────────────────────────────────────────
const ConfigRoutes = () => (
  <Suspense
    fallback={
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <Loader />
      </Box>
    }
  >
    <Routes>
      <Route index element={<Navigate to='general' replace />} />
      <Route path='general' element={<General />} />
      <Route path='ticket-types' element={<TicketTypes />} />
      <Route path='priorities' element={<Priorities />} />
      <Route path='statuses' element={<Statuses />} />
      <Route path='slas' element={<SLAs />} />
      <Route path='categorization' element={<Categorization />} />
      <Route path='consultant-profiles' element={<ConsultantProfiles />} />
      <Route path='approvals' element={<Approvals />} />
      <Route path='user-config' element={<UserConfig />} />
      <Route path='templates' element={<Templates />} />
      <Route path='reason-codes' element={<ReasonCodes />} />
      <Route path='calendars' element={<Calendars />} />
      <Route path='timesheets' element={<Timesheets />} />
      <Route path='reports' element={<Reports />} />
      <Route path='expenses' element={<Expenses />} />
      <Route path='*' element={<Navigate to='general' replace />} />
    </Routes>
  </Suspense>
);

// ── Accordion scroll helper ────────────────────────────────────────────────────

const scrollToAccordion = (accordionId: string) => {
  console.log('[Configuration] ▶ scrollToAccordion called:', accordionId);

  // Check if this is a tab-based accordion
  const tabTarget = TAB_TARGETS[accordionId];
  if (tabTarget) {
    console.log('[Configuration]   → tab-based, dispatching config:switch-tab →', tabTarget);
    // Navigate to the page if not already there
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('config:switch-tab', {
          detail: { tab: tabTarget.tab, accordionId },
        }),
      );
    }, 50);
  }

  // Small delay so the page is rendered before we scroll
  setTimeout(
    () => {
      const el = document.getElementById(accordionId);
      if (!el) return;

      // Find the nearest MUI Accordion wrapper — GenericAccordion renders
      // <Accordion id={...}> directly, and raw SLA accordions also use id.
      const accordionRoot = (el.closest('.MuiAccordion-root') as HTMLElement) || el;

      accordionRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });

      // If the accordion is collapsed, click the summary to expand it
      const summary = accordionRoot.querySelector(
        '.MuiAccordionSummary-root',
      ) as HTMLElement | null;
      if (summary) {
        const isExpanded = accordionRoot.getAttribute('aria-expanded') === 'true';
        if (!isExpanded) {
          summary.click();
        }
      }
    },
    tabTarget ? 200 : 150,
  );
};

// ── Main component ─────────────────────────────────────────────────────────────
const Configuration = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { collapsed } = useCollapse();
  const { isXS, isSM } = useDevice();

  const headerHeight = isXS ? 104 : 64;

  const sidebarWidth = isXS
    ? collapsed
      ? 68
      : 195
    : isSM
      ? collapsed
        ? 70
        : 200
      : collapsed
        ? 72
        : INNER_NAV_WIDTH;

  const isMobileLayout = isXS || isSM;
  const activePath = location.pathname;
  const [expandedPage, setExpandedPage] = React.useState<string | null>(null);

  const handlePageNavigate = React.useCallback(
    (path: string) => {
      if (activePath !== path) {
        navigate(path);
      }
      // Toggle accordion sub-items
      setExpandedPage((prev) => (prev === path ? null : path));
    },
    [navigate, activePath],
  );

  const handleAccordionClick = React.useCallback((accordionId: string) => {
    scrollToAccordion(accordionId);
  }, []);

  const handleTogglePage = React.useCallback((path: string) => {
    setExpandedPage((prev) => (prev === path ? null : path));
  }, []);

  return (
    <Box
      sx={{
        position: 'fixed',
        top: headerHeight,
        left: sidebarWidth,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'grey.50',
        transition: 'left 0.3s ease',
        overflow: 'hidden',
        zIndex: 100,
      }}
    >
      {/* ══ TOP BAR ══════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1,
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: 1.5,
            background: 'linear-gradient(135deg, #1e3a8a 0%, #7c3aed 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <TuneIcon sx={{ color: 'white', fontSize: '0.95rem' }} />
        </Box>
        <Typography variant='body2' fontWeight={700} color='text.primary'>
          Configuration
        </Typography>
      </Box>

      {/* ══ BODY: inner nav sidebar (desktop) + pill nav (mobile) + content ═══ */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: isMobileLayout ? 'column' : 'row',
          overflow: 'hidden',
        }}
      >
        {/* Desktop: persistent inner nav sidebar */}
        {!isMobileLayout && (
          <Box
            sx={{
              width: INNER_NAV_WIDTH,
              minWidth: INNER_NAV_WIDTH,
              flexShrink: 0,
              borderRight: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
              overflowX: 'hidden',
              boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
              '&::-webkit-scrollbar': { width: 3 },
              '&::-webkit-scrollbar-track': { background: 'transparent' },
              '&::-webkit-scrollbar-thumb': { background: 'rgba(0,0,0,0.12)', borderRadius: 4 },
            }}
          >
            <DesktopNavList
              activePath={activePath}
              onNavigate={handlePageNavigate}
              onAccordionClick={handleAccordionClick}
              expandedPage={expandedPage}
              onTogglePage={handleTogglePage}
            />
          </Box>
        )}

        {/* Mobile: horizontal scrollable pills */}
        {isMobileLayout && (
          <MobilePillNav activePath={activePath} onNavigate={handlePageNavigate} />
        )}

        {/* Content */}
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            bgcolor: 'grey.50',
            minWidth: 0,
            '&::-webkit-scrollbar': { width: 4 },
            '&::-webkit-scrollbar-track': { background: 'transparent' },
            '&::-webkit-scrollbar-thumb': { background: 'rgba(0,0,0,0.1)', borderRadius: 4 },
          }}
        >
          <ConfigRoutes />
        </Box>
      </Box>
    </Box>
  );
};

export default Configuration;
