import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, IconButton, Stack, Typography } from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import AddIcon from '@mui/icons-material/Add';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardDoubleArrowDownIcon from '@mui/icons-material/KeyboardDoubleArrowDown';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';
import { useAuth, useAppNavigation } from '@serviceops/hooks';
import { useAppRole } from '@serviceops/theme';
import { useGetLeaveBalanceQuery, useGetLeaveRequestsQuery } from '@serviceops/services';
import { answerQuestion, type BotLink, type BotReply } from './botKnowledge';
import { Tooltip } from '@serviceops/component';

export const BOT_NAME = 'Bot';

const GRADIENT = 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)';

export const BotAvatar = ({
  size,
  float = false,
  bordered = false,
}: {
  size: number;
  float?: boolean;
  bordered?: boolean;
}) => (
  <Box
    className={float ? 'airaBotAvatarFloat' : undefined}
    sx={{
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: '50%',
      background: GRADIENT,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 14px rgba(109,40,217,0.45)',
      border: bordered ? '3px solid #fff' : 'none',
      overflow: 'hidden',
    }}
  >
    <svg
      width={size * 0.64}
      height={size * 0.64}
      viewBox='0 0 100 100'
      aria-hidden
      focusable='false'
    >
      <line x1='50' y1='16' x2='50' y2='28' stroke='#fff' strokeWidth='4' strokeLinecap='round' />
      <circle cx='50' cy='12' r='5' fill='#fbbf24' className='airaBotLight' />
      <rect x='20' y='28' width='60' height='48' rx='18' fill='#ffffff' />
      <rect x='12' y='46' width='8' height='14' rx='4' fill='#ddd6fe' />
      <rect x='80' y='46' width='8' height='14' rx='4' fill='#ddd6fe' />
      <rect x='28' y='36' width='44' height='32' rx='12' fill='#6d28d9' />
      <circle cx='42' cy='50' r='5.5' fill='#fff' className='airaBotEye' />
      <circle cx='58' cy='50' r='5.5' fill='#fff' className='airaBotEye' />
      <path
        d='M42 60 Q50 66 58 60'
        stroke='#fff'
        strokeWidth='3.5'
        strokeLinecap='round'
        fill='none'
      />
    </svg>
  </Box>
);

export const BotIcon = ({ size = '1.25em', className }: { size?: string; className?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox='0 0 100 100'
    aria-hidden
    focusable='false'
    className={className}
    style={{ color: 'currentColor', display: 'block' }}
  >
    <line
      x1='50'
      y1='16'
      x2='50'
      y2='28'
      stroke='currentColor'
      strokeWidth='5'
      strokeLinecap='round'
    />
    <circle cx='50' cy='11' r='5.5' fill='currentColor' className='airaBotLight' />
    <rect
      x='20'
      y='28'
      width='60'
      height='48'
      rx='18'
      fill='none'
      stroke='currentColor'
      strokeWidth='6'
    />
    <line
      x1='20'
      y1='48'
      x2='20'
      y2='56'
      stroke='currentColor'
      strokeWidth='6'
      strokeLinecap='round'
    />
    <line
      x1='80'
      y1='48'
      x2='80'
      y2='56'
      stroke='currentColor'
      strokeWidth='6'
      strokeLinecap='round'
    />
    <circle cx='42' cy='50' r='6' fill='currentColor' className='airaBotEye' />
    <circle cx='58' cy='50' r='6' fill='currentColor' className='airaBotEye' />
    <path
      d='M42 60 Q50 67 58 60'
      stroke='currentColor'
      strokeWidth='5'
      strokeLinecap='round'
      fill='none'
    />
  </svg>
);

interface ChatMessage {
  id: number;
  from: 'user' | 'bot';
  text: string;
  links?: BotLink[];
}

/** One persisted conversation — the chatbot's history survives refreshes. */
interface PersistedSession {
  id: string;
  /** Derived title: first user message (truncated), else "New chat". */
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

/* Keep the 20 most recent conversations per user. */
const MAX_HISTORY_SESSIONS = 20;

/** Compact relative time for the history list ("now", "5m", "4d"). */
const formatCompactTime = (ts: number): string => {
  const diff = Math.max(0, Date.now() - ts);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d`;
  return new Date(ts).toLocaleDateString();
};

/** History-row title: the first thing the user said, truncated. */
const deriveTitle = (msgs: ChatMessage[]): string => {
  const first = msgs.find((m) => m.from === 'user');
  if (!first) return 'New chat';
  return first.text.length > 34 ? `${first.text.slice(0, 34)}…` : first.text;
};

const newSessionId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const HrChatbot = ({
  open,
  dismissed,
  onDismiss,
  onClose,
  onOpenChange,
}: {
  open: boolean;
  dismissed: boolean;
  onDismiss: () => void;
  onClose: () => void;
  onOpenChange: (o: boolean) => void;
}) => {
  const [minimized, setMinimized] = useState(false);
  const { user } = useAuth();
  const role = useAppRole();
  const { navigateToPath } = useAppNavigation();
  const { data: leaveBalance = [] } = useGetLeaveBalanceQuery();
  const { data: leaveRequests = [] } = useGetLeaveRequestsQuery();

  const fullName =
    user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'there';
  const firstName = fullName.split(' ')[0] || 'there';

  const userInitials =
    fullName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0]?.toUpperCase())
      .join('')
      .slice(0, 2) || 'U';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  /* Live-filter the history list by title / last message. */
  const [historyQuery, setHistoryQuery] = useState('');

  /* ── Persisted history (survives refresh) ──
     One storage bucket per user email; holds the last N conversations,
     newest first. The most recent is restored automatically on open. */
  const storageKey = `aira-bot-${(user?.email || 'guest').replace(/[^a-z0-9]/gi, '_')}`;
  const [history, setHistory] = useState<PersistedSession[]>([]);
  /* Sessions matching the search box (title or any message body). */
  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [history, historyQuery]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const loadedRef = useRef(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nextId = () => {
    idRef.current += 1;
    return idRef.current;
  };

  /* Restore the most recent conversation when the panel opens (or start a
     fresh greeting). Runs once per mount; subsequent opens keep the current
     in-memory conversation. */
  useEffect(() => {
    if (!open) return;
    setMinimized(false);
    setMaximized(false);
    setShowHistory(false);
    if (loadedRef.current) return;
    loadedRef.current = true;
    let saved: PersistedSession[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(saved)) saved = [];
    } catch {
      saved = [];
    }
    setHistory(saved);
    if (saved.length > 0) {
      const latest = saved[0];
      setActiveId(latest.id);
      setMessages(latest.messages);
      idRef.current = Math.max(0, ...latest.messages.map((m) => m.id));
    } else {
      // No saved history — start a fresh session (it gets persisted on the
      // first message, so the greeting shows up in history as "New chat").
      setActiveId(newSessionId());
      setMessages([
        { id: nextId(), from: 'bot', text: `Hi ${fullName}, how can I assist you today?` },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* Persist the active conversation (upsert by id, newest-first, capped).
     Only once the user has actually said something — a lone greeting must
     not create a junk "New chat" row in the history list. */
  useEffect(() => {
    if (!activeId || messages.length === 0) return;
    if (!messages.some((m) => m.from === 'user')) return;
    const now = Date.now();
    const title = deriveTitle(messages);
    const existing = history.find((s) => s.id === activeId);
    const next: PersistedSession[] = existing
      ? history.map((s) =>
          s.id === activeId ? { ...s, title: title || s.title, messages, updatedAt: now } : s,
        )
      : [
          { id: activeId, title: title || 'New chat', createdAt: now, updatedAt: now, messages },
          ...history,
        ];
    const capped = next.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_HISTORY_SESSIONS);
    setHistory(capped);
    try {
      localStorage.setItem(storageKey, JSON.stringify(capped));
    } catch {
      /* storage full / unavailable — history stays in-memory for this session */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const replyTo = useCallback(
    (text: string): BotReply => answerQuestion(text, firstName, role, leaveBalance, leaveRequests),
    [firstName, role, leaveBalance, leaveRequests],
  );

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      setMessages((m) => [...m, { id: nextId(), from: 'user', text }]);
      setInput('');
      setTyping(true);
      timerRef.current = setTimeout(() => {
        const reply = replyTo(text);
        setMessages((m) => [
          ...m,
          { id: nextId(), from: 'bot', text: reply.text, links: reply.links },
        ]);
        setTyping(false);
      }, 650);
    },
    [replyTo],
  );

  const handleMinimize = () => {
    setMinimized(true);
  };

  const handleExpand = () => {
    setMinimized(false);
  };

  /* Toggle the history drawer; reset the filter so the full list shows. */
  const toggleHistory = () => {
    setShowHistory((s) => {
      if (s) return false;
      setHistoryQuery('');
      return true;
    });
  };

  /* Start a brand-new conversation (from the history view's "+" button). */
  const startNewChat = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping(false);
    setActiveId(newSessionId());
    setMessages([
      { id: nextId(), from: 'bot', text: `Hi ${fullName}, how can I assist you today?` },
    ]);
    setShowHistory(false);
  };

  /* Reopen a previous conversation from the history list. */
  const loadSession = (id: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping(false);
    const found = history.find((s) => s.id === id);
    if (!found) return;
    setActiveId(found.id);
    setMessages(found.messages);
    idRef.current = Math.max(idRef.current, ...found.messages.map((m) => m.id));
    setShowHistory(false);
  };

  return (
    <>
      {/* ── Floating avatar + intro bubble (bottom-right). Hidden while the
          panel is open. The bubble's × hides only the bubble; the avatar
          stays so the user can reopen chat. ── */}
      {!open && (
        <Stack
          direction='row'
          alignItems='flex-end'
          justifyContent='flex-end'
          spacing={1.5}
          sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300 }}
        >
          {!dismissed && (
            <Box
              sx={{
                position: 'relative',
                minWidth: 220,
                maxWidth: 260,
                background: GRADIENT,
                borderRadius: '14px 14px 4px 14px',
                padding: '12px 30px 12px 14px',
                color: '#fff',
                boxShadow: '0 6px 18px rgba(109,40,217,0.45)',
              }}
            >
              <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
                Hi I am {BOT_NAME}, Ask me anything about ServiceOps.
              </Typography>
              <Box
                sx={{
                  position: 'absolute',
                  right: 10,
                  bottom: -6,
                  width: 12,
                  height: 12,
                  background: GRADIENT,
                  transform: 'rotate(45deg)',
                  borderRadius: 2,
                }}
              />
              <IconButton
                size='small'
                onClick={onDismiss}
                sx={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  width: 22,
                  height: 22,
                  p: 0,
                  color: 'rgba(255,255,255,0.85)',
                  bgcolor: 'rgba(255,255,255,0.18)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' },
                }}
              >
                <CloseIcon sx={{ fontSize: 13 }} />
              </IconButton>
            </Box>
          )}

          <Tooltip title={`Ask ${BOT_NAME} — ServiceOps assistant`} placement='left'>
            <Box
              onClick={() => onOpenChange(true)}
              sx={{
                position: 'relative',
                cursor: 'pointer',
                transition: 'transform 0.15s',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            >
              <BotAvatar size={62} float bordered />
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  bgcolor: '#22c55e',
                  border: '2px solid #fff',
                }}
              />
            </Box>
          </Tooltip>
        </Stack>
      )}

      {/* ── Chat panel ── */}
      {open && !minimized && (
        <Box
          sx={{
            position: 'fixed',
            top: maximized ? 16 : 'auto',
            left: maximized ? 16 : 'auto',
            right: maximized ? 16 : 20,
            bottom: maximized ? 16 : 20,
            width: maximized ? 'auto' : 360,
            maxWidth: maximized ? 'none' : 'calc(100vw - 32px)',
            height: maximized ? 'auto' : 500,
            maxHeight: maximized ? 'none' : 'calc(100vh - 40px)',
            zIndex: 1300,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 12px 40px rgba(30,42,94,0.35)',
            border: '1px solid #e5e7eb',
            backgroundColor: '#fff',
            transition: 'top 0.25s, left 0.25s, right 0.25s, bottom 0.25s',
          }}
        >
          {/* Header */}
          <Stack
            direction='row'
            alignItems='center'
            spacing={1}
            sx={{ background: GRADIENT, px: 1.5, py: 1.25, color: '#fff' }}
          >
            <BotAvatar size={34} bordered />
            <Typography sx={{ fontWeight: 700, fontSize: 15, flexGrow: 1 }}>
              Ask {BOT_NAME.toUpperCase()}
            </Typography>
            <Tooltip title='Chat history' placement='top'>
              <IconButton
                size='small'
                onClick={toggleHistory}
                sx={{
                  p: 0.25,
                  color: '#fff',
                  bgcolor: showHistory ? 'rgba(255,255,255,0.28)' : 'transparent',
                  '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.22)' },
                }}
              >
                <HistoryEduIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title='Minimize' placement='top'>
              <IconButton
                size='small'
                onClick={handleMinimize}
                sx={{ p: 0.25, color: '#fff', '&:hover': { color: '#fff' } }}
              >
                <KeyboardDoubleArrowDownIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={maximized ? 'Restore' : 'Maximize'} placement='top'>
              <IconButton
                size='small'
                onClick={() => setMaximized((m) => !m)}
                sx={{ p: 0.25, color: '#fff', '&:hover': { color: '#fff' } }}
              >
                {maximized ? (
                  <CloseFullscreenIcon sx={{ fontSize: 17 }} />
                ) : (
                  <OpenInFullIcon sx={{ fontSize: 17 }} />
                )}
              </IconButton>
            </Tooltip>
            <Tooltip title='Close' placement='top'>
              <IconButton
                size='small'
                onClick={onClose}
                sx={{ p: 0.25, color: '#fff', '&:hover': { color: '#fff' } }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Stack>

          {showHistory ? (
            /* ── Chat history list: previous conversations, one by one.
                 Filterable; click a row to reopen that conversation. ── */
            <Box sx={{ flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <Stack
                direction='row'
                alignItems='center'
                justifyContent='space-between'
                sx={{ px: 1.5, pt: 1.5, pb: 0.75, backgroundColor: '#fff' }}
              >
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#6d28d9',
                  }}
                >
                  Chat history
                </Typography>
                <Button
                  startIcon={<AddIcon sx={{ fontSize: 15 }} />}
                  onClick={startNewChat}
                  sx={{
                    p: 0.5,
                    px: 1,
                    borderRadius: 1,
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: '#6d28d9',
                    backgroundColor: 'transparent',
                    '&:hover': {
                      color: '#5b21b6',
                      backgroundColor: 'rgba(109,40,217,0.08)',
                    },
                  }}
                >
                  New chat
                </Button>
              </Stack>

              {/* Search — filters sessions by title or any message body */}
              <Box sx={{ px: 1.5, pb: 1, backgroundColor: '#fff' }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    height: 34,
                    border: '1px solid #e2e8f0',
                    borderRadius: 999,
                    px: 1.25,
                    backgroundColor: '#f8fafc',
                    transition: 'border-color 0.15s, box-shadow 0.15s, background-color 0.15s',
                    '&:focus-within': {
                      borderColor: '#8b5cf6',
                      backgroundColor: '#fff',
                      boxShadow: '0 0 0 3px rgba(139,92,246,0.15)',
                    },
                  }}
                >
                  <SearchIcon sx={{ fontSize: 15, color: '#94a3b8', flexShrink: 0 }} />
                  <input
                    value={historyQuery}
                    onChange={(e) => setHistoryQuery(e.target.value)}
                    placeholder='Search sessions...'
                    style={{
                      width: '100%',
                      border: 'none',
                      outline: 'none',
                      padding: '0',
                      fontSize: 13,
                      color: '#1e293b',
                      background: 'transparent',
                      fontFamily: 'inherit',
                    }}
                  />
                  {historyQuery && (
                    <Box
                      onClick={() => setHistoryQuery('')}
                      sx={{
                        flexShrink: 0,
                        cursor: 'pointer',
                        fontSize: 14,
                        color: '#94a3b8',
                        lineHeight: 1,
                        '&:hover': { color: '#475569' },
                      }}
                    >
                      ×
                    </Box>
                  )}
                </Box>
              </Box>

              {/* Scrollable session list */}
              <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, pb: 1.5, backgroundColor: '#fff' }}>
                {history.length === 0 ? (
                  <Box
                    sx={{
                      flexGrow: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography sx={{ fontSize: 13, color: '#94a3b8' }}>
                      No conversations yet.
                    </Typography>
                  </Box>
                ) : filteredHistory.length === 0 ? (
                  <Box
                    sx={{
                      flexGrow: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography sx={{ fontSize: 13, color: '#94a3b8' }}>
                      No sessions match “{historyQuery.trim()}”.
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {filteredHistory.map((s) => {
                      const isActive = s.id === activeId;
                      return (
                        <Box
                          key={s.id}
                          onClick={() => loadSession(s.id)}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            px: 1.25,
                            py: 0.75,
                            cursor: 'pointer',
                            position: 'relative',
                            borderRadius: 1.5,
                            border: isActive ? '1px solid #c4b5fd' : '1px solid transparent',
                            backgroundColor: isActive ? '#f5f3ff' : 'transparent',
                            transition: 'background-color 0.15s, border-color 0.15s',
                            '&:hover': { backgroundColor: '#faf5ff' },
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: 13,
                              fontWeight: isActive ? 600 : 500,
                              color: isActive ? '#4c1d95' : '#1e293b',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              minWidth: 0,
                              flexShrink: 1,
                            }}
                            title={s.title}
                          >
                            {s.title}
                          </Typography>
                          <Box sx={{ flexGrow: 1 }} />
                          <Typography sx={{ fontSize: 11, color: '#94a3b8', flexShrink: 0 }}>
                            {formatCompactTime(s.updatedAt)}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            <>
              {/* Messages */}
              <Box
                ref={scrollRef}
                sx={{
                  flexGrow: 1,
                  overflowY: 'auto',
                  px: 1.5,
                  py: 1.5,
                  backgroundColor: '#fafafa',
                }}
              >
                {messages.map((m) =>
                  m.from === 'bot' ? (
                    <Stack key={m.id} direction='row' spacing={1} sx={{ mb: 1.25 }}>
                      <Box sx={{ flexShrink: 0, mt: 0.25 }}>
                        <BotAvatar size={28} />
                      </Box>
                      <Box sx={{ maxWidth: '78%', minWidth: 0 }}>
                        <Box
                          sx={{
                            backgroundColor: '#fff',
                            border: '1px solid #e5e7eb',
                            borderRadius: '4px 14px 14px 14px',
                            px: 1.25,
                            py: 0.9,
                            whiteSpace: 'pre-line',
                          }}
                        >
                          <Typography sx={{ fontSize: 13, color: '#1e293b', lineHeight: 1.45 }}>
                            {m.text}
                          </Typography>
                        </Box>
                        {m.links && m.links.length > 0 && (
                          <Stack
                            direction='row'
                            spacing={0.5}
                            sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}
                          >
                            {m.links.map((l) => (
                              <Stack
                                key={l.path}
                                direction='row'
                                spacing={0.5}
                                alignItems='center'
                                onClick={() => navigateToPath(l.path)}
                                sx={{
                                  cursor: 'pointer',
                                  border: '1px solid #c4b5fd',
                                  borderRadius: 999,
                                  px: 1.25,
                                  py: 0.4,
                                  backgroundColor: '#f5f3ff',
                                  transition: 'background-color 0.15s',
                                  '&:hover': { backgroundColor: '#ede9fe' },
                                }}
                              >
                                <OpenInNewIcon sx={{ fontSize: 13, color: '#6d28d9' }} />
                                <Typography
                                  sx={{ fontSize: 12, fontWeight: 600, color: '#6d28d9' }}
                                >
                                  {l.label}
                                </Typography>
                              </Stack>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Stack>
                  ) : (
                    <Stack
                      key={m.id}
                      direction='row'
                      spacing={1}
                      justifyContent='flex-end'
                      sx={{ mb: 1.25 }}
                    >
                      <Box
                        sx={{
                          backgroundColor: '#eef2ff',
                          border: '1px solid #e0e7ff',
                          borderRadius: '14px 4px 14px 14px',
                          px: 1.25,
                          py: 0.9,
                          maxWidth: '78%',
                        }}
                      >
                        <Typography sx={{ fontSize: 13, color: '#1e293b', lineHeight: 1.45 }}>
                          {m.text}
                        </Typography>
                      </Box>
                      <Avatar
                        sx={{
                          width: 28,
                          height: 28,
                          bgcolor: '#1e2a5e',
                          fontSize: 11,
                          fontWeight: 700,
                          flexShrink: 0,
                          mt: 0.25,
                        }}
                      >
                        {userInitials}
                      </Avatar>
                    </Stack>
                  ),
                )}

                {typing && (
                  <Stack direction='row' spacing={1} alignItems='center' sx={{ mb: 1.25 }}>
                    <BotAvatar size={28} />
                    <Box
                      sx={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '4px 14px 14px 14px',
                        px: 1.5,
                        py: 1,
                        display: 'flex',
                        gap: 0.75,
                      }}
                    >
                      {[0, 1, 2].map((i) => (
                        <Box
                          key={i}
                          className='airaDot'
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: '#c4b5fd',
                            animationDelay: `${i * 0.2}s`,
                          }}
                        />
                      ))}
                    </Box>
                  </Stack>
                )}
              </Box>

              {/* Input row */}
              <Stack
                direction='row'
                alignItems='center'
                spacing={0.75}
                sx={{ p: 1.25, backgroundColor: '#fff', borderTop: '1px solid #e5e7eb' }}
              >
                <Tooltip title='Attach file' placement='top'>
                  <IconButton size='small' sx={{ color: '#6d28d9' }}>
                    <AttachFileIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
                <Box
                  component='label'
                  sx={{
                    flexGrow: 1,
                    display: 'flex',
                    alignItems: 'center',
                    border: '1px solid #e5e7eb',
                    borderRadius: 999,
                    px: 1.5,
                    '&:focus-within': {
                      borderColor: '#8b5cf6',
                      boxShadow: '0 0 0 2px rgba(139,92,246,0.2)',
                    },
                  }}
                >
                  <input
                    className='airaChatInput'
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        send(input);
                      }
                    }}
                    placeholder='Type a message...'
                    style={{
                      width: '100%',
                      border: 'none',
                      outline: 'none',
                      padding: '8px 0',
                      fontSize: 13,
                      color: '#1e293b',
                      background: 'transparent',
                      fontFamily: 'inherit',
                    }}
                  />
                </Box>
                <Tooltip title='Send' placement='top'>
                  <IconButton
                    size='small'
                    disabled={!input.trim()}
                    onClick={() => send(input)}
                    sx={{
                      width: 36,
                      height: 36,
                      p: 0,
                      bgcolor: '#312e81',
                      color: '#fff',
                      '&:hover': { bgcolor: '#3730a3' },
                      '&:disabled': { bgcolor: '#cbd5e1', color: '#fff' },
                    }}
                  >
                    <SendIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                </Tooltip>
              </Stack>
            </>
          )}
        </Box>
      )}

      {/* ── Minimized state: only the bot avatar, click to expand ── */}
      {open && minimized && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1300,
            cursor: 'pointer',
          }}
          onClick={handleExpand}
        >
          <Tooltip title={`Ask ${BOT_NAME} — ServiceOps assistant`} placement='left'>
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
              <BotAvatar size={62} float bordered />
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  bgcolor: '#22c55e',
                  border: '2px solid #fff',
                }}
              />
            </Box>
          </Tooltip>
        </Box>
      )}

      <Box component='style'>
        {`
          @keyframes airaDot {
            0%, 60%, 100% { opacity: 0.35; transform: translateY(0); }
            30% { opacity: 1; transform: translateY(-3px); }
          }
          .airaDot { animation: airaDot 1s infinite; }

          @keyframes airaBotFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-6px); }
          }
          .airaBotAvatarFloat { animation: airaBotFloat 3s ease-in-out infinite; }

          @keyframes airaBlink {
            0%, 92%, 100% { transform: scaleY(1); }
            96% { transform: scaleY(0.1); }
          }
          .airaBotEye {
            transform-origin: 50% 50%;
            transform-box: fill-box;
            animation: airaBlink 4.5s ease-in-out infinite;
          }

          @keyframes airaPulse {
            0%, 100% { opacity: 0.45; }
            50% { opacity: 1; }
          }
          .airaBotLight { animation: airaPulse 2s ease-in-out infinite; }

          .airaChatInput::placeholder { color: #94a3b8; }
        `}
      </Box>
    </>
  );
};

export default HrChatbot;
