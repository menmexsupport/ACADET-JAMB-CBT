import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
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
import BrandEmblem from '../../components/common/BrandEmblem.tsx';
import HeroTabletVisual from '../../components/common/HeroTabletVisual.tsx';
import PWAInstallButton from '../../components/common/PWAInstallButton.tsx';
import SampleCbtPreview, { SampleSubject } from '../../components/exam/SampleCbtPreview.tsx';
import { apiFetch, setSessionToken } from '../../lib/api.ts';
import { AuthUser, FounderProfile, PlatformSettings, SubjectCombinationItem, SubjectItem } from '../../types/index.ts';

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
  founders?: FounderProfile[];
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
  '/about': 'About ACADET PRE JAMB CBT',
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

  const topNavItems: Array<{ label: string; path: PublicRoute }> = [
    { label: 'Home', path: '/' },
    { label: 'Subjects', path: '/subjects' },
    { label: 'Features', path: '/features' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'FAQs', path: '/faq' },
    { label: 'Support', path: '/contact' },
  ];

  const isMoreActive =
    mobileMoreOpen ||
    ['/register', '/how-it-works', '/features', '/faq', '/about', '/contact', '/forgot-password'].includes(route);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F3F6F4] text-[#0F172A]">
      {/* Deep Institutional Green Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#073B1C] bg-[#0B5E2E] text-white shadow-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <div className="flex min-w-0 items-center gap-3">
            {route !== '/' ? (
              <button
                type="button"
                onClick={() => go('/')}
                aria-label="Back to Home"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go('/')}
                className="flex shrink-0 items-center gap-2.5 text-left"
              >
                <BrandEmblem sizeClass="h-10 w-10" />
              </button>
            )}
            <button
              type="button"
              onClick={() => go('/')}
              className="min-w-0 text-left"
            >
              <span className="block truncate font-display text-[17px] font-bold tracking-tight text-white sm:text-[18px]">
                ACADET PRE JAMB CBT
              </span>
              <span className="hidden text-xs italic text-emerald-200 sm:block">
                ...Learn, Practice, Excel
              </span>
            </button>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
            {topNavItems.map((item) => {
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`whitespace-nowrap shrink-0 text-sm transition-colors ${
                    active
                      ? 'font-bold text-white underline decoration-[#6EE7B7] decoration-2 underline-offset-4'
                      : 'font-medium text-emerald-100 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="header-green" />
            <button
              type="button"
              onClick={() => go('/login')}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 text-xs sm:text-[13px] font-semibold text-white whitespace-nowrap transition-colors hover:bg-white/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={() => go('/register')}
              className="hidden h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 text-xs sm:text-[13px] font-bold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-[#166534] sm:inline-flex"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Account</span>
            </button>
          </div>
        </div>
      </header>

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
            className="w-full rounded-t-2xl border-t border-[#CBD5E1] bg-white pb-[env(safe-area-inset-bottom)] shadow-lg"
          >
            <div className="p-3.5 pb-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C5E5D1] bg-[#ECFDF5] p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandEmblem sizeClass="h-9 w-9" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-bold text-[#0B5E2E]">
                      ACADET PRE JAMB CBT
                    </p>
                    <p className="text-xs text-[#475569]">UTME Practice &amp; Mock System</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C5E5D1] bg-white text-[#334155] hover:bg-emerald-50"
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
                      className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] transition-colors ${
                        active
                          ? 'border-[#15803D] bg-[#ECFDF5] font-bold text-[#15803D]'
                          : 'border-[#E2E8F0] bg-white font-semibold text-[#1E293B] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-[#15803D] text-white'
                            : 'border border-[#C5E5D1] bg-[#ECFDF5] text-[#15803D]'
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

      {/* Main Content Shell */}
      <main className="flex-1 pb-20 lg:pb-8">
        {route === '/' && (
          <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
            {/* Soft Mint-Green Welcome Hero Card */}
            <section className="overflow-hidden rounded-xl border border-[#C5E5D1] bg-gradient-to-r from-[#EAF7EF] via-[#F3FBF6] to-[#E2F4E9] px-5 py-5 shadow-xs sm:px-7 sm:py-6">
              <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <BrandEmblem sizeClass="h-11 w-11" />
                    <h1 className="font-display text-[24px] leading-snug font-bold tracking-tight text-[#0F172A] sm:text-[28px]">
                      Welcome to ACADET PRE JAMB CBT
                    </h1>
                  </div>
                  <p className="mt-2 max-w-xl text-[15px] sm:text-base leading-relaxed text-[#334155]">
                    Prepare smart. Practice well. Score higher with realistic JAMB UTME 4-subject examinations, verified past questions, and instant /400 analytics.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowSampleCbt(true)}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#166534]"
                    >
                      <Play className="h-4 w-4" />
                      <span>Launch Sample CBT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('/register')}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#0B5E2E]/25 bg-white px-4 text-sm font-bold text-[#0B5E2E] shadow-2xs transition-colors hover:bg-[#ECFDF5]"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Create Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('/login')}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
                    >
                      <LogIn className="h-4 w-4 text-[#15803D]" />
                      <span>Candidate Login</span>
                    </button>
                  </div>
                </div>

                <div className="hidden md:block">
                  <HeroTabletVisual />
                </div>
              </div>
            </section>

            {/* 4-Column Signature Quick Action Cards */}
            <section aria-label="Portal highlights" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => setShowSampleCbt(true)}
                className="group flex flex-col items-center justify-between rounded-xl bg-[#15803D] p-5 text-center text-white shadow-xs transition-colors hover:bg-[#166534]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
                  <Monitor className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="mt-3.5">
                  <h2 className="font-display text-base font-bold text-white">Start Sample CBT</h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-emerald-100">Try the live 4-subject UTME interface</p>
                </div>
                <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#15803D] transition-transform group-hover:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('/subjects')}
                className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                  <BookOpen className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="mt-3.5">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">UTME Subjects</h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#475569]">
                    Explore {overview?.stats.subjectsCount ?? 25} JAMB subjects &amp; combos
                  </p>
                </div>
                <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('/register')}
                className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                  <UserPlus className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="mt-3.5">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">Create Account</h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#475569]">Get your candidate registration code</p>
                </div>
                <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('/login')}
                className="group flex flex-col items-center justify-between rounded-xl border border-[#DCE5DF] bg-white p-5 text-center shadow-xs transition-colors hover:border-[#15803D]/50 hover:bg-[#F3FBF6]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                  <LogIn className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="mt-3.5">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">Candidate Login</h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#475569]">Access mocks, results &amp; study notes</p>
                </div>
                <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5E2E] text-white transition-transform group-hover:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </button>
            </section>

            {/* Interactive 4-Subject CBT Simulator Setup */}
            <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B5E2E] px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <Monitor className="h-4.5 w-4.5 shrink-0 text-emerald-200" strokeWidth={1.9} />
                  <div>
                    <h2 className="font-display text-[15px] sm:text-base font-bold">
                      Quick CBT Exam Configuration
                    </h2>
                    <p className="text-xs text-emerald-200">
                      Use of English is compulsory. Pick a course preset or three electives.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSampleCbt(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#15803D] px-4 text-xs sm:text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#166534]"
                >
                  <Monitor className="h-4 w-4" />
                  <span>Open Exam Hall ({resolvedSampleSubjects.length}/4)</span>
                </button>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {resolvedSampleSubjects.map((sub, idx) => (
                    <div
                      key={sub.code}
                      className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#C5E5D1] bg-[#ECFDF5] px-3.5 py-2"
                    >
                      <span className="truncate text-[13px] sm:text-sm font-semibold text-[#0F172A]">{sub.name}</span>
                      <span className="ml-2 shrink-0 rounded border border-[#C5E5D1] bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-[#0B5E2E]">
                        {idx === 0 ? 'COMP' : sub.code}
                      </span>
                    </div>
                  ))}
                </div>

                {(overview?.combinations || []).length > 0 && (
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-[#334155]">Course Presets:</p>
                    <div className="flex flex-wrap gap-2">
                      {overview!.combinations.slice(0, 6).map((combo) => (
                        <button
                          key={combo.id}
                          type="button"
                          onClick={() => applyCombination(combo.subjectCodes)}
                          className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs sm:text-[13px] font-semibold text-[#0F172A] transition-colors hover:border-[#15803D] hover:bg-[#ECFDF5] hover:text-[#0B5E2E]"
                        >
                          {combo.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-[#334155]">
                      Available UTME Subjects ({overview?.subjects.length ?? 25}):
                    </p>
                    <button
                      type="button"
                      onClick={() => go('/subjects')}
                      className="text-xs sm:text-[13px] font-bold text-[#15803D] hover:underline"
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
                                ? 'border-[#15803D] bg-[#15803D] font-bold text-white'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] font-medium text-[#0F172A] hover:border-[#15803D]'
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

            {/* 2-Column Deep Institutional Green Header Cards: Modules & Candidate Guide */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-7">
                <div className="flex items-center justify-between bg-[#0B5E2E] px-5 py-3 text-white">
                  <div className="flex items-center gap-2.5">
                    <Sliders className="h-4 w-4 text-emerald-200" strokeWidth={1.9} />
                    <h2 className="font-display text-[15px] font-bold">CBT Application Modules</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => go('/features')}
                    className="text-xs font-semibold text-emerald-200 hover:text-white hover:underline"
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
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D]">
                            <Icon className="h-4 w-4" strokeWidth={1.9} />
                          </span>
                          <h3 className="text-[15px] font-bold text-[#0F172A]">{feat.title}</h3>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#475569]">{feat.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between bg-[#0B5E2E] px-5 py-3 text-white">
                    <div className="flex items-center gap-2.5">
                      <HelpCircle className="h-4 w-4 text-emerald-200" strokeWidth={1.9} />
                      <h2 className="font-display text-[15px] font-bold">Candidate Guide &amp; Support</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('/faq')}
                      className="text-xs font-semibold text-emerald-200 hover:text-white hover:underline"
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
                          className="flex min-h-[46px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] sm:text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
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

            {(overview?.founders || []).length > 0 && (
              <section className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="flex items-center justify-between bg-[#0B5E2E] px-5 py-3 text-white">
                  <h2 className="font-display text-base font-bold">Founder &amp; Academic Leadership</h2>
                  <button
                    type="button"
                    onClick={() => go('/about')}
                    className="text-xs font-semibold text-emerald-200 hover:text-white hover:underline"
                  >
                    About Portal
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
                  {overview!.founders!.map((founder) => (
                    <div
                      key={founder.id}
                      className="flex flex-col items-start gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row"
                    >
                      {founder.photoUrl ? (
                        <img
                          src={founder.photoUrl}
                          alt={founder.fullName}
                          className="h-20 w-20 shrink-0 rounded-full border-2 border-[#0B5E2E] object-cover shadow-2xs"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#0B5E2E] font-display text-2xl font-bold text-white">
                          {founder.fullName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base font-bold text-[#0F172A]">{founder.fullName}</h3>
                        <p className="text-sm font-semibold text-[#15803D]">{founder.roleTitle}</p>
                        {founder.qualifications && (
                          <p className="mt-0.5 text-xs font-medium text-[#475569]">{founder.qualifications}</p>
                        )}
                        {founder.bio && (
                          <p className="mt-2 text-sm leading-relaxed text-[#334155]">{founder.bio}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

          {route === '/about' && (
            <section className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">About ACADET PRE JAMB CBT</h2>
                </div>
                <div className="p-6">
                  <p className="text-[15px] leading-relaxed text-[#334155]">
                    ACADET PRE JAMB CBT is a computer-based testing application designed to help UTME candidates prepare smart, practise well, and score higher under authentic JAMB examination conditions.
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#DCE5DF] bg-[#F8FAFC] p-4">
                      <h3 className="text-[15px] font-bold text-[#0F172A]">Authentic CBT Format</h3>
                      <p className="mt-1 text-sm text-[#475569]">
                        Practise with four subjects (Use of English plus three electives), a colour-coded question palette, question marking, and an on-screen calculator.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#DCE5DF] bg-[#F8FAFC] p-4">
                      <h3 className="text-[15px] font-bold text-[#0F172A]">Fair Grading &amp; Clear Sources</h3>
                      <p className="mt-1 text-sm text-[#475569]">
                        Answers remain locked on the server until submission. Every question clearly states whether it is a Practice Question or a Verified Past Question.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {(overview?.founders || []).length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                  <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                    <h2 className="font-display text-lg font-bold">Founder &amp; Academic Leadership</h2>
                  </div>
                  <div className="divide-y divide-[#E2E8F0]">
                    {overview!.founders!.map((founder) => (
                      <div key={founder.id} className="flex flex-col items-start gap-5 p-6 sm:flex-row">
                        {founder.photoUrl ? (
                          <img
                            src={founder.photoUrl}
                            alt={founder.fullName}
                            className="h-24 w-24 shrink-0 rounded-full border-2 border-[#0B5E2E] object-cover shadow-xs"
                          />
                        ) : (
                          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[#0B5E2E] font-display text-2xl font-bold text-white">
                            {founder.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-lg font-bold text-[#0F172A]">{founder.fullName}</h3>
                          <p className="text-sm font-semibold text-[#15803D]">{founder.roleTitle}</p>
                          {founder.qualifications && (
                            <p className="mt-1 text-xs font-medium text-[#475569]">{founder.qualifications}</p>
                          )}
                          {founder.bio && (
                            <p className="mt-2.5 text-[15px] leading-relaxed text-[#334155]">{founder.bio}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {route === '/how-it-works' && (
            <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">How It Works</h2>
                </div>
                <div className="p-6">
                  <p className="text-sm text-[#475569]">
                    Follow these four steps to prepare for your UTME examination.
                  </p>
                  <div className="mt-5 divide-y divide-[#E2E8F0] rounded-xl border border-[#DCE5DF]">
                    {[
                      ['1. Create Your Account', 'Register with your name, email, target year, and intended course to receive your candidate registration code.'],
                      ['2. Select Your Four Subjects', 'Use of English is included automatically. Pick three other subjects or choose a course combination.'],
                      ['3. Take Your Practice Test', 'Answer questions, switch between subjects, mark difficult questions for later review, and watch your countdown timer.'],
                      ['4. Check Your Results', 'Submit to see your total score out of 400, your subject-by-subject scores, and answer explanations.'],
                    ].map(([title, desc]) => (
                      <div key={title} className="p-4 sm:p-5">
                        <h3 className="text-sm font-bold text-[#0B5E2E]">{title}</h3>
                        <p className="mt-1 text-sm text-[#475569]">{desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {route === '/subjects' && (
            <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
              <div className="rounded-xl border border-[#DCE5DF] bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0B5E2E]">
                      Available JAMB Subjects ({overview?.subjects.length ?? 25})
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">
                      Use of English is compulsory. Choose three other subjects based on your course.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['All', 'Compulsory', 'Science', 'Commercial', 'Arts'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSubjectCategory(cat)}
                        className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          subjectCategory === cat
                            ? 'border-[#15803D] bg-[#15803D] text-white'
                            : 'border-[#DCE5DF] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {overviewLoading && (!overview || overview.subjects.length === 0) ? (
                  <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-[#475569]">
                    Loading subjects...
                  </div>
                ) : overviewError && (!overview || overview.subjects.length === 0) ? (
                  <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
                    <p className="text-sm text-[#334155]">Unable to load subjects right now.</p>
                    <button
                      type="button"
                      onClick={() => loadOverview(2)}
                      className="mt-3 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                    >
                      Try Again
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(overview?.subjects || [])
                      .filter((s) => subjectCategory === 'All' || s.category === subjectCategory)
                      .map((s) => (
                        <div key={s.id} className="rounded-xl border border-[#DCE5DF] bg-[#F8FAFC] p-4">
                          <p className="font-mono text-xs font-semibold text-[#15803D]">
                            {s.code} · {s.isCompulsory ? 'Compulsory' : s.category}
                          </p>
                          <h3 className="mt-1 text-base font-bold text-[#0F172A]">{s.name}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#475569]">{s.description}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-5 py-3 text-white sm:px-6">
                  <h2 className="font-display text-base font-bold">Common Course Combinations</h2>
                </div>
                <div className="grid grid-cols-1 gap-3 p-5 sm:p-6 md:grid-cols-2">
                  {(overview?.combinations || []).map((c) => (
                    <div key={c.id} className="rounded-xl border border-[#DCE5DF] bg-[#F8FAFC] p-4">
                      <p className="text-xs font-semibold text-[#15803D]">{c.faculty}</p>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0F172A]">{c.name}</h3>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#334155]">
                        {c.subjectCodes.join(' · ')}
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">{c.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/features' && (
            <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Portal Features</h2>
                </div>
                <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                  {CORE_FEATURES.map((feat) => (
                    <div key={feat.title} className="rounded-xl border border-[#DCE5DF] bg-[#F8FAFC] p-4">
                      <h3 className="text-sm font-bold text-[#0F172A]">{feat.title}</h3>
                      <p className="mt-1 text-sm text-[#475569]">{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {route === '/faq' && (
            <section className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Frequently Asked Questions</h2>
                </div>
                <div className="p-6">
                  <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#DCE5DF]">
                    {FAQ_ITEMS.map((item, idx) => (
                      <div key={item.q}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                          className="flex min-h-[48px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#475569] transition-transform ${
                              openFaq === idx ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {openFaq === idx && (
                          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 text-sm leading-relaxed text-[#334155]">
                            {item.a}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {route === '/contact' && (
            <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Contact Support</h2>
                </div>
                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h3 className="font-display text-base font-bold text-[#0F172A]">Need Assistance?</h3>
                    <p className="mt-2 text-sm text-[#475569]">
                      Send us a message if you need help with your account, subject setup, or mock examination schedule.
                    </p>
                    <div className="mt-5 space-y-2.5 border-t border-[#E2E8F0] pt-4 text-sm text-[#334155]">
                      <p>
                        <span className="font-semibold text-[#0F172A]">Email:</span>{' '}
                        {overview?.settings.supportEmail || 'support@acadetjamb.com'}
                      </p>
                      <p>
                        <span className="font-semibold text-[#0F172A]">Phone:</span>{' '}
                        {overview?.settings.supportPhone || '+234 800 222 3380'}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleContactSubmit} className="space-y-4 lg:col-span-7">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#334155]">Full Name</label>
                        <input
                          required
                          value={contactForm.fullName}
                          onChange={(e) => setContactForm((f) => ({ ...f, fullName: e.target.value }))}
                          className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#334155]">Email Address</label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                          className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Subject</label>
                      <input
                        required
                        value={contactForm.subject}
                        onChange={(e) => setContactForm((f) => ({ ...f, subject: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Message</label>
                      <textarea
                        required
                        rows={4}
                        value={contactForm.message}
                        onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                        className="w-full rounded-lg border border-[#CBD5E1] p-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    {contactStatus && (
                      <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                        {contactStatus}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#166534]"
                    >
                      Send Message
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          {route === '/login' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">
                    {loginMode === 'admin' ? 'Administrator Login' : 'Candidate Login'}
                  </h2>
                  <p className="mt-0.5 text-xs text-emerald-100">
                    {loginMode === 'admin'
                      ? 'Log in to manage questions, subjects, and student records.'
                      : 'Log in with your email, username, or registration code.'}
                  </p>
                </div>

                <div className="p-6">
                  <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-[#DCE5DF] bg-[#F3F6F4] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode('student');
                        setAuthError(null);
                      }}
                      className={`min-h-[38px] rounded-md text-xs font-bold transition-colors ${
                        loginMode === 'student' ? 'bg-[#15803D] text-white shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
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
                      className={`min-h-[38px] rounded-md text-xs font-bold transition-colors ${
                        loginMode === 'admin' ? 'bg-[#15803D] text-white shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      Administrator
                    </button>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">
                        {loginMode === 'admin' ? 'Email or Username' : 'Email, Username, or Registration Code'}
                      </label>
                      <input
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={loginMode === 'admin' ? 'Enter admin email or username' : 'Enter email or registration code'}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Password</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>

                    {authError && (
                      <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                        {authError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="min-h-[44px] w-full rounded-lg bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                    >
                      {authLoading ? 'Logging in...' : 'Login'}
                    </button>
                  </form>

                  {loginMode === 'student' && (
                    <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs">
                      <button type="button" onClick={() => go('/forgot-password')} className="font-semibold text-[#15803D] hover:underline">
                        Forgot password?
                      </button>
                      <button type="button" onClick={() => go('/register')} className="font-semibold text-[#0F172A] hover:underline">
                        Create Account
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {route === '/register' && (
            <section className="mx-auto max-w-2xl px-4 py-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Create Candidate Account</h2>
                  <p className="mt-0.5 text-xs text-emerald-100">
                    Complete your registration details below to open your ACADET PRE JAMB CBT student portal.
                  </p>
                </div>

                <div className="p-6">
                  <form onSubmit={handleRegisterSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Full Name</label>
                      <input
                        required
                        value={regForm.fullName}
                        onChange={(e) => setRegForm((f) => ({ ...f, fullName: e.target.value }))}
                        placeholder="Enter your full name"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Email Address</label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm((f) => ({ ...f, email: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Username</label>
                      <input
                        required
                        value={regForm.username}
                        onChange={(e) => setRegForm((f) => ({ ...f, username: e.target.value }))}
                        placeholder="Choose a username"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Phone Number</label>
                      <input
                        required
                        value={regForm.phoneNumber}
                        onChange={(e) => setRegForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                        placeholder="08012345678"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">JAMB Examination Year</label>
                      <select
                        value={regForm.jambYear}
                        onChange={(e) => setRegForm((f) => ({ ...f, jambYear: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      >
                        <option value="2026">2026 UTME</option>
                        <option value="2027">2027 UTME</option>
                        <option value="2028">2028 UTME</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Intended Course</label>
                      <input
                        required
                        value={regForm.intendedCourse}
                        onChange={(e) => setRegForm((f) => ({ ...f, intendedCourse: e.target.value }))}
                        placeholder="e.g. Medicine & Surgery"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Preferred Institution</label>
                      <input
                        required
                        value={regForm.preferredInstitution}
                        onChange={(e) => setRegForm((f) => ({ ...f, preferredInstitution: e.target.value }))}
                        placeholder="e.g. University of Ibadan"
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">Password (minimum 8 characters)</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={regForm.password}
                        onChange={(e) => setRegForm((f) => ({ ...f, password: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                      />
                    </div>

                    {authError && (
                      <div className="sm:col-span-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                        {authError}
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="min-h-[44px] w-full rounded-lg bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                      >
                        {authLoading ? 'Creating Account...' : 'Create Account'}
                      </button>
                    </div>
                  </form>

                  <p className="mt-5 border-t border-[#E2E8F0] pt-4 text-center text-xs text-[#475569]">
                    Already have an account?{' '}
                    <button type="button" onClick={() => go('/login')} className="font-bold text-[#15803D] hover:underline">
                      Login here
                    </button>
                  </p>
                </div>
              </div>
            </section>
          )}

          {route === '/forgot-password' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Reset Password</h2>
                </div>
                <div className="p-6">
                  <p className="text-sm text-[#475569]">Enter your email address to receive a password reset link.</p>
                  <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    {authSuccess && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{authSuccess}</p>}
                    {authError && <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{authError}</p>}
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="min-h-[44px] w-full rounded-lg bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#166534]"
                    >
                      Send Reset Link
                    </button>
                  </form>
                  <button type="button" onClick={() => go('/login')} className="mt-4 text-xs font-bold text-[#15803D] hover:underline">
                    Back to Login
                  </button>
                </div>
              </div>
            </section>
          )}

          {route === '/reset-password' && (
            <section className="mx-auto max-w-md px-4 py-8">
              <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-xs">
                <div className="bg-[#0B5E2E] px-6 py-4 text-white">
                  <h2 className="font-display text-lg font-bold">Choose a New Password</h2>
                </div>
                <div className="p-6">
                  <form onSubmit={handleResetSubmit} className="space-y-4">
                    <input
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Reset code"
                      className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="New password (minimum 8 characters)"
                      className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    {authSuccess && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{authSuccess}</p>}
                    {authError && <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{authError}</p>}
                    <button type="submit" className="min-h-[44px] w-full rounded-lg bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#166534]">
                      Save New Password
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          {route === '/verify-email' && (
            <section className="mx-auto max-w-md px-4 py-10 text-center">
              <div className="rounded-xl border border-[#DCE5DF] bg-white p-6 shadow-xs">
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#15803D]" />
                <h2 className="mt-3 font-display text-xl font-bold text-[#0B5E2E]">Email Verification</h2>
                <p className="mt-2 text-sm text-[#475569]">{verifyStatus || 'Checking verification link...'}</p>
                <button
                  type="button"
                  onClick={() => go('/login')}
                  className="mt-5 min-h-[44px] rounded-lg bg-[#15803D] px-5 py-2 text-sm font-bold text-white hover:bg-[#166534]"
                >
                  Continue to Login
                </button>
              </div>
            </section>
          )}
      </main>

      {/* Deep Institutional Green Footer Bar (Desktop) */}
      <footer className="hidden border-t border-[#073B1C] bg-[#0B5E2E] text-white lg:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs">
          <div className="flex items-center gap-2.5">
            <BrandEmblem sizeClass="h-7 w-7" />
            <span className="text-emerald-100">
              &copy; {new Date().getFullYear()} ACADET PRE JAMB CBT. All rights reserved.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-emerald-100">
            <button type="button" onClick={() => go('/about')} className="hover:text-white hover:underline">
              About
            </button>
            <button type="button" onClick={() => go('/subjects')} className="hover:text-white hover:underline">
              Subjects
            </button>
            <button type="button" onClick={() => go('/faq')} className="hover:text-white hover:underline">
              FAQs
            </button>
            <button type="button" onClick={() => go('/contact')} className="hover:text-white hover:underline">
              Contact
            </button>
            <span className="text-white/30" aria-hidden="true">|</span>
            <span className="font-medium text-emerald-200">Powered by Acadet Learning Hub</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed CBT Application Bottom Tab Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-[#DCE5DF] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(15,23,42,0.05)] lg:hidden"
      >
        <button
          type="button"
          onClick={() => go('/')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/' ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D]' : 'border-transparent text-[#475569]'
          }`}
        >
          <Home className="h-5 w-5 shrink-0" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => go('/subjects')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/subjects' ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D]' : 'border-transparent text-[#475569]'
          }`}
        >
          <BookOpen className="h-5 w-5 shrink-0" />
          <span>Subjects</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSampleCbt(true)}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 border-transparent px-1 text-xs leading-none font-bold text-[#15803D]"
        >
          <Play className="h-5 w-5 shrink-0" />
          <span>Try CBT</span>
        </button>

        <button
          type="button"
          onClick={() => go('/login')}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 text-xs leading-none font-semibold ${
            !mobileMoreOpen && route === '/login' ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D]' : 'border-transparent text-[#475569]'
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
            isMoreActive ? 'border-[#15803D] bg-[#ECFDF5]/70 text-[#15803D]' : 'border-transparent text-[#475569]'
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
            className="w-full max-w-lg rounded-xl border border-[#DCE5DF] bg-white p-6 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="font-display text-base font-bold text-[#0B5E2E]">
                {policyModal === 'privacy' ? 'Candidate Privacy Notice' : 'Examination Portal Terms of Use'}
              </h2>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Close policy window"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#334155]">
              {policyModal === 'privacy' ? (
                <>
                  <p>
                    ACADET PRE JAMB CBT stores your registration profile, chosen UTME subjects, examination responses, and performance analytics solely to deliver realistic CBT practice and track your academic progress.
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
                className="min-h-[40px] rounded-lg bg-[#15803D] px-4 text-xs font-bold text-white hover:bg-[#166534]"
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
