import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  Eye,
  FileQuestion,
  FileText,
  Home,
  LayoutGrid,
  LogOut,
  Megaphone,
  Moon,
  Play,
  Settings as SettingsIcon,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import BrandEmblem from '../../components/common/BrandEmblem.tsx';
import HeroTabletVisual from '../../components/common/HeroTabletVisual.tsx';
import PWAInstallButton from '../../components/common/PWAInstallButton.tsx';
import SampleCbtPreview, { SampleSubject } from '../../components/exam/SampleCbtPreview.tsx';
import { apiFetch, setSessionToken } from '../../lib/api.ts';
import { AuthUser, ExamResultItem, SubjectItem, UserPreferences } from '../../types/index.ts';
import {
  MockExamsView,
  PastQuestionsView,
  PracticeExamsView,
  StartCbtView,
  SubjectsView,
} from './StudentExamLaunchers.tsx';
import { AnalyticsView, ResultsView } from './StudentResultsAndAnalytics.tsx';

const DEFAULT_FOUR_SUBJECTS: SampleSubject[] = [
  { code: 'ENG', name: 'Use of English' },
  { code: 'MTH', name: 'Mathematics' },
  { code: 'PHY', name: 'Physics' },
  { code: 'CHM', name: 'Chemistry' },
];

export type StudentTab =
  | 'dashboard'
  | 'start-cbt'
  | 'practice'
  | 'mocks'
  | 'past-questions'
  | 'subjects'
  | 'results'
  | 'analytics'
  | 'materials'
  | 'leaderboard'
  | 'notifications'
  | 'profile'
  | 'settings';

interface StudentWorkspaceProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onEnterExam: (sessionId: string) => void;
  onLogout: () => void;
  initialTab?: StudentTab;
  initialResultSessionId?: string | null;
}

interface LeaderboardEntry {
  rank: number;
  userId: string;
  fullName: string;
  intendedCourse: string;
  jambYear: number;
  bestScoreOutOf400: number;
  averagePercentage: number;
  attemptsCount: number;
  isCurrentUser: boolean;
}

interface DashboardResponse {
  stats: {
    totalAttempted: number;
    averagePercentage: number;
    highestPercentage: number;
    highestScoreOutOf400: number;
    totalQuestionsAttempted: number;
    overallProgress: number;
    unreadNotificationsCount: number;
  };
  activeSession: {
    id: string;
    examTitle: string;
    totalQuestions: number;
    remainingSeconds: number;
  } | null;
  recentResults: ExamResultItem[];
  announcements: Array<{ id: string; title: string; body: string; isPinned: boolean; createdAt: string }>;
  practiceExams: Array<{ id: string; title: string; durationMinutes: number; questionCount: number }>;
  upcomingMocks: Array<{ id: string; title: string; startAt: string; durationMinutes: number; questionCount?: number }>;
  availableMaterials?: Array<{
    id: string;
    title: string;
    category: string;
    subjectName: string;
    fileSizeBytes: number;
  }>;
  leaderboard?: LeaderboardEntry[];
}

interface StudyMaterialRow {
  id: string;
  title: string;
  description: string;
  category: string;
  subjectName: string;
  subjectCode: string;
  fileName: string;
  fileSizeBytes: number;
  downloadCount: number;
}

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export default function StudentWorkspace({
  user,
  onUserUpdated,
  onEnterExam,
  onLogout,
  initialTab = 'dashboard',
  initialResultSessionId = null,
}: StudentWorkspaceProps) {
  const [tab, setTab] = useState<StudentTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showSampleCbt, setShowSampleCbt] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [randomLaunching, setRandomLaunching] = useState(false);
  const [quickLaunchMsg, setQuickLaunchMsg] = useState<string | null>(null);
  const [resultSessionToOpen, setResultSessionToOpen] = useState<string | null>(initialResultSessionId);
  const [selectedFourSubjects, setSelectedFourSubjects] = useState<SampleSubject[]>(() => {
    try {
      const raw = localStorage.getItem('acadet_selected_utme_subjects');
      if (raw) {
        const parsed = JSON.parse(raw) as SampleSubject[];
        if (Array.isArray(parsed) && parsed.length === 4) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FOUR_SUBJECTS;
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialResultSessionId) {
      setResultSessionToOpen(initialResultSessionId);
      setTab('results');
    }
  }, [initialResultSessionId]);

  const [materials, setMaterials] = useState<StudyMaterialRow[]>([]);
  const [matSubjects, setMatSubjects] = useState<SubjectItem[]>([]);
  const [matSubjectId, setMatSubjectId] = useState('');
  const [matCategory, setMatCategory] = useState('All');
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [leaderboardRows, setLeaderboardRows] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName,
    phoneNumber: user.phoneNumber || '',
    jambYear: String(user.jambYear || 2026),
    intendedCourse: user.intendedCourse || '',
    preferredInstitution: user.preferredInstitution || '',
  });
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await apiFetch<DashboardResponse>('/api/student/dashboard');
      setDashboard(data);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    if (tab === 'dashboard') {
      void loadDashboard();
    }
  }, [tab, loadDashboard]);

  useEffect(() => {
    if (tab === 'materials') {
      apiFetch<{ subjects: SubjectItem[] }>('/api/student/subjects')
        .then((r) => setMatSubjects(r.subjects))
        .catch(() => {});
      const params = new URLSearchParams();
      if (matSubjectId) params.set('subjectId', matSubjectId);
      if (matCategory !== 'All') params.set('category', matCategory);
      apiFetch<{ materials: StudyMaterialRow[] }>(`/api/student/materials?${params.toString()}`)
        .then((r) => setMaterials(r.materials))
        .catch(() => {});
    }
  }, [tab, matSubjectId, matCategory]);

  useEffect(() => {
    if (tab === 'notifications') {
      apiFetch<{ notifications: NotificationRow[] }>('/api/student/notifications')
        .then((r) => setNotifications(r.notifications))
        .catch(() => {});
    }
  }, [tab]);

  useEffect(() => {
    if (tab === 'leaderboard') {
      setLeaderboardLoading(true);
      apiFetch<{ leaderboard: LeaderboardEntry[] }>('/api/student/leaderboard')
        .then((r) => setLeaderboardRows(r.leaderboard))
        .catch(() => {})
        .finally(() => setLeaderboardLoading(false));
    }
  }, [tab]);

  const handleQuickLaunchSubject = async (subjectId: string) => {
    try {
      const res = await apiFetch<{ sessionId: string }>('/api/exams/start', {
        method: 'POST',
        body: JSON.stringify({
          examType: 'practice',
          examMode: 'timed',
          subjectIds: [subjectId],
          questionCount: 10,
          durationMinutes: 15,
        }),
      });
      onEnterExam(res.sessionId);
    } catch {
      // handled gracefully
    }
  };

  const handleStartRandomPractice = async () => {
    try {
      setRandomLaunching(true);
      setQuickLaunchMsg(null);
      const subRes = await apiFetch<{ subjects: SubjectItem[] }>('/api/student/subjects');
      const selectedCodes = new Set(selectedFourSubjects.map((s) => s.code));
      let matchedIds = subRes.subjects
        .filter((s) => selectedCodes.has(s.code) && (s.questionCount || 0) > 0)
        .map((s) => s.id);
      if (matchedIds.length === 0) {
        matchedIds = subRes.subjects.filter((s) => (s.questionCount || 0) > 0).slice(0, 4).map((s) => s.id);
      }
      if (matchedIds.length === 0) {
        setQuickLaunchMsg('No active questions available yet for random practice.');
        setRandomLaunching(false);
        return;
      }
      const res = await apiFetch<{ sessionId: string }>('/api/exams/start', {
        method: 'POST',
        body: JSON.stringify({
          examType: 'practice',
          examMode: 'timed',
          subjectIds: matchedIds,
          questionCount: 20,
          durationMinutes: 25,
          randomize: true,
        }),
      });
      onEnterExam(res.sessionId);
    } catch (err) {
      setQuickLaunchMsg(err instanceof Error ? err.message : 'Unable to start random practice.');
      setRandomLaunching(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ ...profileForm, jambYear: Number(profileForm.jambYear) }),
      });
      onUserUpdated(res.user);
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      const res = await apiFetch<{ message: string; token?: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      if (res.token) setSessionToken(res.token);
      setPwMsg(res.message);
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : 'Unable to change password.');
    }
  };

  const handleResendVerify = async () => {
    setVerifyMsg(null);
    try {
      const res = await apiFetch<{ message: string; devVerifyToken?: string }>('/api/auth/resend-verification', {
        method: 'POST',
      });
      if (res.devVerifyToken) {
        await apiFetch('/api/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token: res.devVerifyToken }),
        });
        const me = await apiFetch<{ user: AuthUser | null }>('/api/auth/me');
        if (me.user) onUserUpdated(me.user);
        setVerifyMsg('Your email is now verified.');
      } else {
        setVerifyMsg(res.message);
      }
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const updatePreference = async (patch: Partial<UserPreferences>) => {
    try {
      const res = await apiFetch<{ preferences: UserPreferences }>('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      onUserUpdated({ ...user, preferences: res.preferences });
    } catch {
      // ignore failed preference sync
    }
  };

  const navItems: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'start-cbt', label: 'Take CBT', icon: Play },
    { id: 'practice', label: 'Practice by Subject', icon: Sliders },
    { id: 'mocks', label: 'Mock Examination', icon: Award },
    { id: 'past-questions', label: 'Past Questions', icon: FileQuestion },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'results', label: 'My Results', icon: ClipboardCheck },
    { id: 'analytics', label: 'Performance', icon: BarChart3 },
    { id: 'materials', label: 'Study Materials', icon: FileText },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'notifications', label: 'Messages', icon: Bell },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const primaryMobileTabs: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'start-cbt', label: 'Take CBT', icon: Play },
    { id: 'results', label: 'Results', icon: ClipboardCheck },
    { id: 'materials', label: 'Materials', icon: FileText },
  ];

  const secondaryMobileItems = navItems.filter(
    (item) => !primaryMobileTabs.some((primary) => primary.id === item.id)
  );

  const isMoreTabActive =
    mobileNavOpen || !primaryMobileTabs.some((primary) => primary.id === tab);

  const selectTab = (next: StudentTab) => {
    setTab(next);
    setMobileNavOpen(false);
    setQuickLaunchMsg(null);
  };

  if (showSampleCbt) {
    return (
      <SampleCbtPreview
        candidateName={user.fullName}
        registrationNumber={user.registrationNumber}
        selectedSubjects={selectedFourSubjects}
        onClose={() => setShowSampleCbt(false)}
      />
    );
  }

  const firstName = user.fullName.trim().split(/\s+/)[0] || 'Candidate';
  const latestResult = dashboard?.recentResults?.[0] || null;
  const featuredAnnouncement = dashboard?.announcements?.[0] || null;
  const featuredMock = dashboard?.upcomingMocks?.[0] || null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F3F6F4] text-[#0F172A] dark:bg-slate-950 dark:text-slate-100">
      {/* Deep Institutional Green Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#073B1C] bg-[#0B5E2E] text-white shadow-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <div className="flex min-w-0 items-center gap-3">
            {tab !== 'dashboard' ? (
              <button
                type="button"
                onClick={() => selectTab('dashboard')}
                aria-label="Back to Dashboard"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => selectTab('dashboard')}
                className="flex shrink-0 items-center gap-2.5 text-left"
              >
                <BrandEmblem sizeClass="h-10 w-10" />
              </button>
            )}

            <button
              type="button"
              onClick={() => selectTab('dashboard')}
              className="hidden shrink-0 items-center gap-2.5 text-left lg:flex"
            >
              <div className="leading-tight">
                <span className="block font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap">
                  ACADET PRE JAMB CBT
                </span>
                <span className="block text-xs italic text-emerald-200 whitespace-nowrap">
                  ...Learn, Practice, Excel
                </span>
              </div>
            </button>

            <span className="hidden h-7 w-px bg-white/20 md:block" aria-hidden="true" />

            <div className="min-w-0">
              <p className="truncate font-display text-[14px] font-semibold text-white sm:text-[15px]">
                {tab === 'dashboard' ? 'JAMB UTME Practice Portal' : navItems.find((n) => n.id === tab)?.label}
              </p>
              <p className="hidden truncate text-xs text-emerald-200 sm:block">
                Subjects: {selectedFourSubjects.map((s) => s.code).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="header-green" />
            <button
              type="button"
              onClick={() => selectTab('notifications')}
              aria-label="Messages"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10"
            >
              <Bell className="h-4.5 w-4.5" strokeWidth={1.9} />
              {(dashboard?.stats.unreadNotificationsCount || 0) > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {dashboard?.stats.unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => selectTab('profile')}
              aria-label="My Profile"
              className="flex h-10 items-center gap-2.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-left transition-colors hover:bg-white/15"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
                {firstName.charAt(0).toUpperCase()}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-white whitespace-nowrap">Hello, {firstName}</p>
                <p className="text-[11px] italic text-emerald-200 whitespace-nowrap">Good luck!</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="hidden h-10 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-xs font-semibold text-emerald-100 transition-colors hover:bg-white/15 hover:text-white lg:inline-flex"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.9} />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Desktop Sub-Navigation Bar */}
        <nav
          aria-label="Portal sections"
          className="hidden border-t border-[#DCE5DF] bg-white text-[#475569] lg:block dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-6">
            {navItems
              .filter((item) => item.id !== 'notifications')
              .map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-[13px] whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[#15803D] font-bold text-[#15803D] dark:border-emerald-400 dark:text-emerald-400'
                        : 'border-transparent font-medium text-[#475569] hover:text-[#0B5E2E] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </div>
        </nav>
      </header>

      {/* Mobile Secondary Navigation & Profile Bottom Sheet */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/55 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More options"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl border-t border-[#CBD5E1] bg-white pb-[env(safe-area-inset-bottom)] shadow-lg dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="p-3.5 pb-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] p-3.5 dark:border-emerald-900/70 dark:bg-emerald-950/40">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B5E2E] font-display text-sm font-bold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-bold text-[#0F172A] dark:text-white">
                      {user.fullName}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                      {user.registrationNumber}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C5E5D1] bg-white text-[#334155] hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto px-3.5 pt-1.5 pb-4">
              <p className="mb-2 px-0.5 text-xs font-semibold tracking-wide text-[#475569] uppercase dark:text-slate-400">
                Portal Menu
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {secondaryMobileItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`flex min-h-[56px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] transition-colors ${
                        active
                          ? 'border-[#15803D] bg-[#ECFDF5] font-bold text-[#15803D] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-[#E2E8F0] bg-white font-semibold text-[#1E293B] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-[#15803D] text-white'
                            : 'border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.id === 'notifications' && (dashboard?.stats.unreadNotificationsCount || 0) > 0 && (
                        <span className="shrink-0 rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-xs font-bold text-rose-700 tabular-nums dark:bg-rose-950 dark:text-rose-300">
                          {dashboard?.stats.unreadNotificationsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 border-t border-[#E2E8F0] pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 pb-20 lg:pb-8">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
          {tab === 'dashboard' && (
            <div className="space-y-5">
              {/* Soft Institutional Green Welcome Hero Banner */}
              <section className="overflow-hidden rounded-xl border border-[#C5E5D1] bg-gradient-to-r from-[#EAF7EF] via-[#F3FBF6] to-[#E2F4E9] px-5 py-5 shadow-xs sm:px-7 sm:py-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
                <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <BrandEmblem sizeClass="h-10 w-10" />
                      <h1 className="font-display text-[23px] leading-snug font-bold tracking-tight text-[#0F172A] sm:text-[28px] dark:text-white">
                        Welcome to ACADET PRE JAMB CBT, {firstName}
                      </h1>
                    </div>
                    <p className="mt-1.5 text-[15px] sm:text-base text-[#334155] dark:text-slate-300">
                      Prepare smart. Practice well. Score higher.
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs sm:text-[13px] shadow-2xs dark:border-slate-700 dark:bg-slate-900">
                        <span className="font-medium text-[#475569] dark:text-slate-400">Student Reg Code:</span>
                        <span className="font-mono font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                          {user.registrationNumber}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSampleCbt(true)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#C5E5D1] bg-white px-3 text-xs font-semibold text-[#15803D] transition-colors hover:bg-[#ECFDF5] dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-400"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview CBT Screen</span>
                      </button>
                    </div>
                  </div>

                  <div className="hidden md:block">
                    <HeroTabletVisual />
                  </div>
                </div>
              </section>

              {/* Featured Exam / Active Session / Mock Strip */}
              <section className="rounded-xl border border-[#DCE5DF] bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B5E2E] text-white">
                      <Trophy className="h-5 w-5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="tracking-wide text-[#15803D] uppercase dark:text-emerald-400">
                          {dashboard?.activeSession
                            ? 'Paused CBT Session'
                            : featuredMock
                            ? 'Scheduled UTME Mock'
                            : '4-Subject UTME Practice'}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="text-[#475569] dark:text-slate-400">
                          {dashboard?.activeSession
                            ? 'In Progress'
                            : featuredMock
                            ? `${featuredMock.questionCount ?? 40} Questions · ${featuredMock.durationMinutes} Mins`
                            : `${selectedFourSubjects.map((s) => s.code).join(' + ')} · /400 Scoring`}
                        </span>
                      </div>
                      <h2 className="mt-1 truncate font-display text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
                        {dashboard?.activeSession
                          ? dashboard.activeSession.examTitle
                          : featuredMock
                          ? featuredMock.title
                          : `${user.jambYear} UTME Full Simulation & Subject Practice`}
                      </h2>
                      <p className="mt-0.5 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400">
                        {dashboard?.activeSession
                          ? `${dashboard.activeSession.totalQuestions} questions · Resume from where you paused`
                          : featuredMock
                          ? `Scheduled for ${new Date(featuredMock.startAt).toLocaleDateString()} · ${user.intendedCourse || 'All UTME Candidates'}`
                          : `Registered combination: ${selectedFourSubjects.map((s) => s.name).join(', ')}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (dashboard?.activeSession) {
                          onEnterExam(dashboard.activeSession.id);
                        } else if (featuredMock) {
                          selectTab('mocks');
                        } else {
                          selectTab('start-cbt');
                        }
                      }}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#15803D] px-4 text-xs sm:text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#166534]"
                    >
                      <Play className="h-4 w-4 shrink-0" strokeWidth={2.1} />
                      <span>
                        {dashboard?.activeSession
                          ? 'Resume Exam'
                          : featuredMock
                          ? 'Open Mock Exam'
                          : 'Start UTME Mock'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => selectTab('leaderboard')}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs sm:text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                    >
                      <BarChart3 className="h-4 w-4 text-[#0B5E2E] dark:text-emerald-400" strokeWidth={2} />
                      <span>Leaderboard</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* 4-Column Signature Quick Action Cards */}
              <section aria-label="Primary actions" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => selectTab('start-cbt')}
                  className="group flex flex-col items-center justify-between rounded-xl bg-[#15803D] p-5 text-center text-white shadow-xs transition-colors hover:bg-[#166534]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
                    <Play className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div className="mt-3.5">
                    <h2 className="font-display text-base font-bold text-white">Start Exam</h2>
                    <p className="mt-1 text-xs sm:text-[13px] text-emerald-100">Begin a 4-subject UTME CBT test</p>
                  </div>
                  <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#15803D] transition-transform group-hover:translate-x-0.5">
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('results')}
                  className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                    <BarChart3 className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div className="mt-3.5">
                    <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">Course Results</h2>
                    <p className="mt-1 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400">Check your performance</p>
                  </div>
                  <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5 dark:bg-emerald-600">
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('materials')}
                  className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                    <BookOpen className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div className="mt-3.5">
                    <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">Study Materials</h2>
                    <p className="mt-1 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400">Access subject tutorials &amp; notes</p>
                  </div>
                  <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5 dark:bg-emerald-600">
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('settings')}
                  className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6] dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                    <SettingsIcon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div className="mt-3.5">
                    <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">Settings</h2>
                    <p className="mt-1 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400">Adjust your preferences</p>
                  </div>
                  <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5 dark:bg-emerald-600">
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                </button>
              </section>

              {/* 2-Column Deep Institutional Green Header Cards: Important Notice & Your Activity */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Important Notice Card */}
                <section className="flex flex-col overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between bg-[#0B5E2E] px-5 py-3 text-white">
                    <div className="flex items-center gap-2.5">
                      <Megaphone className="h-4 w-4 text-emerald-200" strokeWidth={2} />
                      <h2 className="font-display text-[15px] font-bold">Important Notice</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('notifications')}
                      className="text-xs font-semibold text-emerald-200 hover:text-white hover:underline"
                    >
                      Messages
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#0F172A] uppercase dark:text-white">
                        {featuredAnnouncement?.title || 'UTME EXAMINATION GUIDELINES'}
                      </h3>
                      <p className="mt-2 text-[13px] sm:text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                        {featuredAnnouncement?.body ||
                          'Use of English is compulsory alongside three elective subjects. Every answer is saved automatically while your timer runs.'}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3.5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => selectTab('practice')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C5E5D1] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#0B5E2E] hover:bg-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400"
                      >
                        <Sliders className="h-3.5 w-3.5" />
                        <span>Practice by Subject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => selectTab('past-questions')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <FileQuestion className="h-3.5 w-3.5 text-[#15803D]" />
                        <span>Past Questions</span>
                      </button>
                      <button
                        type="button"
                        disabled={randomLaunching}
                        onClick={handleStartRandomPractice}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#334155] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Shuffle className="h-3.5 w-3.5 text-[#15803D]" />
                        <span>{randomLaunching ? 'Starting...' : 'Random Practice'}</span>
                      </button>
                    </div>
                    {quickLaunchMsg && (
                      <p className="mt-2.5 text-xs font-medium text-[#0B5E2E] dark:text-emerald-400">{quickLaunchMsg}</p>
                    )}
                  </div>
                </section>

                {/* Your Activity Card */}
                <section className="flex flex-col overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between bg-[#0B5E2E] px-5 py-3 text-white">
                    <div className="flex items-center gap-2.5">
                      <BarChart3 className="h-4 w-4 text-emerald-200" strokeWidth={2} />
                      <h2 className="font-display text-[15px] font-bold">Your Activity</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('analytics')}
                      className="text-xs font-semibold text-emerald-200 hover:text-white hover:underline"
                    >
                      Performance
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] sm:grid-cols-2 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
                      <div className="flex items-center gap-3 pb-4 sm:pr-4 sm:pb-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400">
                          <Calendar className="h-5 w-5" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs text-[#475569] dark:text-slate-400">Last Attempt:</p>
                          {latestResult ? (
                            <button
                              type="button"
                              onClick={() => {
                                setResultSessionToOpen(latestResult.sessionId);
                                selectTab('results');
                              }}
                              className="mt-0.5 truncate text-left font-display text-sm sm:text-[15px] font-bold text-[#0B5E2E] tabular-nums hover:underline dark:text-emerald-400"
                            >
                              {latestResult.scoreOutOf400}/400 ({Number(latestResult.percentage).toFixed(0)}%)
                            </button>
                          ) : (
                            <p className="mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">No attempts yet</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-4 sm:pt-0 sm:pl-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400">
                          <Trophy className="h-5 w-5" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs text-[#475569] dark:text-slate-400">Best Score:</p>
                          <p className="mt-0.5 font-mono text-lg font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                            {dashboard?.stats.highestScoreOutOf400 ?? 0}/400
                            <span className="ml-1.5 text-xs font-semibold text-[#475569] dark:text-slate-400">
                              ({dashboard?.stats.highestPercentage ?? 0}%)
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5 text-xs sm:text-[13px] text-[#475569] tabular-nums dark:border-slate-800 dark:text-slate-400">
                      <span>
                        Exams Taken: <strong className="text-[#0F172A] dark:text-white">{dashboard?.stats.totalAttempted ?? 0}</strong> ·{' '}
                        Avg: <strong className="text-[#15803D] dark:text-emerald-400">{dashboard?.stats.averagePercentage ?? 0}%</strong> ·{' '}
                        Questions: <strong className="text-[#0F172A] dark:text-white">{dashboard?.stats.totalQuestionsAttempted ?? 0}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => selectTab('results')}
                        className="font-bold text-[#15803D] hover:underline dark:text-emerald-400"
                      >
                        All Results
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* Registered 4 Subjects + Recent History + Leaderboard Row */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                        <BookOpen className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <h2 className="font-display text-[15px] font-bold text-[#0F172A] dark:text-white">
                        Four-Subject Combination
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('start-cbt')}
                      className="text-xs font-bold text-[#15803D] hover:underline dark:text-emerald-400"
                    >
                      Change
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
                    {selectedFourSubjects.map((sub, idx) => (
                      <div
                        key={sub.code}
                        className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                      >
                        <span className="truncate text-[13px] font-semibold text-[#0F172A] dark:text-slate-200">
                          {sub.name}
                        </span>
                        <span className="shrink-0 rounded border border-[#C5E5D1] bg-[#ECFDF5] px-1.5 py-0.5 font-mono text-xs font-bold text-[#0B5E2E] dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400">
                          {idx === 0 ? 'COMP' : sub.code}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                        <ClipboardCheck className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <h2 className="font-display text-[15px] font-bold text-[#0F172A] dark:text-white">
                        Recent History
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('results')}
                      className="text-xs font-bold text-[#15803D] hover:underline dark:text-emerald-400"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {(dashboard?.recentResults || []).length === 0 ? (
                      <p className="p-4 text-sm text-[#475569] dark:text-slate-400">
                        No examinations completed yet.
                      </p>
                    ) : (
                      dashboard!.recentResults.slice(0, 3).map((r) => (
                        <div key={r.id} className="flex items-center justify-between gap-2.5 px-4 py-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#0F172A] dark:text-white">
                              {r.examTitle}
                            </p>
                            <p className="text-xs text-[#475569] tabular-nums dark:text-slate-400">
                              {r.correctCount}/{r.totalQuestions} · {new Date(r.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setResultSessionToOpen(r.sessionId);
                              selectTab('results');
                            }}
                            className="shrink-0 rounded-lg border border-[#C5E5D1] bg-[#ECFDF5] px-2.5 py-1 font-mono text-xs font-bold text-[#0B5E2E] tabular-nums hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          >
                            {r.scoreOutOf400}/400
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400">
                        <Trophy className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <h2 className="font-display text-[15px] font-bold text-[#0F172A] dark:text-white">
                        Top Rankings
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('leaderboard')}
                      className="text-xs font-bold text-[#15803D] hover:underline dark:text-emerald-400"
                    >
                      All
                    </button>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {(dashboard?.leaderboard || []).length === 0 ? (
                      <p className="p-4 text-sm text-[#475569] dark:text-slate-400">No rankings yet.</p>
                    ) : (
                      dashboard!.leaderboard!.slice(0, 3).map((entry) => (
                        <div
                          key={entry.userId}
                          className={`flex items-center justify-between gap-2 px-4 py-3 ${
                            entry.isCurrentUser ? 'bg-[#ECFDF5] dark:bg-emerald-950/35' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold tabular-nums ${
                                entry.rank === 1
                                  ? 'bg-[#0B5E2E] text-white'
                                  : 'border border-[#C5E5D1] bg-[#ECFDF5] text-[#0B5E2E]'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                            <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                              {entry.fullName} {entry.isCurrentUser ? '(You)' : ''}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
                            {entry.bestScoreOutOf400}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === 'start-cbt' && (
            <StartCbtView
              student={user}
              onSubjectsChanged={(subs) => setSelectedFourSubjects(subs)}
              onSessionStarted={onEnterExam}
            />
          )}
          {tab === 'practice' && <PracticeExamsView onSessionStarted={onEnterExam} />}
          {tab === 'mocks' && (
            <MockExamsView
              onSessionStarted={onEnterExam}
              onViewResult={(sId) => {
                setResultSessionToOpen(sId);
                selectTab('results');
              }}
            />
          )}
          {tab === 'past-questions' && <PastQuestionsView onSessionStarted={onEnterExam} />}
          {tab === 'subjects' && <SubjectsView onLaunchSubject={handleQuickLaunchSubject} />}
          {tab === 'results' && (
            <ResultsView
              student={user}
              initialSessionId={resultSessionToOpen}
              onClearInitialSession={() => setResultSessionToOpen(null)}
            />
          )}
          {tab === 'analytics' && <AnalyticsView />}

          {tab === 'leaderboard' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Trophy className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div>
                  <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                    UTME Candidate Leaderboard
                  </h1>
                  <p className="mt-1 text-sm sm:text-[15px] text-[#475569] dark:text-slate-400">
                    Top candidate scores based on completed UTME CBT examinations.
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                {leaderboardLoading ? (
                  <p className="p-6 text-center text-sm text-[#475569]">Loading leaderboard...</p>
                ) : leaderboardRows.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[#475569]">
                    No ranked examinations yet. Complete an examination to join the leaderboard.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#0B5E2E] text-xs sm:text-[13px] font-bold text-white">
                        <tr>
                          <th className="px-4 py-3.5">Rank</th>
                          <th className="px-4 py-3.5">Candidate</th>
                          <th className="px-4 py-3.5">Course</th>
                          <th className="px-4 py-3.5 text-right">Attempts</th>
                          <th className="px-4 py-3.5 text-right">Avg %</th>
                          <th className="px-4 py-3.5 text-right">Best Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {leaderboardRows.map((row) => (
                          <tr
                            key={row.userId}
                            className={row.isCurrentUser ? 'bg-[#ECFDF5] dark:bg-emerald-950/35' : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40'}
                          >
                            <td className="px-4 py-3.5 font-mono text-[13px] font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                              #{row.rank}
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-[#0F172A] dark:text-white">
                              {row.fullName}{' '}
                              {row.isCurrentUser && (
                                <span className="font-bold text-[#15803D] dark:text-emerald-400">(You)</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-[13px] text-[#475569] dark:text-slate-400">
                              {row.intendedCourse}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-[13px] tabular-nums">
                              {row.attemptsCount}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-[13px] tabular-nums">
                              {row.averagePercentage}%
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-[13px] font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                              {row.bestScoreOutOf400}/400
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'materials' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <FileText className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div>
                  <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                    Study Materials
                  </h1>
                  <p className="mt-1 text-sm sm:text-[15px] text-[#475569] dark:text-slate-400">
                    Download notes, tutorials, and past question files by subject.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#DCE5DF] bg-white p-4 shadow-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
                <select
                  value={matSubjectId}
                  onChange={(e) => setMatSubjectId(e.target.value)}
                  className="h-11 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">All Subjects</option>
                  {matSubjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <select
                  value={matCategory}
                  onChange={(e) => setMatCategory(e.target.value)}
                  className="h-11 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="All">All Categories</option>
                  <option value="Past Questions">Past Questions</option>
                  <option value="Tutorials">Tutorials</option>
                  <option value="Study Notes">Study Notes</option>
                  <option value="Revision Materials">Revision Materials</option>
                </select>
              </div>

              <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {materials.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[#475569]">No study materials found.</p>
                ) : (
                  materials.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-[13px] font-semibold text-[#15803D] dark:text-emerald-400">
                          {m.subjectName} · {m.category} · {(m.fileSizeBytes / 1024).toFixed(1)} KB
                        </p>
                        <h3 className="mt-0.5 text-base font-bold text-[#0F172A] dark:text-white">{m.title}</h3>
                        <p className="mt-1 text-[13px] sm:text-sm text-[#475569] dark:text-slate-400">{m.description}</p>
                      </div>
                      <a
                        href={`/api/student/materials/${m.id}/download`}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#166534]"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download</span>
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Bell className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                    Messages
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await apiFetch('/api/student/notifications/read-all', { method: 'POST' });
                      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                      void loadDashboard();
                    } catch {
                      // handled gracefully
                    }
                  }}
                  className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Mark All Read
                </button>
              </div>
              <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[#475569]">No messages yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={async () => {
                        if (!n.isRead) {
                          try {
                            await apiFetch(`/api/student/notifications/${n.id}/read`, { method: 'POST' });
                            setNotifications((prev) =>
                              prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                            );
                          } catch {
                            // handled gracefully
                          }
                        }
                      }}
                      className={`cursor-pointer p-4 sm:p-5 ${n.isRead ? '' : 'bg-[#ECFDF5] dark:bg-emerald-950/30'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-[#0F172A] dark:text-white">{n.title}</h3>
                        <span className="text-xs text-[#475569] tabular-nums">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#334155] dark:text-slate-300">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2.5 bg-[#0B5E2E] px-5 py-3.5 text-white">
                  <UserIcon className="h-4 w-4 text-emerald-200" strokeWidth={1.9} />
                  <h1 className="font-display text-base sm:text-lg font-bold">Candidate Profile</h1>
                </div>

                <div className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <div>
                      <p className="text-xs font-medium text-[#475569] dark:text-slate-400">Registration Number</p>
                      <p className="mt-0.5 font-mono text-base font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                        {user.registrationNumber}
                      </p>
                    </div>
                    {user.emailVerified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" /> Email Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendVerify}
                        className="min-h-[38px] rounded-lg bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Verify Email
                      </button>
                    )}
                  </div>
                  {verifyMsg && <p className="mt-2.5 text-xs font-semibold text-[#15803D]">{verifyMsg}</p>}

                  <form onSubmit={handleSaveProfile} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">Full Name</label>
                      <input
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">Phone Number</label>
                      <input
                        value={profileForm.phoneNumber}
                        onChange={(e) => setProfileForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">JAMB Year</label>
                      <input
                        type="number"
                        value={profileForm.jambYear}
                        onChange={(e) => setProfileForm((f) => ({ ...f, jambYear: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">Intended Course</label>
                      <input
                        value={profileForm.intendedCourse}
                        onChange={(e) => setProfileForm((f) => ({ ...f, intendedCourse: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">Preferred Institution</label>
                      <input
                        value={profileForm.preferredInstitution}
                        onChange={(e) => setProfileForm((f) => ({ ...f, preferredInstitution: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    {profileMsg && <p className="sm:col-span-2 text-[13px] font-semibold text-[#15803D]">{profileMsg}</p>}
                    <div className="sm:col-span-2">
                      <button type="submit" className="min-h-[44px] rounded-lg bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]">
                        Save Profile
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2.5 bg-[#0B5E2E] px-5 py-3.5 text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-200" strokeWidth={1.9} />
                  <h2 className="font-display text-base sm:text-lg font-bold">Change Password</h2>
                </div>
                <form onSubmit={handleChangePassword} className="space-y-4 p-5">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">Current Password</label>
                    <input
                      type="password"
                      required
                      value={pwForm.currentPassword}
                      onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                      className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-[#334155] dark:text-slate-300">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                      className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  {pwMsg && <p className="text-[13px] font-semibold text-[#0B5E2E]">{pwMsg}</p>}
                  <button type="submit" className="min-h-[44px] rounded-lg bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]">
                    Update Password
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="max-w-2xl overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3 bg-[#0B5E2E] px-5 py-4 text-white">
                <SettingsIcon className="h-5 w-5 text-emerald-200" strokeWidth={1.9} />
                <div>
                  <h1 className="font-display text-lg sm:text-xl font-bold">Examination Settings</h1>
                  <p className="text-xs text-emerald-200">Changes are saved automatically to your account.</p>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0] px-5 py-2 dark:divide-slate-800">
                <div className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">Display Theme</p>
                    <p className="text-[13px] text-[#475569] dark:text-slate-400">Choose light or dark screen mode</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updatePreference({ theme: user.preferences?.theme === 'dark' ? 'light' : 'dark' })
                    }
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-[13px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {user.preferences?.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#0B5E2E]" />}
                    <span>{user.preferences?.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">Question Text Size</p>
                    <p className="text-[13px] text-[#475569] dark:text-slate-400">Adjust question font size inside the exam screen</p>
                  </div>
                  <select
                    value={user.preferences?.fontSize || 'normal'}
                    onChange={(e) => updatePreference({ fontSize: e.target.value as 'normal' | 'large' })}
                    className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="normal">Standard</option>
                    <option value="large">Large</option>
                  </select>
                </div>

                <label className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">Show Question Palette</p>
                    <p className="text-[13px] text-[#475569] dark:text-slate-400">Display question palette beside questions on desktop</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={user.preferences?.showQuestionPalette !== false}
                    onChange={(e) => updatePreference({ showQuestionPalette: e.target.checked })}
                    className="h-5 w-5 rounded accent-[#15803D]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">Move to Next Question Automatically</p>
                    <p className="text-[13px] text-[#475569] dark:text-slate-400">Advance after picking option A, B, C, or D</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(user.preferences?.autoNextQuestion)}
                    onChange={(e) => updatePreference({ autoNextQuestion: e.target.checked })}
                    className="h-5 w-5 rounded accent-[#15803D]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Deep Institutional Green Footer Bar (Desktop & Tablet) */}
      <footer className="hidden border-t border-[#073B1C] bg-[#0B5E2E] text-white lg:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs">
          <div className="flex items-center gap-2.5">
            <BrandEmblem sizeClass="h-7 w-7" />
            <span className="text-emerald-100">
              &copy; {new Date().getFullYear()} ACADET PRE JAMB CBT. All rights reserved.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-emerald-100">
            <button type="button" onClick={() => selectTab('subjects')} className="hover:text-white hover:underline">
              Subjects
            </button>
            <button type="button" onClick={() => selectTab('practice')} className="hover:text-white hover:underline">
              Practice
            </button>
            <button type="button" onClick={() => selectTab('results')} className="hover:text-white hover:underline">
              Results
            </button>
            <button type="button" onClick={() => selectTab('leaderboard')} className="hover:text-white hover:underline">
              Leaderboard
            </button>
            <span className="text-white/30" aria-hidden="true">|</span>
            <span className="font-medium text-emerald-200">Powered by Acadet Learning Hub</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-[#DCE5DF] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(15,23,42,0.05)] lg:hidden dark:border-slate-800 dark:bg-slate-900"
      >
        {primaryMobileTabs.map((item) => {
          const Icon = item.icon;
          const active = !mobileNavOpen && tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
                active
                  ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D] dark:border-emerald-400 dark:bg-emerald-950/30 dark:text-emerald-400'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.2 : 1.75} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          aria-expanded={mobileNavOpen}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            isMoreTabActive
              ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D] dark:border-emerald-400 dark:bg-emerald-950/30 dark:text-emerald-400'
              : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <LayoutGrid className="h-5 w-5 shrink-0" strokeWidth={isMoreTabActive ? 2.2 : 1.75} />
          <span className="whitespace-nowrap">More</span>
        </button>
      </nav>
    </div>
  );
}
