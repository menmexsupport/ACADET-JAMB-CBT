import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileQuestion,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
  LogIn,
  Monitor,
  Phone,
  Play,
  Sliders,
  UserPlus,
  X,
} from 'lucide-react';
import cbtHallImg from '../../assets/images/cbt_exam_hall_1795681516128.jpg';
import BrandEmblem from '../../components/common/BrandEmblem.tsx';
import PWAInstallButton from '../../components/common/PWAInstallButton.tsx';
import SampleCbtPreview, { SampleSubject } from '../../components/exam/SampleCbtPreview.tsx';
import { apiFetch, setSessionToken } from '../../lib/api.ts';
import { AuthUser, PlatformSettings, SubjectCombinationItem, SubjectItem } from '../../types/index.ts';

export type PublicRoute =
  | '/'
  | '/about'
  | '/how-it-works'
  | '/subjects'
  | '/features'
  | '/faq'
  | '/contact'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/reset-password'
  | '/verify-email';

interface PublicSiteProps {
  route: PublicRoute;
  onNavigate: (path: string) => void;
  onAuthenticated: (user: AuthUser) => void;
}

interface OverviewData {
  settings: PlatformSettings;
  subjects: SubjectItem[];
  combinations: SubjectCombinationItem[];
  stats: {
    subjectsCount: number;
    questionsCount: number;
    studentsCount: number;
    completedExamsCount: number;
    materialsCount: number;
  };
}

const DEFAULT_SAMPLE_SUBJECTS: SampleSubject[] = [
  { code: 'ENG', name: 'Use of English' },
  { code: 'MTH', name: 'Mathematics' },
  { code: 'PHY', name: 'Physics' },
  { code: 'CHM', name: 'Chemistry' },
];

const FAQ_ITEMS = [
  {
    q: 'How are the four JAMB subjects selected?',
    a: 'Use of English is compulsory for every candidate. You select three other subjects from the 25 available JAMB subjects or pick one of the preset course combinations.',
  },
  {
    q: 'What happens if my page refreshes or my connection drops during an examination?',
    a: 'Every answer you click and every question you mark is saved automatically on the server. When you open your account again, you can continue from where you stopped with your remaining time.',
  },
  {
    q: 'What is the difference between Sample Practice Questions and Past Questions?',
    a: 'Every question clearly shows its source. Practice questions are curriculum-based exercises, while past questions show their examination year.',
  },
  {
    q: 'Can I check correct answers and explanations after submitting?',
    a: 'Yes. Immediately you submit your examination, you see your score out of 400, your subject-by-subject scores, and the explanation for each question.',
  },
  {
    q: 'How do scheduled Mock Examinations work?',
    a: 'Mock examinations run during scheduled dates set by the examination administrator. Registered students can start the test during the open window.',
  },
];

const CORE_FEATURES = [
  {
    title: 'CBT Practice',
    desc: 'Authentic computer-based examination screen with question palette and countdown timer.',
    icon: Monitor,
  },
  {
    title: 'UTME-Style Questions',
    desc: 'Curriculum-aligned 4-subject UTME questions covering Use of English and core electives.',
    icon: FileQuestion,
  },
  {
    title: 'Instant Examination Results',
    desc: 'Immediate UTME scoring out of 400 with complete subject-by-subject breakdown.',
    icon: ClipboardCheck,
  },
  {
    title: 'Performance Tracking',
    desc: 'Monitor your average accuracy, attempt history, and readiness across every subject.',
    icon: BarChart3,
  },
  {
    title: 'Study Materials',
    desc: 'Access downloadable subject notes, revision handouts, and past question files.',
    icon: FileText,
  },
  {
    title: 'Detailed Explanations',
    desc: 'Review every question after submission with verified answers and clear explanations.',
    icon: BookOpen,
  },
];

const ROUTE_TITLES: Record<PublicRoute, string> = {
  '/': 'CBT Examination Workstation',
  '/about': 'About Pre-JAMB Academy CBT',
  '/how-it-works': 'How the CBT App Works',
  '/subjects': 'UTME Subjects & Combinations',
  '/features': 'CBT Application Modules',
  '/faq': 'Examination Guide & FAQs',
  '/contact': 'Candidate Support Desk',
  '/login': 'Candidate & Admin Login',
  '/register': 'Candidate Registration',
  '/forgot-password': 'Reset Password',
  '/reset-password': 'Choose New Password',
  '/verify-email': 'Email Verification',
};

export default function PublicSite({ route, onNavigate, onAuthenticated }: PublicSiteProps) {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [showSampleCbt, setShowSampleCbt] = useState(false);
  const [selectedSampleCodes, setSelectedSampleCodes] = useState<string[]>(['ENG', 'MTH', 'PHY', 'CHM']);
  const [subjectCategory, setSubjectCategory] = useState<'All' | 'Compulsory' | 'Science' | 'Commercial' | 'Arts'>('All');

  // Login state
  const [loginMode, setLoginMode] = useState<'student' | 'admin'>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Register state
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    username: '',
    password: '',
    phoneNumber: '',
    jambYear: '2026',
    intendedCourse: '',
    preferredInstitution: '',
  });

  // Forgot / Reset / Verify state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [verifyStatus, setVerifyStatus] = useState<string | null>(null);

  // Contact state
  const [contactForm, setContactForm] = useState({ fullName: '', email: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);

  const loadOverview = async (retriesLeft = 4): Promise<void> => {
    setOverviewLoading(true);
    setOverviewError(false);
    try {
      const data = await apiFetch<OverviewData>('/api/public/overview');
      setOverview(data);
      setOverviewLoading(false);
    } catch {
      if (retriesLeft > 0) {
        setTimeout(() => {
          void loadOverview(retriesLeft - 1);
        }, 1200);
      } else {
        setOverviewError(true);
        setOverviewLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (route === '/reset-password') {
      const t = params.get('token') || '';
      if (t) setResetToken(t);
    }
    if (route === '/verify-email') {
      const t = params.get('token') || '';
      if (t) {
        apiFetch<{ message: string }>('/api/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token: t }),
        })
          .then((res) => setVerifyStatus(res.message))
          .catch((err) => setVerifyStatus(err instanceof Error ? err.message : 'Verification failed.'));
      }
    }
  }, [route]);

  const resolvedSampleSubjects = useMemo<SampleSubject[]>(() => {
    const subs = overview?.subjects || [];
    if (subs.length === 0) return DEFAULT_SAMPLE_SUBJECTS;
    const mapped = selectedSampleCodes
      .map((code) => {
        const match = subs.find((s) => s.code === code);
        return match ? { code: match.code, name: match.name } : null;
      })
      .filter((item): item is SampleSubject => Boolean(item));
    return mapped.length === 4 ? mapped : DEFAULT_SAMPLE_SUBJECTS;
  }, [overview?.subjects, selectedSampleCodes]);

  const toggleSampleElective = (code: string) => {
    if (code === 'ENG') return;
    setSelectedSampleCodes((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 2) return prev;
        return prev.filter((c) => c !== code);
      }
      if (prev.length >= 4) {
        return ['ENG', ...prev.filter((c) => c !== 'ENG').slice(1), code];
      }
      return [...prev, code];
    });
  };

  const applyCombination = (codes: string[]) => {
    const unique = Array.from(new Set(['ENG', ...codes])).slice(0, 4);
    if (unique.length === 4) {
      setSelectedSampleCodes(unique);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setAuthLoading(true);
    try {
      const endpoint = loginMode === 'admin' ? '/api/auth/admin/login' : '/api/auth/login';
      const res = await apiFetch<{ user: AuthUser; token?: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      if (res.token) setSessionToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to log in. Please check your details.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          ...regForm,
          jambYear: Number(regForm.jambYear),
        }),
      });
      if (res.token) setSessionToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail }),
      });
      setAuthSuccess(res.message);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send reset request.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword: resetNewPassword }),
      });
      setAuthSuccess(res.message);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify(contactForm),
      });
      setContactStatus(res.message);
      setContactForm({ fullName: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus(err instanceof Error ? err.message : 'Failed to send message.');
    }
  };

  const go = (path: string) => {
    setMobileMoreOpen(false);
    setAuthError(null);
    setAuthSuccess(null);
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (showSampleCbt) {
    return (
      <SampleCbtPreview
        selectedSubjects={resolvedSampleSubjects}
        onClose={() => setShowSampleCbt(false)}
      />
    );
  }

  const sidebarItems: Array<{ label: string; path: PublicRoute; icon: typeof Home }> = [
    { label: 'CBT Workstation', path: '/', icon: Home },
    { label: 'UTME Subjects', path: '/subjects', icon: BookOpen },
    { label: 'Portal Features', path: '/features', icon: Sliders },
    { label: 'How CBT Works', path: '/how-it-works', icon: ClipboardCheck },
    { label: 'FAQs & Guide', path: '/faq', icon: HelpCircle },
    { label: 'About Portal', path: '/about', icon: FileText },
    { label: 'Support Desk', path: '/contact', icon: Phone },
  ];

  const isMoreActive =
    mobileMoreOpen ||
    ['/register', '/how-it-works', '/features', '/faq', '/about', '/contact', '/forgot-password'].includes(route);

  return (
    <div className="flex min-h-[100dvh] bg-[#F4F6F8] text-[#111827] lg:h-[100dvh] lg:overflow-hidden">
      {/* Deep Green Desktop CBT App Rail */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#084722] bg-[#0B5E2E] text-emerald-50 lg:flex">
        <button
          type="button"
          onClick={() => go('/')}
          className="flex h-16 items-center gap-3 border-b border-white/15 px-4 text-left hover:bg-[#094D25]"
        >
          <BrandEmblem sizeClass="h-9 w-9" />
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-display text-[15px] font-bold text-white">
              Pre-JAMB Academy CBT
            </span>
            <span className="block truncate text-xs text-emerald-100/90">
              UTME Examination App
            </span>
          </div>
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3.5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? 'bg-white font-semibold text-[#0B5E2E] shadow-xs'
                    : 'font-medium text-emerald-50/95 hover:bg-[#094D25] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.1 : 1.8} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-2.5">
            <button
              type="button"
              onClick={() => setShowSampleCbt(true)}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border border-white/30 bg-[#094D25] px-3 py-2 text-left text-sm font-bold text-white hover:bg-[#084722]"
            >
              <Play className="h-4 w-4 shrink-0" />
              <span className="truncate">Launch Sample CBT</span>
            </button>
          </div>
        </nav>

        <div className="space-y-2 border-t border-white/15 p-3">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => go('/login')}
            className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold ${
              route === '/login'
                ? 'bg-white text-[#0B5E2E]'
                : 'border border-white/30 bg-[#094D25] text-white hover:bg-[#084722]'
            }`}
          >
            <LogIn className="h-4 w-4 shrink-0" />
            <span>Candidate Login</span>
          </button>
          <button
            type="button"
            onClick={() => go('/register')}
            className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-bold ${
              route === '/register'
                ? 'bg-emerald-100 text-[#0B5E2E]'
                : 'bg-white text-[#0B5E2E] hover:bg-emerald-50'
            }`}
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>Create Account</span>
          </button>
        </div>
      </aside>

      {/* Mobile Secondary App Menu Bottom Sheet */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/55 lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="App navigation menu"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-xl border-t border-[#CBD5E1] bg-white pb-[env(safe-area-inset-bottom)] shadow-lg"
          >
            <div className="p-3.5 pb-2">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandEmblem sizeClass="h-9 w-9" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-bold text-[#0B5E2E]">
                      Pre-JAMB Academy CBT
                    </p>
                    <p className="text-xs text-[#475569]">UTME Examination Portal</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#BBF7D0] bg-white text-[#374151] hover:bg-emerald-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[65vh] space-y-3 overflow-y-auto px-3.5 pt-1.5 pb-4">
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Create Account', path: '/register', icon: UserPlus },
                  { label: 'How CBT Works', path: '/how-it-works', icon: ClipboardCheck },
                  { label: 'Portal Features', path: '/features', icon: Sliders },
                  { label: 'FAQs & Guide', path: '/faq', icon: HelpCircle },
                  { label: 'About Portal', path: '/about', icon: FileText },
                  { label: 'Support Desk', path: '/contact', icon: Phone },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = route === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => go(item.path)}
                      className={`flex min-h-[54px] items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors ${
                        active
                          ? 'border-[#0B5E2E] bg-[#F0FDF4] font-bold text-[#0B5E2E]'
                          : 'border-[#E2E8F0] bg-white font-semibold text-[#1E293B] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                          active
                            ? 'bg-[#0B5E2E] text-white'
                            : 'border border-[#D1FAE5] bg-[#ECFDF5] text-[#0B5E2E]'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                <div className="flex items-center gap-3 text-xs font-semibold text-[#0B5E2E]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setPolicyModal('privacy');
                    }}
                  >
                    Privacy Notice
                  </button>
                  <span className="text-[#CBD5E1]">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setPolicyModal('terms');
                    }}
                  >
                    Terms of Use
                  </button>
                </div>
                <PWAInstallButton variant="header-light" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Full-App Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:overflow-hidden lg:pb-0">
        {/* Compact Application Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#CBD5E1] bg-white px-4 sm:px-6 lg:h-16">
          <div className="flex min-w-0 items-center gap-2.5">
            {route !== '/' ? (
              <button
                type="button"
                onClick={() => go('/')}
                aria-label="Back to CBT Workstation"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#111827] hover:bg-slate-100 lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <div className="lg:hidden">
                <BrandEmblem sizeClass="h-8 w-8" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate font-display text-[15px] font-bold text-[#111827] sm:text-base">
                {route === '/' ? (
                  <>
                    <span className="lg:hidden">Pre-JAMB Academy CBT</span>
                    <span className="hidden lg:inline">{ROUTE_TITLES['/']}</span>
                  </>
                ) : (
                  ROUTE_TITLES[route]
                )}
              </h1>
              <p className="hidden truncate text-xs text-[#475569] sm:block">
                {overview?.stats.subjectsCount ?? 25} UTME Subjects · {overview?.stats.questionsCount ?? 100}+ Questions · Instant /400 Scoring
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="header-light" />
            <button
              type="button"
              onClick={() => go('/login')}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#0B5E2E] bg-white px-3.5 text-xs sm:text-[13px] font-bold text-[#0B5E2E] whitespace-nowrap hover:bg-[#F0FDF4]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={() => go('/register')}
              className="hidden h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#0B5E2E] px-3.5 text-xs sm:text-[13px] font-bold text-white whitespace-nowrap hover:bg-[#084722] sm:inline-flex"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Account</span>
            </button>
          </div>
        </header>

        {/* Scrollable Application Workspace */}
        <main className="flex-1 lg:overflow-y-auto">
          {route === '/' && (
            <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-6">
              {/* CBT Workstation Banner Card */}
              <section className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs">
                <div className="grid grid-cols-1 items-center lg:grid-cols-12">
                  <div className="p-5 sm:p-6 lg:col-span-7">
                    <p className="text-xs sm:text-[13px] font-bold tracking-wide text-[#0B5E2E] uppercase">
                      JAMB UTME Computer-Based Examination System
                    </p>
                    <h2 className="mt-1.5 font-display text-[22px] leading-snug font-bold tracking-tight text-[#111827] sm:text-[26px]">
                      Prepare for JAMB UTME with Confidence
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-[#475569]">
                      Practise with realistic UTME-style questions, improve your examination speed, monitor your performance and prepare effectively for your upcoming JAMB examination.
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowSampleCbt(true)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B5E2E] px-4.5 py-2 text-sm font-bold text-white shadow-xs hover:bg-[#084722]"
                      >
                        <Play className="h-4 w-4" />
                        <span>Launch Sample CBT</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => go('/register')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#0B5E2E]/40 bg-[#F0FDF4] px-4 py-2 text-sm font-bold text-[#0B5E2E] hover:bg-[#DCFCE7]"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>Create Account</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => go('/login')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#111827] hover:bg-slate-100"
                      >
                        <LogIn className="h-4 w-4 text-[#0B5E2E]" />
                        <span>Candidate Login</span>
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-[#CBD5E1] bg-[#F8FAFC] lg:col-span-5 lg:h-full lg:border-t-0 lg:border-l">
                    <div className="relative aspect-[16/9] w-full lg:h-full lg:min-h-[220px] lg:aspect-auto">
                      <img
                        src={cbtHallImg}
                        alt="Computer-based examination hall workstations"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Interactive 4-Subject CBT Simulator Setup */}
              <section className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D1FAE5] bg-[#F0FDF4] px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#BBF7D0] bg-white text-[#0B5E2E]">
                      <Monitor className="h-4 w-4" strokeWidth={1.9} />
                    </span>
                    <div>
                      <h3 className="font-display text-[15px] sm:text-[17px] font-bold text-[#0B5E2E]">
                        Quick CBT Exam Configuration
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#475569]">
                        Use of English is compulsory. Choose a course preset or pick three elective subjects.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSampleCbt(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B5E2E] px-4 text-xs sm:text-[13px] font-bold text-white shadow-xs hover:bg-[#084722]"
                  >
                    <Monitor className="h-4 w-4" />
                    <span>Open Exam Hall ({resolvedSampleSubjects.length}/4)</span>
                  </button>
                </div>

                <div className="space-y-4 p-5">
                  {/* Active 4 Selected Subjects */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {resolvedSampleSubjects.map((sub, idx) => (
                      <div
                        key={sub.code}
                        className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2"
                      >
                        <span className="truncate text-[13px] sm:text-sm font-semibold text-[#111827]">{sub.name}</span>
                        <span className="ml-2 shrink-0 rounded border border-[#BBF7D0] bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-[#0B5E2E]">
                          {idx === 0 ? 'COMP' : sub.code}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Course Presets */}
                  {(overview?.combinations || []).length > 0 && (
                    <div>
                      <p className="mb-2 text-[13px] font-semibold text-[#374151]">Course Presets:</p>
                      <div className="flex flex-wrap gap-2">
                        {overview!.combinations.slice(0, 6).map((combo) => (
                          <button
                            key={combo.id}
                            type="button"
                            onClick={() => applyCombination(combo.subjectCodes)}
                            className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs sm:text-[13px] font-semibold text-[#111827] transition-colors hover:border-[#0B5E2E] hover:bg-[#F0FDF4] hover:text-[#0B5E2E]"
                          >
                            {combo.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Subject Selector Grid */}
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <p className="text-[13px] font-semibold text-[#374151]">
                        Available UTME Subjects ({overview?.subjects.length ?? 25}):
                      </p>
                      <button
                        type="button"
                        onClick={() => go('/subjects')}
                        className="text-xs sm:text-[13px] font-bold text-[#0B5E2E] hover:underline"
                      >
                        Full Subject Directory
                      </button>
                    </div>
                    {overviewLoading && (!overview || overview.subjects.length === 0) ? (
                      <p className="text-sm text-[#475569]">Loading available JAMB subjects...</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                        {(overview?.subjects || []).slice(0, 15).map((sub) => {
                          const selected = selectedSampleCodes.includes(sub.code);
                          const isEng = sub.code === 'ENG';
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              disabled={isEng}
                              onClick={() => toggleSampleElective(sub.code)}
                              className={`flex min-h-[42px] items-center justify-between rounded-lg border px-3 py-2 text-left text-xs sm:text-[13px] transition-colors ${
                                selected
                                  ? 'border-[#0B5E2E] bg-[#0B5E2E] font-bold text-white'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] font-medium text-[#111827] hover:border-[#0B5E2E]'
                              }`}
                            >
                              <span className="truncate">{sub.name}</span>
                              <span
                                className={`ml-1.5 shrink-0 font-mono text-xs ${
                                  selected ? 'text-emerald-100' : 'text-[#0B5E2E]'
                                }`}
                              >
                                {sub.code}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* App Capabilities & Examination Guide Split */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D1FAE5] bg-[#ECFDF5] text-[#0B5E2E]">
                        <Sliders className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <h3 className="font-display text-base sm:text-[17px] font-bold text-[#111827]">
                        CBT Application Modules
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('/features')}
                      className="text-xs sm:text-[13px] font-bold text-[#0B5E2E] hover:underline"
                    >
                      View Details
                    </button>
                  </div>
                  <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] sm:grid-cols-2 sm:divide-x">
                    {CORE_FEATURES.map((feat) => {
                      const Icon = feat.icon;
                      return (
                        <div key={feat.title} className="p-4 sm:p-5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#D1FAE5] bg-[#ECFDF5] text-[#0B5E2E]">
                              <Icon className="h-4 w-4" strokeWidth={1.9} />
                            </span>
                            <h4 className="text-sm font-bold text-[#111827]">{feat.title}</h4>
                          </div>
                          <p className="mt-2 text-[13px] leading-relaxed text-[#475569]">{feat.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#D1FAE5] bg-[#F0FDF4] px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#BBF7D0] bg-white text-[#0B5E2E]">
                          <HelpCircle className="h-4 w-4" strokeWidth={1.9} />
                        </span>
                        <h3 className="font-display text-base sm:text-[17px] font-bold text-[#0B5E2E]">
                          Candidate Guide &amp; Support
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => go('/faq')}
                        className="text-xs sm:text-[13px] font-bold text-[#0B5E2E] hover:underline"
                      >
                        All FAQs
                      </button>
                    </div>
                    <div className="divide-y divide-[#E2E8F0]">
                      {FAQ_ITEMS.slice(0, 3).map((item, idx) => (
                        <div key={item.q}>
                          <button
                            type="button"
                            onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                            className="flex min-h-[46px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] sm:text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC]"
                          >
                            <span>{item.q}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-[#475569] transition-transform ${
                                openFaq === idx ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {openFaq === idx && (
                            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] leading-relaxed text-[#334155]">
                              {item.a}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs sm:text-[13px]">
                    <span className="font-medium text-[#475569]">
                      {overview?.settings.supportEmail || 'support@acadetjamb.com'}
                    </span>
                    <div className="flex items-center gap-3 font-bold text-[#0B5E2E]">
                      <button type="button" onClick={() => setPolicyModal('privacy')} className="hover:underline">
                        Privacy
                      </button>
                      <button type="button" onClick={() => setPolicyModal('terms')} className="hover:underline">
                        Terms
                      </button>
                      <button type="button" onClick={() => go('/contact')} className="hover:underline">
                        Support
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {route === '/about' && (
            <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">About Pre-JAMB Academy CBT</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#374151]">
                  Pre-JAMB Academy CBT is an institutional computer-based testing application designed to help UTME candidates practise under authentic JAMB examination conditions.
                </p>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <h3 className="text-sm font-bold text-[#111827]">Authentic CBT Format</h3>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Practise with four subjects (Use of English plus three electives), a colour-coded question palette, question marking, and an on-screen calculator.
                    </p>
                  </div>
                  <div className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <h3 className="text-sm font-bold text-[#111827]">Fair Grading &amp; Clear Sources</h3>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Answers remain locked on the server until submission. Every question clearly states whether it is a Practice Question or a Verified Past Question.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {route === '/how-it-works' && (
            <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">How It Works</h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Follow these four steps to prepare for your UTME examination.
                </p>
                <div className="mt-5 divide-y divide-[#E5E7EB] rounded-md border border-[#E5E7EB]">
                  {[
                    ['1. Create Your Account', 'Register with your name, email, target year, and intended course to receive your candidate registration number.'],
                    ['2. Select Your Four Subjects', 'Use of English is included automatically. Pick three other subjects or choose a course combination.'],
                    ['3. Take Your Practice Test', 'Answer questions, switch between subjects, mark difficult questions for later review, and watch your countdown timer.'],
                    ['4. Check Your Results', 'Submit to see your total score out of 400, your subject-by-subject scores, and answer explanations.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="p-4 sm:p-5">
                      <h3 className="text-sm font-bold text-[#111827]">{title}</h3>
                      <p className="mt-1 text-sm text-[#4B5563]">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/subjects' && (
            <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0B5E2E]">
                      Available JAMB Subjects ({overview?.subjects.length ?? 25})
                    </h2>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Use of English is compulsory. Choose three other subjects based on your course.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['All', 'Compulsory', 'Science', 'Commercial', 'Arts'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSubjectCategory(cat)}
                        className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          subjectCategory === cat
                            ? 'border-[#0B5E2E] bg-[#0B5E2E] text-white'
                            : 'border-[#CBD5E1] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {overviewLoading && (!overview || overview.subjects.length === 0) ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-6 text-center text-sm text-[#4B5563]">
                    Loading subjects...
                  </div>
                ) : overviewError && (!overview || overview.subjects.length === 0) ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-6 text-center">
                    <p className="text-sm text-[#374151]">Unable to load subjects right now.</p>
                    <button
                      type="button"
                      onClick={() => loadOverview(2)}
                      className="mt-3 rounded-md bg-[#0B5E2E] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Try Again
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(overview?.subjects || [])
                      .filter((s) => subjectCategory === 'All' || s.category === subjectCategory)
                      .map((s) => (
                        <div key={s.id} className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                          <p className="font-mono text-xs font-semibold text-[#0B5E2E]">
                            {s.code} · {s.isCompulsory ? 'Compulsory' : s.category}
                          </p>
                          <h3 className="mt-1 text-base font-bold text-[#111827]">{s.name}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">{s.description}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-md border border-[#CBD5E1] bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-[#0B5E2E]">Common Course Combinations</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {(overview?.combinations || []).map((c) => (
                    <div key={c.id} className="rounded-md border border-[#E5E7EB] p-4">
                      <p className="text-xs font-semibold text-[#0B5E2E]">{c.faculty}</p>
                      <h3 className="mt-0.5 text-sm font-bold text-[#111827]">{c.name}</h3>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#374151]">
                        {c.subjectCodes.join(' · ')}
                      </p>
                      <p className="mt-1 text-xs text-[#4B5563]">{c.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/features' && (
            <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Portal Features</h2>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {CORE_FEATURES.map((feat) => (
                    <div key={feat.title} className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                      <h3 className="text-sm font-bold text-[#111827]">{feat.title}</h3>
                      <p className="mt-1 text-sm text-[#4B5563]">{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/faq' && (
            <section className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Frequently Asked Questions</h2>
                <div className="mt-5 divide-y divide-[#E5E7EB] rounded-md border border-[#E5E7EB]">
                  {FAQ_ITEMS.map((item, idx) => (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#4B5563] transition-transform ${
                            openFaq === idx ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openFaq === idx && (
                        <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3.5 text-sm leading-relaxed text-[#374151]">
                          {item.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/contact' && (
            <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div className="grid grid-cols-1 gap-6 rounded-md border border-[#CBD5E1] bg-white p-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Contact Support</h2>
                  <p className="mt-2 text-sm text-[#4B5563]">
                    Send us a message if you need help with your account, subject setup, or mock examination schedule.
                  </p>
                  <div className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-4 text-sm text-[#374151]">
                    <p>
                      <span className="font-semibold text-[#111827]">Email:</span>{' '}
                      {overview?.settings.supportEmail || 'support@acadetjamb.com'}
                    </p>
                    <p>
                      <span className="font-semibold text-[#111827]">Phone:</span>{' '}
                      {overview?.settings.supportPhone || '+234 800 222 3380'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleContactSubmit} className="space-y-4 lg:col-span-7">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Full Name</label>
                      <input
                        required
                        value={contactForm.fullName}
                        onChange={(e) => setContactForm((f) => ({ ...f, fullName: e.target.value }))}
                        className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Email Address</label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                        className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Subject</label>
                    <input
                      required
                      value={contactForm.subject}
                      onChange={(e) => setContactForm((f) => ({ ...f, subject: e.target.value }))}
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Message</label>
                    <textarea
                      required
                      rows={4}
                      value={contactForm.message}
                      onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                      className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  {contactStatus && (
                    <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                      {contactStatus}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-md bg-[#0B5E2E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#084722]"
                  >
                    Send Message
                  </button>
                </form>
              </div>
            </section>
          )}

          {route === '/login' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <div className="mb-5 grid grid-cols-2 gap-1 rounded-md border border-[#CBD5E1] bg-[#F2F4F7] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('student');
                      setAuthError(null);
                    }}
                    className={`min-h-[38px] rounded-sm text-xs font-bold ${
                      loginMode === 'student' ? 'bg-[#0B5E2E] text-white' : 'text-[#4B5563]'
                    }`}
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('admin');
                      setAuthError(null);
                    }}
                    className={`min-h-[38px] rounded-sm text-xs font-bold ${
                      loginMode === 'admin' ? 'bg-[#0B5E2E] text-white' : 'text-[#4B5563]'
                    }`}
                  >
                    Administrator
                  </button>
                </div>

                <h2 className="font-display text-xl font-bold text-[#111827]">
                  {loginMode === 'admin' ? 'Administrator Login' : 'Candidate Login'}
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  {loginMode === 'admin'
                    ? 'Log in to manage questions, subjects, and student records.'
                    : 'Log in with your email, username, or registration number.'}
                </p>

                <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">
                      {loginMode === 'admin' ? 'Email or Username' : 'Email, Username, or Registration No.'}
                    </label>
                    <input
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={loginMode === 'admin' ? 'Enter admin email or username' : 'Enter email or registration number'}
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="min-h-[44px] w-full rounded-md bg-[#0B5E2E] py-2.5 text-sm font-bold text-white hover:bg-[#084722] disabled:opacity-60"
                  >
                    {authLoading ? 'Logging in...' : 'Login'}
                  </button>
                </form>

                {loginMode === 'student' && (
                  <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-4 text-xs">
                    <button type="button" onClick={() => go('/forgot-password')} className="font-semibold text-[#0B5E2E] hover:underline">
                      Forgot password?
                    </button>
                    <button type="button" onClick={() => go('/register')} className="font-semibold text-[#111827] hover:underline">
                      Create Account
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {route === '/register' && (
            <section className="mx-auto max-w-2xl px-4 py-6">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Create Candidate Account</h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Complete your registration details below to open your Pre-JAMB Academy CBT portal.
                </p>

                <form onSubmit={handleRegisterSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Full Name</label>
                    <input
                      required
                      value={regForm.fullName}
                      onChange={(e) => setRegForm((f) => ({ ...f, fullName: e.target.value }))}
                      placeholder="Enter your full name"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Email Address</label>
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm((f) => ({ ...f, email: e.target.value }))}
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Username</label>
                    <input
                      required
                      value={regForm.username}
                      onChange={(e) => setRegForm((f) => ({ ...f, username: e.target.value }))}
                      placeholder="Choose a username"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Phone Number</label>
                    <input
                      required
                      value={regForm.phoneNumber}
                      onChange={(e) => setRegForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                      placeholder="08012345678"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">JAMB Examination Year</label>
                    <select
                      value={regForm.jambYear}
                      onChange={(e) => setRegForm((f) => ({ ...f, jambYear: e.target.value }))}
                      className="h-11 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    >
                      <option value="2026">2026 UTME</option>
                      <option value="2027">2027 UTME</option>
                      <option value="2028">2028 UTME</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Intended Course</label>
                    <input
                      required
                      value={regForm.intendedCourse}
                      onChange={(e) => setRegForm((f) => ({ ...f, intendedCourse: e.target.value }))}
                      placeholder="e.g. Medicine & Surgery"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Preferred Institution</label>
                    <input
                      required
                      value={regForm.preferredInstitution}
                      onChange={(e) => setRegForm((f) => ({ ...f, preferredInstitution: e.target.value }))}
                      placeholder="e.g. University of Ibadan"
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Password (minimum 8 characters)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={regForm.password}
                      onChange={(e) => setRegForm((f) => ({ ...f, password: e.target.value }))}
                      className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <div className="sm:col-span-2 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                      {authError}
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="min-h-[44px] w-full rounded-md bg-[#0B5E2E] py-2.5 text-sm font-bold text-white hover:bg-[#084722] disabled:opacity-60"
                    >
                      {authLoading ? 'Creating Account...' : 'Create Account'}
                    </button>
                  </div>
                </form>

                <p className="mt-5 border-t border-[#E5E7EB] pt-4 text-center text-xs text-[#4B5563]">
                  Already have an account?{' '}
                  <button type="button" onClick={() => go('/login')} className="font-bold text-[#0B5E2E] hover:underline">
                    Login here
                  </button>
                </p>
              </div>
            </section>
          )}

          {route === '/forgot-password' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Reset Password</h2>
                <p className="mt-1 text-sm text-[#4B5563]">Enter your email address to receive a password reset link.</p>
                <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm focus:border-[#0B5E2E] focus:outline-none"
                  />
                  {authSuccess && <p className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-800">{authSuccess}</p>}
                  {authError && <p className="rounded-md bg-rose-50 p-3 text-xs text-rose-800">{authError}</p>}
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="min-h-[44px] w-full rounded-md bg-[#0B5E2E] py-2.5 text-sm font-bold text-white hover:bg-[#084722]"
                  >
                    Send Reset Link
                  </button>
                </form>
                <button type="button" onClick={() => go('/login')} className="mt-4 text-xs font-bold text-[#0B5E2E] hover:underline">
                  Back to Login
                </button>
              </div>
            </section>
          )}

          {route === '/reset-password' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#0B5E2E]">Choose a New Password</h2>
                <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
                  <input
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Reset code"
                    className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="New password (minimum 8 characters)"
                    className="h-11 w-full rounded-md border border-[#CBD5E1] px-3 text-sm"
                  />
                  {authSuccess && <p className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-800">{authSuccess}</p>}
                  {authError && <p className="rounded-md bg-rose-50 p-3 text-xs text-rose-800">{authError}</p>}
                  <button type="submit" className="min-h-[44px] w-full rounded-md bg-[#0B5E2E] py-2.5 text-sm font-bold text-white hover:bg-[#084722]">
                    Save New Password
                  </button>
                </form>
              </div>
            </section>
          )}

          {route === '/verify-email' && (
            <section className="mx-auto max-w-md px-4 py-10 text-center">
              <div className="rounded-md border border-[#CBD5E1] bg-white p-6">
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#0B5E2E]" />
                <h2 className="mt-3 font-display text-xl font-bold text-[#0B5E2E]">Email Verification</h2>
                <p className="mt-2 text-sm text-[#4B5563]">{verifyStatus || 'Checking verification link...'}</p>
                <button
                  type="button"
                  onClick={() => go('/login')}
                  className="mt-5 min-h-[44px] rounded-md bg-[#0B5E2E] px-5 py-2 text-sm font-bold text-white hover:bg-[#084722]"
                >
                  Continue to Login
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Mobile Fixed CBT Application Bottom Tab Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-[#CBD5E1] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(15,23,42,0.05)] lg:hidden"
      >
        <button
          type="button"
          onClick={() => go('/')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/' ? 'border-[#0B5E2E] bg-[#F0FDF4]/60 text-[#0B5E2E]' : 'border-transparent text-[#4B5563]'
          }`}
        >
          <Home className="h-5 w-5 shrink-0" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => go('/subjects')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/subjects' ? 'border-[#0B5E2E] bg-[#F0FDF4]/60 text-[#0B5E2E]' : 'border-transparent text-[#4B5563]'
          }`}
        >
          <BookOpen className="h-5 w-5 shrink-0" />
          <span>Subjects</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSampleCbt(true)}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 border-transparent px-1 text-xs leading-none font-bold text-[#0B5E2E]"
        >
          <Play className="h-5 w-5 shrink-0" />
          <span>Try CBT</span>
        </button>

        <button
          type="button"
          onClick={() => go('/login')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/login' ? 'border-[#0B5E2E] bg-[#F0FDF4]/60 text-[#0B5E2E]' : 'border-transparent text-[#4B5563]'
          }`}
        >
          <LogIn className="h-5 w-5 shrink-0" />
          <span>Login</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMoreOpen((prev) => !prev)}
          aria-expanded={mobileMoreOpen}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            isMoreActive ? 'border-[#0B5E2E] bg-[#F0FDF4]/60 text-[#0B5E2E]' : 'border-transparent text-[#4B5563]'
          }`}
        >
          <LayoutGrid className="h-5 w-5 shrink-0" />
          <span>More</span>
        </button>
      </nav>

      {/* Privacy / Terms Policy Modal */}
      {policyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setPolicyModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-md border border-[#CBD5E1] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h2 className="font-display text-base font-bold text-[#0B5E2E]">
                {policyModal === 'privacy' ? 'Candidate Privacy Notice' : 'Examination Portal Terms of Use'}
              </h2>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Close policy window"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#4B5563] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#374151]">
              {policyModal === 'privacy' ? (
                <>
                  <p>
                    Pre-JAMB Academy CBT stores your registration profile, chosen UTME subjects, examination responses, and performance analytics solely to deliver realistic CBT practice and track your academic progress.
                  </p>
                  <p>
                    Candidate passwords are encrypted, and examination answers are graded securely on the server without sharing personal details with third parties.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Candidate accounts are intended for individual UTME practice and scheduled mock examinations. Automated scraping, answer tampering, or multi-account abuse is prohibited.
                  </p>
                  <p>
                    Timed UTME mock examinations enforce the active examination clock and automatically submit recorded responses when time expires.
                  </p>
                </>
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="min-h-[40px] rounded-md bg-[#0B5E2E] px-4 text-xs font-bold text-white hover:bg-[#084722]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
