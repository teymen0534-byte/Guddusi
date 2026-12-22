import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Gamepad2,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import mediaArtImage from './assets/images/media_art_image_clean.jpg';
import mediaArtMusic from './assets/images/media_art_music_clean.jpg';
import mediaArtVideo from './assets/images/media_art_video_1797668038591.jpg';
import { AgentMark, BrandMark } from './components/BrandMark';
import { AppBuilderModal } from './components/AppBuilderModal';
import { ArcadeScreen, detectArcadeGameCommand } from './components/ArcadeScreen';
import { ChatComposer } from './components/ChatComposer';
import { GameBackdrop } from './components/GameBackdrop';
import { GamesModal } from './components/GamesModal';
import { KidsGamesHub } from './components/KidsGamesHub';
import { MediaStudioModal, type MediaGenerateOptions } from './components/MediaStudioModal';
import { MessageItem } from './components/MessageItem';
import { ModeSwitcher } from './components/ModeSwitcher';
import { PinLockScreen } from './components/PinLockScreen';
import { SecurityModal } from './components/SecurityModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import { TaskModeWorkspace } from './components/TaskModeWorkspace';
import { ToolsModal } from './components/ToolsModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSpeech } from './hooks/useSpeech';
import { useWakeWord } from './hooks/useWakeWord';
import { ambientMusic } from './lib/ambientMusic';
import { retroMusic } from './lib/retroMusic';
import {
  initGmailAuth,
  signInWithGoogleForGmail,
  signOutGmail,
} from './lib/gmailAuth';
import { detectAppBuilderIntent } from './lib/appConverter';
import {
  convertCurrency,
  detectCurrencyQuery,
  detectTranslateQuery,
  detectWeatherQuery,
  fetchWeather,
  formatCurrencyReply,
  formatWeatherReply,
} from './lib/dailyTools';
import {
  buildLocalSessionSummary,
  buildMemoryContextString,
  loadPersonalMemory,
  savePersonalMemory,
  type PersonalMemory,
} from './lib/memory';
import {
  createReminder,
  loadReminders,
  parseReminderCommand,
  playReminderChime,
  saveReminders,
  tryShowNotification,
  type ReminderItem,
} from './lib/reminders';
import {
  appendSecurityEvent,
  createSecurityEvent,
  loadSecurityState,
  saveSecurityState,
  scanChatMessageForThreats,
  type SecurityEvent,
  type SecurityState,
} from './lib/security';
import {
  GAME_LIST,
  detectGameCommand,
  loadGameStats,
  processGameTurn,
  recordGameProgress,
  startGame,
  type ActiveGameState,
  type GameStats,
  type GameTurnResult,
} from './lib/games';
import { generateFreeMusic } from './lib/freeMusic';
import { generateFreeVideo } from './lib/freeVideo';
import {
  generateGuddusiReply,
  getInsultReply,
  tryLocalUtilityReply,
} from './lib/guddusiEngine';
import { detectLinkOrVideoRequest } from './lib/linkOpener';
import { detectMediaIntent } from './lib/mediaIntent';
import { generateFreeImage } from './lib/mediaScene';
import { getBgPalette } from './lib/appearance';
import {
  PERSONA_CONFIGS,
  saveActivePersona,
} from './lib/personas';
import {
  clearAgentData,
  createEmptyAgentSession,
  createEmptyDebateSession,
  createEmptySession,
  createId,
  deriveSessionTitle,
  ensureFreshTopSession,
  loadAgentSessions,
  loadAppearanceSettings,
  loadDebateSessions,
  loadNotes,
  loadPinRecord,
  loadSessions,
  loadTheme,
  saveAgentSessions,
  saveAppearanceSettings,
  saveDebateSessions,
  saveNotes,
  saveSessions,
  saveTheme,
} from './lib/storage';
import type {
  AppMode,
  AppearanceSettings,
  ArcadeGameId,
  ChatMessage,
  ChatSession,
  GameId,
  LinkAction,
  MediaKind,
  PersonaId,
  PinRecord,
  SpeechStyle,
  ThemeMode,
} from './types';

const NORMAL_PROMPTS: ReadonlyArray<string> = [
  'Nasılsın?',
  "İstanbul'da saat kaç?",
  'Not al: süt al',
  'Oyun oynayalım',
  'Resfebe oyna',
];

const AGENT_PROMPTS: ReadonlyArray<string> = [
  'Bugünümü verimli planla',
  'Kısa bir teşekkür mesajı yaz',
  'Odaklanmak için 3 öneri ver',
  'Önemli bir toplantıya nasıl hazırlanırım?',
];

const DEBATE_PROMPTS: ReadonlyArray<string> = [
  'Bence yapay zeka abartılıyor',
  'İstanbul mu daha iyi Ankara mı?',
  'Sabah erken kalkmak gereksiz bence',
  'Türkiye’de saat kaç söyle bakalım!',
];

export default function App() {
  const [initialState] = useState(() => {
    // Always open Guddusi with a brand-new empty chat while keeping all old chats saved
    const normal = ensureFreshTopSession(loadSessions(), createEmptySession);
    const agent = loadAgentSessions();
    const debate = loadDebateSessions();
    return {
      normalSessions: normal,
      normalActiveId: normal[0].id,
      agentSessions: agent,
      agentActiveId: agent[0].id,
      debateSessions: debate,
      debateActiveId: debate[0].id,
    };
  });

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearanceSettings());
  const [mode, setMode] = useState<AppMode>('normal');
  // Always launch into Guddusi Normal Mode with a fresh chat
  const [activePersona, setActivePersona] = useState<PersonaId>('guddusi');
  const [sessions, setSessions] = useState<ChatSession[]>(initialState.normalSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialState.normalActiveId);
  const [agentSessions, setAgentSessions] = useState<ChatSession[]>(initialState.agentSessions);
  const [activeAgentSessionId, setActiveAgentSessionId] = useState<string>(
    initialState.agentActiveId,
  );
  const [debateSessions, setDebateSessions] = useState<ChatSession[]>(initialState.debateSessions);
  const [activeDebateSessionId, setActiveDebateSessionId] = useState<string>(
    initialState.debateActiveId,
  );
  const [notes, setNotes] = useState<string[]>(() => loadNotes());
  const [pinRecord, setPinRecord] = useState<PinRecord | null>(() => loadPinRecord());
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [appBuilderOpen, setAppBuilderOpen] = useState(false);
  const [appBuilderPrefill, setAppBuilderPrefill] = useState('');
  const [securityState, setSecurityState] = useState<SecurityState>(() => loadSecurityState());
  const [reminders, setReminders] = useState<ReminderItem[]>(() => loadReminders());
  const [memory, setMemory] = useState<PersonalMemory>(() => loadPersonalMemory());
  const [gameStats, setGameStats] = useState<GameStats>(() => loadGameStats());
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailNotice, setGmailNotice] = useState<string | null>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [activeArcadeGame, setActiveArcadeGame] = useState<ArcadeGameId | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [generatingMediaKind, setGeneratingMediaKind] = useState<MediaKind | null>(null);
  const [ambientMuted, setAmbientMuted] = useState(false);
  const [retroMuted, setRetroMuted] = useState(false);
  const [activeGame, setActiveGame] = useState<ActiveGameState | null>(null);
  const [gameTimeLeft, setGameTimeLeft] = useState<number | null>(null);
  const [isReplying, setIsReplying] = useState(false);
  const [replyStatus, setReplyStatus] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const sendMessageRef = useRef<(text: string) => void>(() => {});
  const didAutoGreetRef = useRef(false);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.length = 0;
    };
  }, []);

  const isAgentMode = mode === 'agent';
  const isDebateMode = mode === 'debate';
  const isTaskMode = mode === 'task';
  const personaConfig = PERSONA_CONFIGS[activePersona];
  const isKidsGamesOnlyMode = !isAgentMode && !isDebateMode && !isTaskMode && personaConfig.isKids;

  const [composerText, setComposerText] = useState('');
  const [inputFocusTrigger, setInputFocusTrigger] = useState(0);
  const composerTextRef = useRef('');
  const dictationSessionRef = useRef<{ sessionId: number; base: string; userEdited: boolean } | null>(
    null,
  );

  const handleComposerChange = useCallback((nextValue: string) => {
    composerTextRef.current = nextValue;
    if (dictationSessionRef.current) {
      dictationSessionRef.current.userEdited = true;
    }
    setComposerText(nextValue);
  }, []);

  const applyDictationText = useCallback(
    (text: string, meta: { sessionId: number; isFinal: boolean; isConversation: boolean }) => {
      if (meta.isConversation) return;
      const clean = text.trim();
      if (!clean) return;

      const current = dictationSessionRef.current;
      let base: string;
      if (current && current.sessionId === meta.sessionId) {
        if (current.userEdited) return;
        base = current.base;
      } else {
        base = composerTextRef.current.trimEnd();
        dictationSessionRef.current = {
          sessionId: meta.sessionId,
          base,
          userEdited: false,
        };
      }

      const next = base ? `${base} ${clean}` : clean;
      composerTextRef.current = next;
      setComposerText(next);
      if (meta.isFinal) {
        setInputFocusTrigger((n) => n + 1);
      }
    },
    [],
  );

  const speech = useSpeech({
    isAgentMode,
    enhancedKidsListening: false,
    personaName: isDebateMode ? 'Guddusi' : personaConfig.name,
    onLiveTranscript: applyDictationText,
    onFinalTranscript: (transcript, meta) => {
      if (meta?.isConversation) {
        sendMessageRef.current(transcript);
      } else {
        const clean = transcript.trim();
        if (clean) {
          applyDictationText(clean, {
            sessionId: typeof meta?.draftId === 'number' ? meta.draftId : Date.now(),
            isFinal: true,
            isConversation: false,
          });
        }
      }
    },
  });

  const wakeWord = useWakeWord({
    paused:
      speech.isListening ||
      speech.isSpeaking ||
      speech.isLoadingSpeech ||
      speech.conversationMode ||
      isKidsGamesOnlyMode ||
      isTaskMode ||
      pinPromptOpen,
    onWake: (trailingCommand) => {
      const cmd = trailingCommand.trim();
      if (cmd) {
        const next = composerTextRef.current.trimEnd()
          ? `${composerTextRef.current.trimEnd()} ${cmd}`
          : cmd;
        composerTextRef.current = next;
        dictationSessionRef.current = null;
        setComposerText(next);
        setInputFocusTrigger((n) => n + 1);
        return;
      }
      if (speech.voiceEnabled) {
        void speech.speak('Buyur abi, dinliyorum!', `wake_${Date.now()}`, {
          listenAfter: true,
        });
      } else {
        speech.startListening();
      }
    },
  });

  const isGameMode = Boolean(activeGame || gamesOpen || activeArcadeGame);

  // Start ultra-quiet soothing ambient music whenever Media Studio is open or generating media
  useEffect(() => {
    if (mediaOpen || generatingMediaKind !== null) {
      ambientMusic.start();
    } else {
      ambientMusic.stop();
    }
  }, [mediaOpen, generatingMediaKind]);

  // Play upbeat retro 8-bit arcade music during Game Mode (yields to Media Studio ambient music)
  useEffect(() => {
    if (isGameMode && !mediaOpen && generatingMediaKind === null && !activeArcadeGame) {
      retroMusic.start();
    } else {
      retroMusic.stop();
    }
  }, [isGameMode, mediaOpen, generatingMediaKind, activeArcadeGame]);

  useEffect(() => {
    ambientMusic.setMuted(ambientMuted);
  }, [ambientMuted]);

  useEffect(() => {
    retroMusic.setMuted(retroMuted);
  }, [retroMuted]);

  useEffect(() => {
    ambientMusic.setDucked(speech.isSpeaking);
    retroMusic.setDucked(speech.isSpeaking);
  }, [speech.isSpeaking]);

  useEffect(() => {
    return () => {
      ambientMusic.stop();
      retroMusic.stop();
    };
  }, []);

  const effectiveDark = isAgentMode || isDebateMode || pinPromptOpen || theme === 'dark';

  // Sync dark class and theme-color meta tag
  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        isAgentMode || pinPromptOpen
          ? '#000000'
          : isDebateMode
            ? '#991B1B'
            : isTaskMode
              ? '#047857'
              : activePersona === 'cilek'
                ? '#E11D48'
                : activePersona === 'aslan'
                  ? '#0284C7'
                  : theme === 'dark'
                    ? '#0C0E12'
                    : '#0F172A',
      );
    }
  }, [activePersona, effectiveDark, isAgentMode, isDebateMode, isTaskMode, pinPromptOpen, theme]);

  useEffect(() => {
    saveActivePersona(activePersona);
  }, [activePersona]);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveAppearanceSettings(appearance);
  }, [appearance]);

  useEffect(() => {
    saveSecurityState(securityState);
  }, [securityState]);

  useEffect(() => {
    saveReminders(reminders);
  }, [reminders]);

  useEffect(() => {
    savePersonalMemory(memory);
  }, [memory]);

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (user) => {
        setGmailEmail(user.email);
        setGmailConnected(true);
        setGmailNotice(null);
      },
      () => {
        setGmailEmail(null);
        setGmailConnected(false);
      },
    );
    return unsubscribe;
  }, []);

  const handleConnectGmail = useCallback(async () => {
    setGmailBusy(true);
    setGmailNotice(null);
    try {
      const { user } = await signInWithGoogleForGmail();
      setGmailEmail(user.email);
      setGmailConnected(true);
      setSecurityState((prev) =>
        appendSecurityEvent(
          prev,
          createSecurityEvent(
            'mode',
            'safe',
            'Gmail hesabı bağlandı',
            `${user.email || 'Google hesabı'} doğrulama ve güvenlik uyarıları için bağlandı.`,
          ),
        ),
      );
    } catch (err) {
      setGmailNotice(
        err instanceof Error && err.message
          ? 'Google girişi iptal edildi veya pencere engellendi. Açılır pencerelere izin verip tekrar dene.'
          : 'Gmail bağlantısı tamamlanamadı.',
      );
    } finally {
      setGmailBusy(false);
    }
  }, []);

  const handleDisconnectGmail = useCallback(async () => {
    await signOutGmail().catch(() => {});
    setGmailEmail(null);
    setGmailConnected(false);
    setGmailNotice(null);
  }, []);

  const handleAddReminder = useCallback((text: string, dueAt: number) => {
    const item = createReminder(text, dueAt);
    setReminders((prev) => [...prev, item].sort((a, b) => a.dueAt - b.dueAt));
  }, []);

  const handleDeleteReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleUpdateMemory = useCallback((next: PersonalMemory) => {
    setMemory(next);
  }, []);

  const handleToggleSecurityEnabled = useCallback(() => {
    setSecurityState((prev) => {
      const nextEnabled = !prev.enabled;
      return appendSecurityEvent(
        { ...prev, enabled: nextEnabled },
        createSecurityEvent(
          'mode',
          'safe',
          nextEnabled ? 'Güvenlik Modu etkinleştirildi' : 'Güvenlik Modu kapatıldı',
          nextEnabled
            ? 'Sohbet içi bağlantı ve tehdit denetimi aktif.'
            : 'Otomatik bağlantı denetimi duraklatıldı.',
        ),
      );
    });
  }, []);

  const handleToggleAutoScanChat = useCallback(() => {
    setSecurityState((prev) => ({ ...prev, autoScanChat: !prev.autoScanChat }));
  }, []);

  const handleSaveTrustedDevice = useCallback(
    (device: SecurityState['trustedDevice'], event: SecurityEvent) => {
      setSecurityState((prev) => appendSecurityEvent({ ...prev, trustedDevice: device }, event));
    },
    [],
  );

  const handleLogSecurityEvent = useCallback((event: SecurityEvent) => {
    setSecurityState((prev) => appendSecurityEvent(prev, event));
  }, []);

  const handleClearSecurityLogs = useCallback(() => {
    setSecurityState((prev) => ({ ...prev, events: [] }));
  }, []);

  const handleUpdateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setAppearance((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveAgentSessions(agentSessions);
  }, [agentSessions]);

  useEffect(() => {
    saveDebateSessions(debateSessions);
  }, [debateSessions]);

  const currentSessions = isAgentMode
    ? agentSessions
    : isDebateMode
      ? debateSessions
      : sessions;
  const currentActiveId = isAgentMode
    ? activeAgentSessionId
    : isDebateMode
      ? activeDebateSessionId
      : activeSessionId;

  const activeSession = useMemo(
    () => currentSessions.find((s) => s.id === currentActiveId) ?? currentSessions[0],
    [currentSessions, currentActiveId],
  );

  const getSessionSetter = useCallback(
    (targetMode: AppMode) =>
      targetMode === 'agent'
        ? setAgentSessions
        : targetMode === 'debate'
          ? setDebateSessions
          : setSessions,
    [],
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [activeSession?.messages.length, isReplying, mode]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveGame(null);
    if (isAgentMode) {
      const fresh = createEmptyAgentSession();
      setAgentSessions((prev) => [fresh, ...prev]);
      setActiveAgentSessionId(fresh.id);
    } else if (isDebateMode) {
      const fresh = createEmptyDebateSession();
      setDebateSessions((prev) => [fresh, ...prev]);
      setActiveDebateSessionId(fresh.id);
    } else {
      const fresh = createEmptySession();
      setSessions((prev) => [fresh, ...prev]);
      setActiveSessionId(fresh.id);
    }
  }, [isAgentMode, isDebateMode]);

  const handleSelectSession = useCallback(
    (id: string) => {
      speech.stopSpeaking();
      setActiveGame(null);
      if (isAgentMode) {
        setActiveAgentSessionId(id);
      } else if (isDebateMode) {
        setActiveDebateSessionId(id);
      } else {
        setActiveSessionId(id);
        setActivePersona('guddusi');
      }
    },
    [isAgentMode, isDebateMode, speech],
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      if (isAgentMode) {
        setAgentSessions((prev) => {
          const remaining = prev.filter((s) => s.id !== id);
          if (remaining.length === 0) {
            const fresh = createEmptyAgentSession();
            setActiveAgentSessionId(fresh.id);
            return [fresh];
          }
          if (id === activeAgentSessionId) {
            setActiveAgentSessionId(remaining[0].id);
          }
          return remaining;
        });
      } else if (isDebateMode) {
        setDebateSessions((prev) => {
          const remaining = prev.filter((s) => s.id !== id);
          if (remaining.length === 0) {
            const fresh = createEmptyDebateSession();
            setActiveDebateSessionId(fresh.id);
            return [fresh];
          }
          if (id === activeDebateSessionId) {
            setActiveDebateSessionId(remaining[0].id);
          }
          return remaining;
        });
      } else {
        setSessions((prev) => {
          const remaining = prev.filter((s) => s.id !== id);
          if (remaining.length === 0) {
            const fresh = createEmptySession();
            setActiveSessionId(fresh.id);
            return [fresh];
          }
          if (id === activeSessionId) {
            setActiveSessionId(remaining[0].id);
          }
          return remaining;
        });
      }
    },
    [activeAgentSessionId, activeDebateSessionId, activeSessionId, isAgentMode, isDebateMode],
  );

  const handleAddNote = useCallback((note: string) => {
    setNotes((prev) => {
      const next = [...prev, note];
      saveNotes(next);
      return next;
    });
  }, []);

  const handleDeleteNote = useCallback((index: number) => {
    setNotes((prev) => {
      const next = prev.filter((_, i) => i !== index);
      saveNotes(next);
      return next;
    });
  }, []);

  const handleClearNotes = useCallback(() => {
    setNotes([]);
    saveNotes([]);
  }, []);

  const handleClearChats = useCallback(() => {
    setActiveGame(null);
    if (isAgentMode) {
      const fresh = createEmptyAgentSession();
      setAgentSessions([fresh]);
      setActiveAgentSessionId(fresh.id);
      saveAgentSessions([fresh]);
    } else if (isDebateMode) {
      const fresh = createEmptyDebateSession();
      setDebateSessions([fresh]);
      setActiveDebateSessionId(fresh.id);
      saveDebateSessions([fresh]);
    } else {
      const fresh = createEmptySession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      saveSessions([fresh]);
    }
  }, [isAgentMode, isDebateMode]);

  const handleToggleAgentMode = useCallback(() => {
    speech.stopSpeaking();
    speech.stopListening();
    setActiveGame(null);

    if (mode === 'agent') {
      setMode('normal');
      return;
    }

    // If user explicitly turned off Agent Mode PIN in Settings, open directly
    if (pinRecord !== null && !pinRecord.enabled) {
      setMode('agent');
      if (speech.voiceEnabled) {
        void speech.speak('Ajan Modu açıldı. Buyur abi, ne yapıyoruz?', 'agent_unlock', {
          overrideStyle: 'fisilti',
        });
      }
      return;
    }

    // Otherwise always require the 4-digit numeric PIN for Agent Mode
    setPinPromptOpen(true);
  }, [mode, pinRecord, speech]);

  const handleAgentUnlocked = useCallback(
    (updatedRecord?: PinRecord) => {
      if (updatedRecord) {
        setPinRecord(updatedRecord);
      }
      setActiveGame(null);
      setPinPromptOpen(false);
      setMode('agent');
      if (speech.voiceEnabled) {
        void speech.speak('Ajan Modu açıldı. Buyur abi, ne yapıyoruz?', 'agent_unlock', {
          overrideStyle: 'fisilti',
        });
      }
    },
    [speech],
  );

  const handleSelectNormalMode = useCallback(() => {
    speech.stopSpeaking();
    speech.stopListening();
    setSecurityOpen(false);
    setActiveArcadeGame(null);
    setActivePersona('guddusi');
    saveActivePersona('guddusi');
    setMode('normal');
  }, [speech]);

  const handleSelectDebateMode = useCallback(() => {
    speech.stopSpeaking();
    speech.stopListening();
    setSecurityOpen(false);
    setActiveGame(null);
    setActiveArcadeGame(null);
    setActivePersona('guddusi');
    setMode('debate');
    const first = debateSessions[0];
    if (first && speech.voiceEnabled && !first.messages.some((m) => m.sender === 'user')) {
      void speech.speak(first.messages[0].text, first.messages[0].id, {
        overrideStyle: 'kalin',
      });
    }
  }, [debateSessions, speech]);

  const handleSelectTaskMode = useCallback(() => {
    speech.stopSpeaking();
    speech.stopListening();
    setSecurityOpen(false);
    setActiveGame(null);
    setActiveArcadeGame(null);
    setActivePersona('guddusi');
    setMode('task');
  }, [speech]);

  const handleSelectAgentMode = useCallback(() => {
    setSecurityOpen(false);
    setActiveArcadeGame(null);
    if (mode === 'agent') return;
    handleToggleAgentMode();
  }, [handleToggleAgentMode, mode]);

  const handleOpenSecurity = useCallback(() => {
    setSecurityOpen(true);
  }, []);

  const handleSelectPersona = useCallback(
    (id: PersonaId) => {
      const nextConfig = PERSONA_CONFIGS[id];
      speech.stopSpeaking();
      speech.stopListening();
      setActiveGame(null);
      setActiveArcadeGame(null);
      setSecurityOpen(false);
      setActivePersona(id);
      saveActivePersona(id);
      setMode('normal');
      if (id === 'guddusi') {
        speech.updateVoiceSettings({
          voice: nextConfig.defaultVoice,
          style: nextConfig.defaultStyle,
        });
      }
      // For Çilek Kız and Aslan Çocuk: close Guddusi's active chat from view while keeping
      // all Guddusi sessions completely untouched & saved in localStorage; render games-only hub!
    },
    [speech],
  );

  const handleResetAgent = useCallback(() => {
    clearAgentData();
    const fresh = createEmptyAgentSession();
    setPinRecord(null);
    setAgentSessions([fresh]);
    setActiveAgentSessionId(fresh.id);
    setMode('normal');
  }, []);

  const appendGameMessage = useCallback(
    (turn: GameTurnResult, targetSessionId: string, targetMode: AppMode, prevScore = 0, gameIdOverride?: GameId) => {
      const updateList = getSessionSetter(targetMode);
      const botMsg: ChatMessage = {
        id: createId('m'),
        sender: 'bot',
        text: turn.text,
        timestamp: Date.now(),
        kind: 'game',
        gameTag: turn.gameTag,
        rebusTiles: turn.rebusTiles,
        emojiClue: turn.emojiClue,
      };
      if (turn.nextState) {
        const delta = Math.max(0, turn.nextState.score - prevScore);
        if (delta > 0 || turn.nextState.streak > 0) {
          setGameStats((prev) =>
            recordGameProgress(
              prev,
              turn.nextState!.id,
              delta,
              turn.nextState!.score,
              turn.nextState!.streak,
              false,
            ),
          );
        }
      } else if (gameIdOverride && prevScore > 0) {
        setGameStats((prev) => recordGameProgress(prev, gameIdOverride, 0, prevScore, 0, false));
      }
      setActiveGame(turn.nextState);
      if (turn.nextState) {
        retroMusic.unlockAndResume();
      } else {
        setGameTimeLeft(null);
      }
      updateList((prev) =>
        prev.map((session) => {
          if (session.id !== targetSessionId) return session;
          return {
            ...session,
            updatedAt: Date.now(),
            messages: [...session.messages, botMsg],
          };
        }),
      );
      if (speech.voiceEnabled) {
        void speech.speak(botMsg.text, botMsg.id, {
          listenAfter: speech.conversationMode,
          overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
        });
      }
    },
    [speech],
  );

  // Fire due reminders every 5 seconds
  const activeSessionRef = useRef(activeSession);
  const modeRef = useRef(mode);
  const speechRef = useRef(speech);
  useEffect(() => {
    activeSessionRef.current = activeSession;
    modeRef.current = mode;
    speechRef.current = speech;
  }, [activeSession, mode, speech]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setReminders((prev) => {
        const due = prev.filter((r) => !r.fired && r.dueAt <= now);
        if (due.length === 0) return prev;
        const dueIds = new Set(due.map((r) => r.id));
        const targetSession = activeSessionRef.current;
        const targetMode = modeRef.current;
        const updateList = getSessionSetter(targetMode);
        due.forEach((r) => {
          playReminderChime();
          tryShowNotification('Guddusi Hatırlatıcı', r.text);
          const msg: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: `⏰ Hatırlatıcı zamanı abi: ${r.text}`,
            timestamp: Date.now(),
            kind: 'chat',
          };
          if (targetSession) {
            updateList((list) =>
              list.map((s) =>
                s.id === targetSession.id
                  ? { ...s, updatedAt: Date.now(), messages: [...s.messages, msg] }
                  : s,
              ),
            );
          }
          if (speechRef.current.voiceEnabled) {
            void speechRef.current.speak(`Hatırlatıcı zamanı: ${r.text}`, msg.id, {
              overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
            });
          }
        });
        return prev.map((r) => (dueIds.has(r.id) ? { ...r, fired: true } : r));
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // 60-second timed game countdown
  useEffect(() => {
    if (!activeGame?.timedMode || !activeGame.endsAt) {
      setGameTimeLeft(null);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((activeGame.endsAt! - Date.now()) / 1000));
      setGameTimeLeft(left);
      if (left <= 0) {
        const targetSession = activeSessionRef.current;
        const targetMode = modeRef.current;
        const finalScore = activeGame.score;
        const finishedId = activeGame.id;
        const title = GAME_LIST.find((g) => g.id === finishedId)?.title ?? 'Oyun';
        setActiveGame(null);
        setGameTimeLeft(null);
        setGameStats((prev) => recordGameProgress(prev, finishedId, 0, finalScore, 0, false));
        if (targetSession) {
          const updateList = getSessionSetter(targetMode);
          const endMsg: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: `⏱ Süre doldu! ${title} 60 saniyelik yarışında toplam skorun: ${finalScore} puan.`,
            timestamp: Date.now(),
            kind: 'game',
            gameTag: finishedId,
          };
          updateList((prev) =>
            prev.map((s) =>
              s.id === targetSession.id
                ? { ...s, updatedAt: Date.now(), messages: [...s.messages, endMsg] }
                : s,
            ),
          );
          if (speechRef.current.voiceEnabled) {
            void speechRef.current.speak(endMsg.text, endMsg.id, {
              overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
            });
          }
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeGame]);

  const handleStartGame = useCallback(
    (id: GameId, timedMode = false) => {
      if (!activeSession) return;
      setGameStats((prev) => recordGameProgress(prev, id, 0, 0, 0, true));
      const turn = startGame(id, timedMode);
      appendGameMessage(turn, activeSession.id, mode, 0, id);
    },
    [activeSession, appendGameMessage, mode],
  );

  const handleGameQuickAction = useCallback(
    (command: string) => {
      if (!activeGame || !activeSession) return;
      const turn = processGameTurn(activeGame, command);
      appendGameMessage(turn, activeSession.id, mode, activeGame.score, activeGame.id);
    },
    [activeGame, activeSession, appendGameMessage, mode],
  );

  const handleSummarizeChat = useCallback(async () => {
    if (!activeSession) return;
    const targetSessionId = activeSession.id;
    const targetMode = mode;
    const updateList = getSessionSetter(targetMode);
    setIsReplying(true);
    setReplyStatus('Sohbet özetleniyor…');
    try {
      let summaryText = buildLocalSessionSummary(activeSession);
      if (navigator.onLine && activeSession.messages.length >= 2) {
        try {
          const transcript = activeSession.messages
            .slice(-24)
            .map((m) => `${m.sender === 'user' ? 'Kullanıcı' : personaConfig.name}: ${m.text}`)
            .join('\n');
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: `Aşağıdaki sohbeti Türkçe olarak 3-5 kısa ve net cümleyle özetle. Başka bir şey ekleme.\n\n${transcript}`,
              history: [],
              memory: buildMemoryContextString(memory),
              persona: activePersona,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { reply?: string };
            if (data.reply?.trim()) {
              summaryText = `Sohbet özeti:\n${data.reply.trim()}`;
            }
          }
        } catch {
          // keep local summary fallback
        }
      }
      const msg: ChatMessage = {
        id: createId('m'),
        sender: 'bot',
        text: summaryText,
        timestamp: Date.now(),
        kind: targetMode === 'agent' ? 'agent' : 'chat',
      };
      updateList((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, updatedAt: Date.now(), messages: [...s.messages, msg] }
            : s,
        ),
      );
      if (speech.voiceEnabled) {
        void speech.speak(msg.text, msg.id, {
          overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
        });
      }
    } finally {
      setReplyStatus(null);
      setIsReplying(false);
    }
  }, [activePersona, activeSession, memory, mode, personaConfig.name, speech]);

  const runMediaGeneration = useCallback(
    async (
      kind: MediaKind,
      prompt: string,
      targetSessionId: string,
      targetMode: AppMode,
      options: MediaGenerateOptions = {},
      addUserPromptBubble = false,
    ) => {
      const updateList = getSessionSetter(targetMode);

      if (addUserPromptBubble) {
        const labelPrefix = kind === 'image' ? 'Görsel' : kind === 'video' ? 'Video' : 'Müzik';
        const userMsg: ChatMessage = {
          id: createId('m'),
          sender: 'user',
          text: `${labelPrefix} oluştur: ${prompt}`,
          timestamp: Date.now(),
          kind: targetMode === 'agent' ? 'agent' : undefined,
        };
        updateList((prev) =>
          prev.map((session) => {
            if (session.id !== targetSessionId) return session;
            const updatedMessages = [...session.messages, userMsg];
            return {
              ...session,
              title: deriveSessionTitle(updatedMessages),
              updatedAt: Date.now(),
              messages: updatedMessages,
            };
          }),
        );
      }

      setIsReplying(true);
      setGeneratingMediaKind(kind);
      ambientMusic.unlockAndResume();
      setReplyStatus(
        kind === 'image'
          ? 'Görsel hazırlanıyor…'
          : kind === 'video'
            ? 'Video hazırlanıyor (biraz sürebilir)…'
            : 'Müzik besteleniyor…',
      );

      const pushBot = (msg: ChatMessage) => {
        updateList((prev) =>
          prev.map((session) => {
            if (session.id !== targetSessionId) return session;
            return {
              ...session,
              updatedAt: Date.now(),
              messages: [...session.messages, msg],
            };
          }),
        );
        if (speech.voiceEnabled) {
          void speech.speak(msg.text, msg.id, {
            listenAfter: speech.conversationMode,
            overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
          });
        }
      };

      try {
        if (kind === 'image') {
          const result = await generateFreeImage(prompt, options.imageAspectRatio ?? '1:1');
          objectUrlsRef.current.push(result.url);
          pushBot({
            id: createId('m'),
            sender: 'bot',
            text: result.text,
            timestamp: Date.now(),
            kind: 'media',
            media: {
              kind: 'image',
              url: result.url,
              mimeType: result.mimeType,
              prompt,
              filename: result.filename,
            },
          });
          return;
        }

        if (kind === 'video') {
          const result = await generateFreeVideo(
            prompt,
            options.videoAspectRatio ?? '16:9',
            options.videoDuration ?? '5s',
            (pct) => {
              setReplyStatus(`Video hazırlanıyor… %${pct}`);
            },
          );
          objectUrlsRef.current.push(result.url);
          pushBot({
            id: createId('m'),
            sender: 'bot',
            text: result.text,
            timestamp: Date.now(),
            kind: 'media',
            media: {
              kind: 'video',
              url: result.url,
              mimeType: result.mimeType,
              prompt,
              filename: result.filename,
            },
          });
          return;
        }

        // Free unlimited stereo WAV music
        const result = await generateFreeMusic(prompt, options.musicDuration ?? 24);
        objectUrlsRef.current.push(result.url);
        pushBot({
          id: createId('m'),
          sender: 'bot',
          text: result.text,
          timestamp: Date.now(),
          kind: 'media',
          media: {
            kind: 'music',
            url: result.url,
            mimeType: result.mimeType,
            prompt,
            filename: result.filename,
          },
        });
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Üretim sırasında beklenmeyen bir sorun oluştu abi, tekrar dener misin?';
        pushBot({
          id: createId('m'),
          sender: 'bot',
          text: message,
          timestamp: Date.now(),
          kind: 'fallback',
        });
      } finally {
        setGeneratingMediaKind(null);
        setReplyStatus(null);
        setIsReplying(false);
      }
    },
    [speech],
  );

  const handleGenerateMediaFromModal = useCallback(
    (kind: MediaKind, prompt: string, options: MediaGenerateOptions) => {
      if (!activeSession) return;
      void runMediaGeneration(kind, prompt, activeSession.id, mode, options, true);
    },
    [activeSession, mode, runMediaGeneration],
  );

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const clean = rawText.trim();
      if (!clean || !activeSession) return;

      const targetSessionId = activeSession.id;
      const targetMode = mode;
      const priorMessages = activeSession.messages.map((m) => ({
        role: m.sender,
        text: m.text,
      }));

      const userMsg: ChatMessage = {
        id: createId('m'),
        sender: 'user',
        text: clean,
        timestamp: Date.now(),
        kind: targetMode === 'agent' ? 'agent' : undefined,
      };

      const updateList = getSessionSetter(targetMode);

      updateList((prev) =>
        prev.map((session) => {
          if (session.id !== targetSessionId) return session;
          const updatedMessages = [...session.messages, userMsg];
          return {
            ...session,
            title: deriveSessionTitle(updatedMessages),
            updatedAt: Date.now(),
            messages: updatedMessages,
          };
        }),
      );

      setIsReplying(true);
      try {
        // Security Mode real-time URL / phishing / dangerous file link check
        if (securityState.enabled && securityState.autoScanChat) {
          const threat = scanChatMessageForThreats(clean);
          if (threat) {
            setSecurityState((prev) =>
              appendSecurityEvent(
                prev,
                createSecurityEvent(
                  'chat',
                  threat.level,
                  threat.level === 'danger'
                    ? 'Sohbette tehlikeli bağlantı engellendi'
                    : 'Sohbette şüpheli bağlantı uyarıldı',
                  `${threat.hostname !== '-' ? threat.hostname : threat.input} (Risk: ${threat.riskScore}/100)`,
                ),
              ),
            );
            const warnLines = [
              `Güvenlik Uyarısı (${threat.riskScore}/100 Risk): ${threat.summary}`,
              ...threat.findings.slice(0, 3).map((f) => `• ${f}`),
              'Ayrıntılı kontrol için sağ üstteki kalkan simgesinden Güvenlik Modu panelini açabilirsin.',
            ];
            const secMsg: ChatMessage = {
              id: createId('m'),
              sender: 'bot',
              text: warnLines.join('\n'),
              timestamp: Date.now(),
              kind: 'security',
            };
            updateList((prev) =>
              prev.map((session) => {
                if (session.id !== targetSessionId) return session;
                return {
                  ...session,
                  updatedAt: Date.now(),
                  messages: [...session.messages, secMsg],
                };
              }),
            );
            if (speech.voiceEnabled) {
              void speech.speak(
                `Dikkat! ${threat.summary}`,
                secMsg.id,
                {
                  listenAfter: speech.conversationMode,
                  overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
                },
              );
            }
            if (threat.level === 'danger') {
              return;
            }
          }
        }

        // Priority check: insults always get stern boundary reply + deep voice in ALL modes and games
        const immediateBoundary = getInsultReply(clean);
        if (immediateBoundary) {
          const botMsg: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: immediateBoundary.text,
            timestamp: Date.now(),
            kind: 'boundary',
          };
          updateList((prev) =>
            prev.map((session) => {
              if (session.id !== targetSessionId) return session;
              return {
                ...session,
                updatedAt: Date.now(),
                messages: [...session.messages, botMsg],
              };
            }),
          );
          if (speech.voiceEnabled) {
            void speech.speak(botMsg.text, botMsg.id, {
              listenAfter: speech.conversationMode,
              overrideStyle: 'kalin',
            });
          }
          return;
        }

        // Active voice-playable game turn
        if (activeGame) {
          const turn = processGameTurn(activeGame, clean);
          appendGameMessage(turn, targetSessionId, targetMode, activeGame.score, activeGame.id);
          return;
        }

        // Link & Video opener (instant site link + real Google Search grounded links!)
        const linkRequest = detectLinkOrVideoRequest(clean);
        if (linkRequest) {
          const msgId = createId('m');
          const botMsg: ChatMessage = {
            id: msgId,
            sender: 'bot',
            text:
              targetMode === 'debate'
                ? `Al sana bağlantı, zahmet edip kendin açarsın artık! ${linkRequest.action.label}`
                : linkRequest.replyText,
            timestamp: Date.now(),
            kind: 'link',
            linkAction: linkRequest.action,
            links: [linkRequest.action],
          };
          updateList((prev) =>
            prev.map((session) => {
              if (session.id !== targetSessionId) return session;
              return {
                ...session,
                updatedAt: Date.now(),
                messages: [...session.messages, botMsg],
              };
            }),
          );
          if (speech.voiceEnabled) {
            void speech.speak(botMsg.text, botMsg.id, {
              listenAfter: speech.conversationMode,
              overrideStyle:
                targetMode === 'debate' ? 'kalin' : targetMode === 'agent' ? 'fisilti' : undefined,
            });
          }

          if (linkRequest.liveSearchQuery && (typeof navigator === 'undefined' || navigator.onLine)) {
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), 8000);
            void fetch('/api/search-links', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: linkRequest.liveSearchQuery,
                preferredDomain: linkRequest.preferredDomain,
              }),
              signal: controller.signal,
            })
              .then(async (res) => {
                if (!res.ok) return;
                const data = (await res.json()) as {
                  reply?: string;
                  links?: LinkAction[];
                };
                const realLinks = Array.isArray(data.links) ? data.links : [];
                if (realLinks.length === 0) return;
                // Keep real grounded links first, append direct site-search backup at the end
                const combined: LinkAction[] = [...realLinks];
                if (!combined.some((l) => l.url === linkRequest.action.url)) {
                  combined.push(linkRequest.action);
                }
                const updatedText =
                  targetMode === 'debate'
                    ? `Al sana bulduğum gerçek bağlantılar, açıp bakarsın artık!`
                    : data.reply ||
                      `${linkRequest.siteLabel ?? 'Google'} üzerinden bulduğum gerçek bağlantıları aşağıya ekledim!`;
                updateList((prev) =>
                  prev.map((session) => {
                    if (session.id !== targetSessionId) return session;
                    return {
                      ...session,
                      updatedAt: Date.now(),
                      messages: session.messages.map((m) =>
                        m.id === msgId
                          ? {
                              ...m,
                              text: updatedText,
                              linkAction: combined[0],
                              links: combined.slice(0, 6),
                            }
                          : m,
                      ),
                    };
                  }),
                );
              })
              .catch(() => {
                // Keep instant site search link card if live grounding times out or is offline
              })
              .finally(() => {
                window.clearTimeout(timer);
              });
          }
          return;
        }

        // Visual arcade game command (Yapboz, Araba Yarışı, Kart Eşleştirme, Çizim & Boyama)
        const arcadeCommand = detectArcadeGameCommand(clean);
        if (arcadeCommand) {
          setActiveArcadeGame(arcadeCommand);
          const labels: Record<ArcadeGameId, string> = {
            puzzle: 'Yapboz',
            race: 'Araba Yarışı',
            memory: 'Kart Eşleştirme',
            coloring: 'Çizim ve Boyama',
          };
          const botMsg: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: `${labels[arcadeCommand]} oyununu ayrı ekranda açtım! İyi eğlenceler.`,
            timestamp: Date.now(),
            kind: 'chat',
          };
          updateList((prev) =>
            prev.map((session) => {
              if (session.id !== targetSessionId) return session;
              return {
                ...session,
                updatedAt: Date.now(),
                messages: [...session.messages, botMsg],
              };
            }),
          );
          return;
        }

        // Voice/text command to launch a game or open the Games modal
        const gameCommand = detectGameCommand(clean);
        if (gameCommand === 'menu') {
          setGamesOpen(true);
          const botMsg: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: 'Oyunları açtım abi! Ekran Oyunları (Yapboz, Araba Yarışı, Kart Eşleştirme, Çizim & Boyama) veya 7 Sesli Oyun arasından seçebilirsin.',
            timestamp: Date.now(),
            kind: 'chat',
          };
          updateList((prev) =>
            prev.map((session) => {
              if (session.id !== targetSessionId) return session;
              return {
                ...session,
                updatedAt: Date.now(),
                messages: [...session.messages, botMsg],
              };
            }),
          );
          if (speech.voiceEnabled) {
            void speech.speak(botMsg.text, botMsg.id, {
              listenAfter: speech.conversationMode,
              overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
            });
          }
          return;
        }
        if (gameCommand) {
          setGameStats((prev) => recordGameProgress(prev, gameCommand, 0, 0, 0, true));
          const turn = startGame(gameCommand, false);
          appendGameMessage(turn, targetSessionId, targetMode, 0, gameCommand);
          return;
        }

        // Auto-detect software code, extension manifest, or explicit "convert to phone app" intent
        const appBuilderIntent = detectAppBuilderIntent(clean);
        if (appBuilderIntent) {
          const looksLikeInlinePayload =
            /<!doctype\s+html|<html[\s>]|<script[\s>]|"manifest_version"\s*:|https?:\/\/\S+/i.test(clean);
          setAppBuilderPrefill(looksLikeInlinePayload ? clean : '');
          setAppBuilderOpen(true);
          const convReply: ChatMessage = {
            id: createId('m'),
            sender: 'bot',
            text: 'Uygulama Dönüştürücü açıldı! Bağlantı, uzantı veya yazılım kodun 5 güvenlik aşamasından geçirilecek; riskli bir şey yoksa kurulabilir telefon uygulaması (PWA) paketin hazırlanacak.',
            timestamp: Date.now(),
            kind: 'chat',
          };
          updateList((prev) =>
            prev.map((session) => {
              if (session.id !== targetSessionId) return session;
              return {
                ...session,
                updatedAt: Date.now(),
                messages: [...session.messages, convReply],
              };
            }),
          );
          if (speech.voiceEnabled) {
            void speech.speak(convReply.text, convReply.id, {
              listenAfter: speech.conversationMode,
              overrideStyle: targetMode === 'agent' ? 'fisilti' : undefined,
            });
          }
          return;
        }

        // Natural-language Turkish auto-detection for image, video, and music generation
        const mediaIntent = detectMediaIntent(clean);
        if (mediaIntent) {
          await runMediaGeneration(mediaIntent.kind, mediaIntent.prompt, targetSessionId, targetMode);
          return;
        }

        let botMsg: ChatMessage;

        if (targetMode === 'agent') {
          if (!navigator.onLine) {
            botMsg = {
              id: createId('m'),
              sender: 'bot',
              text: 'Ajan Modu için internet bağlantısı gerekiyor abi. Normal Guddusi çevrimdışı çalışmaya devam eder.',
              timestamp: Date.now(),
              kind: 'agent',
            };
          } else {
            const res = await fetch('/api/agent', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                prompt: clean,
                history: priorMessages.slice(-12),
              }),
            });

            if (!res.ok) {
              const errData = (await res.json().catch(() => null)) as { error?: string } | null;
              botMsg = {
                id: createId('m'),
                sender: 'bot',
                text:
                  errData?.error ||
                  'Şu an Ajan Modu yanıt veremedi abi, birazdan tekrar deneyebilirsin.',
                timestamp: Date.now(),
                kind: 'agent',
              };
            } else {
              const data = (await res.json()) as { reply?: string };
              botMsg = {
                id: createId('m'),
                sender: 'bot',
                text: data.reply || 'Yanıt alınamadı.',
                timestamp: Date.now(),
                kind: 'agent',
              };
            }
          }
        } else {
          // Reminder / Alarm natural-language commands
          const reminderCmd = parseReminderCommand(clean, reminders);
          if (reminderCmd) {
            if (reminderCmd.action === 'add') {
              handleAddReminder(reminderCmd.text, reminderCmd.dueAt);
            } else if (reminderCmd.action === 'delete') {
              const activeList = reminders.filter((r) => !r.fired);
              const toRemove = activeList[reminderCmd.index];
              if (toRemove) {
                handleDeleteReminder(toRemove.id);
              }
            }
            botMsg = {
              id: createId('m'),
              sender: 'bot',
              text: reminderCmd.reply,
              timestamp: Date.now(),
              kind: 'chat',
            };
          } else if (/^(?:sohbeti?\s+özetle|özet\s+çıkar)[!.?]*$/i.test(clean)) {
            await handleSummarizeChat();
            return;
          } else {
            // Exact deterministic tools (notes, math, world clocks) always run locally and instantly
            const localTool = tryLocalUtilityReply(clean);
            if (localTool) {
              if (localTool.notesChanged) {
                setNotes(loadNotes());
              }
              botMsg = {
                id: createId('m'),
                sender: 'bot',
                text: localTool.text,
                timestamp: Date.now(),
                kind: localTool.kind,
                source: localTool.source,
              };
            } else {
              // Live weather, currency, and instant translation (free APIs, zero keys)
              const weatherCity = navigator.onLine ? detectWeatherQuery(clean) : null;
              const currencyReq = navigator.onLine ? detectCurrencyQuery(clean) : null;
              const translateReq = navigator.onLine ? detectTranslateQuery(clean) : null;

              let liveToolReply: string | null = null;
              if (weatherCity) {
                const w = await fetchWeather(weatherCity).catch(() => null);
                if (w) liveToolReply = formatWeatherReply(w);
              } else if (currencyReq) {
                const c = await convertCurrency(
                  currencyReq.amount,
                  currencyReq.from,
                  currencyReq.to,
                ).catch(() => null);
                if (c) liveToolReply = formatCurrencyReply(c);
              }

              if (liveToolReply) {
                botMsg = {
                  id: createId('m'),
                  sender: 'bot',
                  text:
                    targetMode === 'debate'
                      ? `Al sana gerçek veri, itiraz et bakalım: ${liveToolReply}`
                      : liveToolReply,
                  timestamp: Date.now(),
                  kind: targetMode === 'debate' ? 'boundary' : 'chat',
                };
              } else {
                let aiReply: string | null = null;
                if (navigator.onLine) {
                  const controller = new AbortController();
                  const timer = window.setTimeout(() => controller.abort(), 10000);
                  try {
                    const effectivePrompt = translateReq
                      ? `Aşağıdaki metni ${translateReq.targetLang} diline doğal ve doğru şekilde çevir. Sadece çeviriyi ve gerekirse kısa bir telaffuz/not ekle:\n\n${translateReq.text}`
                      : clean;
                    const res = await fetch('/api/chat', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      signal: controller.signal,
                      body: JSON.stringify({
                        prompt: effectivePrompt,
                        history: translateReq ? [] : priorMessages.slice(-8),
                        notes: notes.slice(0, 12),
                        memory: buildMemoryContextString(memory),
                        persona: targetMode === 'debate' ? 'debate' : activePersona,
                      }),
                    });
                    if (res.ok) {
                      const data = (await res.json()) as { reply?: string };
                      if (data.reply?.trim()) {
                        aiReply = data.reply.trim();
                      }
                    }
                  } catch {
                    // Fall back gracefully to offline engine below
                  } finally {
                    window.clearTimeout(timer);
                  }
                }

                if (aiReply) {
                  botMsg = {
                    id: createId('m'),
                    sender: 'bot',
                    text: aiReply,
                    timestamp: Date.now(),
                    kind: targetMode === 'debate' ? 'boundary' : 'chat',
                  };
                } else {
                  const result = await generateGuddusiReply(clean);
                  if (result.notesChanged) {
                    setNotes(loadNotes());
                  }
                  botMsg = {
                    id: createId('m'),
                    sender: 'bot',
                    text:
                      targetMode === 'debate'
                        ? `Bana bak, çevrimdışıyım diye sustuğumu sanma! Cevabın bu: ${result.text}`
                        : result.text,
                    timestamp: Date.now(),
                    kind: targetMode === 'debate' ? 'boundary' : result.kind,
                    source: result.source,
                  };
                }
              }
            }
          }
        }

        updateList((prev) =>
          prev.map((session) => {
            if (session.id !== targetSessionId) return session;
            return {
              ...session,
              updatedAt: Date.now(),
              messages: [...session.messages, botMsg],
            };
          }),
        );

        if (speech.voiceEnabled) {
          const responseStyle: SpeechStyle | undefined =
            botMsg.kind === 'boundary' || targetMode === 'debate'
              ? 'kalin'
              : targetMode === 'agent'
                ? 'fisilti'
                : undefined;
          void speech.speak(botMsg.text, botMsg.id, {
            listenAfter: speech.conversationMode,
            overrideStyle: responseStyle,
          });
        }
      } catch {
        const errMsg: ChatMessage = {
          id: createId('m'),
          sender: 'bot',
          text: 'Bağlantı sorunu oldu abi, tekrar dener misin?',
          timestamp: Date.now(),
          kind: targetMode === 'agent' ? 'agent' : 'fallback',
        };
        updateList((prev) =>
          prev.map((session) => {
            if (session.id !== targetSessionId) return session;
            return {
              ...session,
              updatedAt: Date.now(),
              messages: [...session.messages, errMsg],
            };
          }),
        );
      } finally {
        setReplyStatus(null);
        setIsReplying(false);
      }
    },
    [
      activeGame,
      activePersona,
      activeSession,
      appendGameMessage,
      handleAddReminder,
      handleDeleteReminder,
      handleSummarizeChat,
      memory,
      mode,
      notes,
      reminders,
      runMediaGeneration,
      securityState.autoScanChat,
      securityState.enabled,
      speech,
    ],
  );

  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  // Start voice greeting immediately on open (queued cleanly if browser requires first gesture)
  useEffect(() => {
    if (
      didAutoGreetRef.current ||
      !speech.voiceEnabled ||
      isAgentMode ||
      isTaskMode ||
      isKidsGamesOnlyMode
    ) {
      return;
    }
    const firstBot = activeSession.messages.find((m) => m.sender === 'bot');
    const hasUser = activeSession.messages.some((m) => m.sender === 'user');
    if (firstBot && !hasUser) {
      didAutoGreetRef.current = true;
      void speech.speak(firstBot.text, firstBot.id, { queueIfBlocked: true });
    }
  }, [isAgentMode, isTaskMode, isKidsGamesOnlyMode, activeSession.messages, speech]);

  const hasUserMessages = activeSession.messages.some((m) => m.sender === 'user');
  const quickPrompts = isAgentMode
    ? AGENT_PROMPTS
    : isDebateMode
      ? DEBATE_PROMPTS
      : activePersona === 'guddusi'
        ? NORMAL_PROMPTS
        : personaConfig.quickPrompts;
  const headerTitle = isAgentMode
    ? 'Guddusi'
    : isDebateMode
      ? 'Tartışma Modu'
      : isTaskMode
        ? 'Görev Modu'
        : personaConfig.name;
  const activeBgPalette = getBgPalette(appearance.bgPalette);
  const rootBgClass = isAgentMode
    ? 'bg-black text-zinc-100'
    : isDebateMode
      ? 'bg-[#2A0505] text-red-50'
      : isTaskMode
        ? 'bg-slate-50 text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100'
        : activePersona === 'guddusi'
          ? `${activeBgPalette.appBg} text-slate-900 dark:text-slate-100`
          : `${personaConfig.appBg} text-slate-900 dark:text-slate-100`;
  const generatingArtSrc =
    generatingMediaKind === 'image'
      ? mediaArtImage
      : generatingMediaKind === 'video'
        ? mediaArtVideo
        : generatingMediaKind === 'music'
          ? mediaArtMusic
          : null;

  return (
    <div className={`flex h-full min-h-0 w-full overflow-hidden ${rootBgClass}`}>
      <SplashScreen />

      {pinPromptOpen && (
        <PinLockScreen
          mode={pinRecord === null ? 'setup' : 'unlock'}
          pinRecord={pinRecord}
          onUnlock={handleAgentUnlocked}
          onCancel={() => setPinPromptOpen(false)}
          onResetAgent={handleResetAgent}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onSetTheme={setTheme}
        appearance={appearance}
        onUpdateAppearance={handleUpdateAppearance}
        voiceEnabled={speech.voiceEnabled}
        onToggleVoice={speech.toggleVoice}
        voiceSettings={speech.voiceSettings}
        onUpdateVoiceSettings={speech.updateVoiceSettings}
        speakingId={speech.speakingId}
        isLoadingSpeech={speech.isLoadingSpeech}
        onPreviewVoice={speech.previewVoice}
        pinRecord={pinRecord}
        onUpdatePinRecord={setPinRecord}
        isAgentMode={isAgentMode}
        onEnterOrExitAgent={handleToggleAgentMode}
        notesCount={notes.length}
        onClearNotes={handleClearNotes}
        onClearChats={handleClearChats}
        gmailEmail={gmailEmail}
        gmailConnected={gmailConnected}
        gmailBusy={gmailBusy}
        gmailNotice={gmailNotice}
        onConnectGmail={() => void handleConnectGmail()}
        wakeWordEnabled={wakeWord.enabled}
        wakeWordSupported={wakeWord.supported}
        onToggleWakeWord={wakeWord.toggle}
      />

      <SecurityModal
        isOpen={securityOpen}
        isAgentMode={isAgentMode}
        securityState={securityState}
        pinRecord={pinRecord}
        gmailEmail={gmailEmail}
        gmailConnected={gmailConnected}
        gmailBusy={gmailBusy}
        gmailNotice={gmailNotice}
        onConnectGmail={() => void handleConnectGmail()}
        onDisconnectGmail={() => void handleDisconnectGmail()}
        onClose={() => setSecurityOpen(false)}
        onToggleEnabled={handleToggleSecurityEnabled}
        onToggleAutoScanChat={handleToggleAutoScanChat}
        onSaveTrustedDevice={handleSaveTrustedDevice}
        onLogEvent={handleLogSecurityEvent}
        onClearLogs={handleClearSecurityLogs}
        onOpenAppBuilder={() => {
          setAppBuilderPrefill('');
          setAppBuilderOpen(true);
        }}
      />

      <AppBuilderModal
        isOpen={appBuilderOpen}
        isAgentMode={isAgentMode}
        initialInput={appBuilderPrefill}
        onClose={() => setAppBuilderOpen(false)}
        onConversionComplete={(res) => {
          handleLogSecurityEvent(
            createSecurityEvent(
              'file',
              res.overallLevel,
              res.blocked
                ? 'Uygulama dönüştürme engellendi'
                : 'Telefon uygulaması (PWA) paketi oluşturuldu',
              `${res.appName} (Risk: ${res.riskScore}/100${res.blocked ? ', engellendi' : `, ${res.files.length} dosya`})`,
            ),
          );
        }}
      />

      <ToolsModal
        isOpen={toolsOpen}
        isAgentMode={isAgentMode}
        reminders={reminders}
        memory={memory}
        onClose={() => setToolsOpen(false)}
        onAddReminder={handleAddReminder}
        onDeleteReminder={handleDeleteReminder}
        onUpdateMemory={handleUpdateMemory}
        onSpeakText={
          speech.voiceEnabled
            ? (text) => {
                void speech.speak(text, `tool_${Date.now()}`, {
                  overrideStyle: isAgentMode ? 'fisilti' : undefined,
                });
              }
            : undefined
        }
      />

      <GamesModal
        isOpen={gamesOpen}
        isAgentMode={isAgentMode}
        activeGameId={activeGame?.id ?? null}
        gameStats={gameStats}
        retroMuted={retroMuted}
        onToggleRetroMute={() => setRetroMuted((prev) => !prev)}
        onClose={() => setGamesOpen(false)}
        onStartGame={(id, timedMode) => {
          retroMusic.unlockAndResume();
          handleStartGame(id, timedMode);
        }}
        onOpenArcadeGame={(id) => {
          setActiveArcadeGame(id);
          setGamesOpen(false);
        }}
        onEndGame={() => handleGameQuickAction('bitir')}
      />

      {activeArcadeGame && (
        <ArcadeScreen
          gameId={activeArcadeGame}
          retroMuted={retroMuted}
          isKidsMode={isKidsGamesOnlyMode}
          kidsPersona={
            activePersona === 'cilek' || activePersona === 'aslan' ? activePersona : undefined
          }
          onToggleRetroMute={() => setRetroMuted((prev) => !prev)}
          onSelectGame={setActiveArcadeGame}
          onBackToGames={() => {
            setActiveArcadeGame(null);
            if (!isKidsGamesOnlyMode) {
              setGamesOpen(true);
            }
          }}
          onClose={() => setActiveArcadeGame(null)}
        />
      )}

      <MediaStudioModal
        isOpen={mediaOpen}
        isAgentMode={isAgentMode}
        isGenerating={isReplying}
        ambientMuted={ambientMuted}
        onToggleAmbientMute={() => setAmbientMuted((prev) => !prev)}
        onClose={() => setMediaOpen(false)}
        onGenerate={handleGenerateMediaFromModal}
      />

      <Sidebar
        sessions={currentSessions}
        activeSession={activeSession}
        activeSessionId={activeSession.id}
        notes={notes}
        theme={theme}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={() => {
          speech.stopSpeaking();
          handleNewChat();
        }}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        onClearNotes={handleClearNotes}
        onToggleTheme={handleToggleTheme}
        voiceEnabled={speech.voiceEnabled}
        ttsSupported={speech.ttsSupported}
        onToggleVoice={speech.toggleVoice}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenTools={() => setToolsOpen(true)}
        onOpenAppBuilder={() => {
          setAppBuilderPrefill('');
          setAppBuilderOpen(true);
        }}
        onSummarizeChat={() => {
          void handleSummarizeChat();
        }}
        remindersCount={reminders.filter((r) => !r.fired).length}
        isAgentMode={isAgentMode}
        isDebateMode={isDebateMode}
        isTaskMode={isTaskMode}
        activePersona={activePersona}
        onSelectPersona={handleSelectPersona}
        securityEnabled={securityState.enabled}
        securityOpen={securityOpen}
        onSelectNormalMode={handleSelectNormalMode}
        onSelectAgentMode={handleSelectAgentMode}
        onSelectDebateMode={handleSelectDebateMode}
        onSelectTaskMode={handleSelectTaskMode}
        onOpenSecurity={handleOpenSecurity}
        onQuickPrompt={handleSendMessage}
      />

      {/* Main chat column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header
          className={`relative z-40 flex h-14 shrink-0 items-center justify-between gap-1.5 border-b px-2.5 backdrop-blur-md sm:gap-3 sm:px-6 ${
            isDebateMode
              ? 'border-red-700/80 bg-gradient-to-r from-red-950 via-red-900 to-rose-950 text-white'
              : isTaskMode
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-100'
                : isGameMode
                  ? isAgentMode
                    ? 'border-fuchsia-400/35 bg-gradient-to-r from-fuchsia-950/80 via-violet-950/75 to-cyan-950/80'
                    : 'border-white/55 bg-gradient-to-r from-pink-300/65 via-amber-200/65 to-sky-300/65 dark:border-fuchsia-400/30 dark:from-fuchsia-950/75 dark:via-violet-950/70 dark:to-cyan-950/75'
                  : isAgentMode
                    ? 'border-zinc-800/80 bg-black/95'
                    : activePersona === 'guddusi'
                      ? activeBgPalette.headerBg
                      : personaConfig.headerBg
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Sohbetler ve notlar menüsünü aç"
              aria-expanded={sidebarOpen}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10 ${
                isAgentMode
                  ? 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Menu className="h-5 w-5" />
            </button>
            {isAgentMode ? (
              <AgentMark size={24} className="shrink-0" />
            ) : personaConfig.logoUrl ? (
              <img
                src={personaConfig.logoUrl}
                alt={`${personaConfig.name} logosu`}
                className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-black/10"
              />
            ) : (
              <BrandMark size={24} className="shrink-0" />
            )}
            <div className="flex min-w-0 items-baseline gap-1.5">
              <h1
                className={`truncate text-[15px] font-semibold tracking-tight sm:text-[15.5px] ${
                  isAgentMode
                    ? 'text-white'
                    : activePersona === 'guddusi'
                      ? 'text-slate-900 dark:text-slate-100'
                      : personaConfig.accentText
                }`}
              >
                {headerTitle}
              </h1>
              {!isAgentMode && personaConfig.isKids && (
                <span className="hidden shrink-0 text-[11px] font-medium opacity-75 sm:inline">
                  · Çocuk Modu
                </span>
              )}
              {isAgentMode && (
                <span className="hidden shrink-0 text-xs font-medium text-zinc-400 sm:inline">
                  · Ajan Modu
                </span>
              )}
              {!isOnline && (
                <span className="shrink-0 text-xs font-medium text-amber-700 dark:text-amber-400">
                  · Çevrimdışı
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            {/* Single unified mode button */}
            <ModeSwitcher
              isAgentMode={isAgentMode}
              isDebateMode={isDebateMode}
              isTaskMode={isTaskMode}
              activePersona={activePersona}
              securityEnabled={securityState.enabled}
              securityOpen={securityOpen}
              onSelectNormal={handleSelectNormalMode}
              onSelectPersona={handleSelectPersona}
              onSelectAgent={handleSelectAgentMode}
              onSelectDebate={handleSelectDebateMode}
              onSelectTask={handleSelectTaskMode}
              onSelectSecurity={handleOpenSecurity}
            />

            {speech.ttsSupported && (
              <button
                type="button"
                onClick={speech.toggleVoice}
                aria-label={speech.voiceEnabled ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'}
                title={speech.voiceEnabled ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10 ${
                  speech.voiceEnabled
                    ? 'text-indigo-700 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {speech.voiceEnabled ? (
                  <Volume2 className="h-[18px] w-[18px] shrink-0" />
                ) : (
                  <VolumeX className="h-[18px] w-[18px] shrink-0" />
                )}
              </button>
            )}

            {/* AI Media Studio (kept separate) */}
            <button
              type="button"
              onClick={() => {
                ambientMusic.unlockAndResume();
                setMediaOpen(true);
              }}
              aria-label="Görsel, video ve müzik oluştur"
              title="Görsel, Video ve Müzik Oluştur"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10 ${
                isAgentMode
                  ? 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Sparkles className="h-[18px] w-[18px]" />
            </button>

            {/* Games (kept separate) */}
            <button
              type="button"
              onClick={() => {
                retroMusic.unlockAndResume();
                setGamesOpen(true);
              }}
              aria-label="Oyunlar"
              title="Sesli Oyunlar"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors sm:h-10 sm:w-10 ${
                activeGame
                  ? isAgentMode
                    ? 'bg-zinc-900 text-white'
                    : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : isAgentMode
                    ? 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Gamepad2 className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Ayarlar"
              title="Ayarlar"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:h-10 sm:w-10 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => {
                speech.stopSpeaking();
                handleNewChat();
              }}
              aria-label="Yeni sohbet"
              className="hidden min-h-[36px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-50 min-[420px]:flex sm:min-h-[38px] sm:px-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </header>

        {/* Main body: Games-only Kids Mode, Task Mode (Excel + Slides), or Chat */}
        {isKidsGamesOnlyMode ? (
          <KidsGamesHub
            persona={activePersona === 'aslan' ? 'aslan' : 'cilek'}
            muted={retroMuted}
            onToggleMute={() => setRetroMuted((prev) => !prev)}
            onOpenGame={(id) => setActiveArcadeGame(id)}
            onSwitchPersona={handleSelectPersona}
          />
        ) : isTaskMode ? (
          <TaskModeWorkspace onExit={handleSelectNormalMode} />
        ) : (
        <>
        {/* Scrollable chat thread with colorful Game Mode & artistic Media backdrops */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {activeGame && !generatingArtSrc && (
            <GameBackdrop isAgentMode={isAgentMode} variant="chat" />
          )}

          {generatingArtSrc && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={generatingArtSrc}
                alt="Sanatsal medya oluşturma arka planı"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-105 object-cover opacity-90 transition-opacity duration-700"
              />
              <div
                className={`absolute inset-0 ${
                  isAgentMode
                    ? 'bg-black/68 backdrop-blur-[2px]'
                    : 'bg-white/45 backdrop-blur-[2px] dark:bg-black/62'
                }`}
              />
            </div>
          )}

          <main
            aria-live="polite"
            aria-label={isAgentMode ? 'Ajan Modu sohbeti' : isDebateMode ? 'Tartışma Modu sohbeti' : 'Sohbet'}
            className={`guddusi-scroll relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8 ${
              activeGame || generatingArtSrc
                ? 'bg-transparent'
                : isAgentMode
                  ? 'bg-black'
                  : isDebateMode
                    ? 'bg-gradient-to-b from-[#2A0505] via-[#3A0808] to-[#1E0404]'
                    : ''
            }`}
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
            {isAgentMode && !hasUserMessages && (
              <div className="flex items-center gap-3 pb-1">
                <AgentMark size={44} />
                <div>
                  <p className="text-sm font-semibold text-white">Ajan Modu</p>
                  <p className="text-xs text-zinc-400">
                    Karanlık ve şifreli çalışma alanı
                  </p>
                </div>
              </div>
            )}

            {activeSession.messages.map((message) => (
              <MessageItem
                key={message.id}
                message={message}
                isAgentMode={isAgentMode}
                isGameMode={isGameMode}
                persona={activePersona}
                appearance={appearance}
                isSpeaking={speech.speakingId === message.id}
                ttsSupported={speech.ttsSupported}
                onSpeak={(text, id, style) => speech.speak(text, id, { overrideStyle: style })}
                onStopSpeaking={speech.stopSpeaking}
              />
            ))}

            {!hasUserMessages && (
              <div className="pt-2">
                <p
                  className={`mb-2.5 text-xs font-medium ${
                    isAgentMode ? 'text-zinc-500' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isAgentMode
                    ? 'Ajan Modu örnekleri'
                    : personaConfig.isKids
                      ? `${personaConfig.name} ile hızlı başla`
                      : 'Hızlı başla'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className={`min-h-[38px] rounded-xl border px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap ${
                        isAgentMode
                          ? 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900 hover:text-white focus-visible:outline-white'
                          : activePersona === 'cilek'
                            ? 'border-rose-200/90 bg-white/90 text-rose-900 hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-rose-500 dark:border-rose-900/60 dark:bg-[#261420] dark:text-rose-100 dark:hover:bg-rose-950/60'
                            : activePersona === 'aslan'
                              ? 'border-sky-200/90 bg-white/90 text-sky-950 hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-sky-500 dark:border-sky-900/60 dark:bg-[#112232] dark:text-sky-100 dark:hover:bg-sky-950/60'
                              : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-[#1A1E28] dark:hover:text-slate-100'
                      }`}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isReplying && (
              <div className="flex flex-col items-start gap-1.5">
                <span
                  className={`px-0.5 text-xs font-semibold ${
                    isAgentMode
                      ? 'text-zinc-400'
                      : activePersona === 'guddusi'
                        ? 'text-slate-500 dark:text-slate-400'
                        : personaConfig.accentText
                  }`}
                >
                  {isAgentMode ? 'Ajan' : personaConfig.name}
                </span>
                <div
                  className={`rounded-2xl rounded-tl-md border px-4 py-3 text-sm ${
                    isAgentMode
                      ? 'border-zinc-800 bg-zinc-950 text-zinc-400'
                      : activePersona === 'guddusi'
                        ? 'border-slate-200/80 bg-white text-slate-500 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-400'
                        : `${personaConfig.botBubble} opacity-90`
                  }`}
                >
                  {replyStatus ||
                    (isAgentMode
                      ? 'Düşünüyorum abi…'
                      : personaConfig.isKids
                        ? 'Hemen bakıyorum…'
                        : 'Bakıyorum abi…')}
                </div>
              </div>
            )}

            <div ref={chatEndRef} className="h-1" />
            </div>
          </main>
        </div>

        {activeGame && (
          <div
            className={`shrink-0 border-t px-3 py-2 backdrop-blur-md sm:px-6 ${
              isAgentMode
                ? 'border-fuchsia-400/35 bg-gradient-to-r from-fuchsia-950/75 via-violet-950/70 to-cyan-950/75 text-white'
                : 'border-white/55 bg-gradient-to-r from-amber-300/65 via-pink-300/65 to-cyan-300/65 text-slate-950 dark:border-fuchsia-400/30 dark:from-fuchsia-950/70 dark:via-violet-950/65 dark:to-cyan-950/70 dark:text-white'
            }`}
          >
            <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {GAME_LIST.find((g) => g.id === activeGame.id)?.title ?? 'Oyun'} · Skor:{' '}
                  <span className="font-mono tabular-nums">{activeGame.score}</span>
                </span>
                {gameTimeLeft !== null && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      gameTimeLeft <= 10
                        ? 'bg-red-500/80 text-white'
                        : 'bg-black/15 dark:bg-white/15'
                    }`}
                  >
                    ⏱ {gameTimeLeft}sn
                  </span>
                )}
                {activeGame.id === 'chain' && activeGame.requiredLetter && (
                  <span className="opacity-85">
                    · Harf: {activeGame.requiredLetter.toLocaleUpperCase('tr-TR')}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    retroMusic.unlockAndResume();
                    setRetroMuted((prev) => !prev);
                  }}
                  aria-label={retroMuted ? 'Retro oyun müziğini aç' : 'Retro oyun müziğini kapat'}
                  title={retroMuted ? 'Retro oyun müziğini aç' : 'Retro oyun müziğini kapat'}
                  className={`flex min-h-[30px] items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
                    isAgentMode
                      ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                      : 'border-white/65 bg-white/45 text-slate-950 hover:bg-white/65 dark:border-white/25 dark:bg-black/30 dark:text-white'
                  }`}
                >
                  {retroMuted ? (
                    <VolumeX className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="hidden sm:inline">Müzik</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGameQuickAction('ipucu')}
                  className={`min-h-[30px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                    isAgentMode
                      ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                      : 'border-white/65 bg-white/45 text-slate-950 hover:bg-white/65 dark:border-white/25 dark:bg-black/30 dark:text-white'
                  }`}
                >
                  İpucu
                </button>
                <button
                  type="button"
                  onClick={() => handleGameQuickAction('pas')}
                  className={`min-h-[30px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                    isAgentMode
                      ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                      : 'border-white/65 bg-white/45 text-slate-950 hover:bg-white/65 dark:border-white/25 dark:bg-black/30 dark:text-white'
                  }`}
                >
                  Pas
                </button>
                <button
                  type="button"
                  onClick={() => handleGameQuickAction('bitir')}
                  className={`min-h-[30px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    isAgentMode
                      ? 'border-fuchsia-300/45 bg-fuchsia-500/35 text-white hover:bg-fuchsia-500/50'
                      : 'border-white/65 bg-white/65 text-slate-950 hover:bg-white/85 dark:border-white/25 dark:bg-black/40 dark:text-white'
                  }`}
                >
                  Bitir
                </button>
              </div>
            </div>
          </div>
        )}

        <ChatComposer
          value={composerText}
          onChange={(nextValue) => {
            if (!nextValue) {
              dictationSessionRef.current = null;
            }
            handleComposerChange(nextValue);
          }}
          inputFocusTrigger={inputFocusTrigger}
          onSend={(text) => {
            speech.stopSpeaking();
            dictationSessionRef.current = null;
            composerTextRef.current = '';
            setComposerText('');
            handleSendMessage(text);
          }}
          disabled={isReplying}
          isAgentMode={isAgentMode}
          isGameMode={isGameMode}
          composerBgClass={
            isDebateMode
              ? 'border-t border-red-800/80 bg-[#230404]/95'
              : activePersona === 'guddusi'
                ? activeBgPalette.composerBg
                : personaConfig.composerBg
          }
          personaName={isAgentMode ? 'Ajan' : isDebateMode ? 'Tartışma Modu' : personaConfig.name}
          listenHint={isAgentMode ? undefined : personaConfig.listenHint}
          enhancedKidsListening={!isAgentMode && personaConfig.isKids}
          isListening={speech.isListening}
          isSpeaking={speech.isSpeaking}
          isLoadingSpeech={speech.isLoadingSpeech}
          conversationMode={speech.conversationMode}
          interimTranscript={speech.interimTranscript}
          micSupported={speech.micSupported}
          micError={speech.micError}
          onToggleListening={speech.toggleListening}
          onToggleConversationMode={speech.toggleConversationMode}
          onStopSpeaking={speech.stopSpeaking}
          onClearMicError={speech.clearMicError}
          wakeWordEnabled={wakeWord.enabled}
          wakeWordActive={wakeWord.isActive}
          wakeWordError={wakeWord.error}
          onToggleWakeWord={wakeWord.toggle}
          onClearWakeWordError={wakeWord.clearError}
        />
        </>
        )}
      </div>
    </div>
  );
}
