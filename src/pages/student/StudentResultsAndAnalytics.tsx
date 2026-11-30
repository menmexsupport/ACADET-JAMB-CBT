import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { downloadResultPdf, formatDuration } from '../../lib/pdfReport.ts';
import { AuthUser, ExamResultItem } from '../../types/index.ts';

interface ReviewItem {
  questionOrder: number;
  questionId: string;
  subjectName: string;
  subjectCode: string;
  questionText: string;
  questionImageUrl: string | null;
  questionSource: string;
  examYear: number | null;
  selectedOption: string | null;
  correctOption: string | null;
  isCorrect: boolean | null;
  explanation: string;
  options: Array<{ label: string; text: string; isCorrect: boolean }>;
}

interface AnalyticsData {
  totalAttempts: number;
  subjectMastery: Array<{
    subjectCode: string;
    subjectName: string;
    attempts: number;
    totalQuestions: number;
    correctCount: number;
    accuracy: number;
  }>;
  trend: Array<{
    attemptNumber: number;
    examTitle: string;
    percentage: number;
    scoreOutOf400: number;
    date: string;
  }>;
}

export function ResultsView({
  student,
  initialSessionId,
  onClearInitialSession,
}: {
  student: AuthUser;
  initialSessionId?: string | null;
  onClearInitialSession?: () => void;
}) {
  const [results, setResults] = useState<ExamResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState<{
    session: { id: string; examTitle: string; allowReview: boolean; submittedAt: string };
    result: ExamResultItem;
    reviewItems: ReviewItem[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadResults = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch<{ results: ExamResultItem[] }>('/api/student/results');
      setResults(res.results);
    } finally {
      setLoading(false);
    }
  }, []);

  const openDetail = useCallback(async (sessionId: string) => {
    try {
      setDetailLoading(true);
      const data = await apiFetch<{
        session: { id: string; examTitle: string; allowReview: boolean; submittedAt: string };
        result: ExamResultItem;
        reviewItems: ReviewItem[];
      }>(`/api/student/results/${sessionId}`);
      setSelectedDetail(data);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  useEffect(() => {
    if (initialSessionId) {
      void openDetail(initialSessionId);
      onClearInitialSession?.();
    }
  }, [initialSessionId, openDetail, onClearInitialSession]);

  if (selectedDetail) {
    const r = selectedDetail.result;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedDetail(null)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#1E293B] shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Results</span>
          </button>

          <button
            type="button"
            onClick={() => downloadResultPdf(r, student)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0B5E2E] px-4 text-sm font-bold text-white shadow-xs hover:bg-[#084722]"
          >
            <Download className="h-4 w-4" />
            <span>Download Result Slip (PDF)</span>
          </button>
        </div>

        {/* Examination Result Slip */}
        <section className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-[#D1FAE5] bg-[#F0FDF4] px-5 py-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <p className="text-xs sm:text-[13px] font-bold tracking-wide text-[#0B5E2E] uppercase dark:text-emerald-400">
              Pre-JAMB Academy CBT — Examination Result
            </p>
            <h1 className="mt-1 font-display text-[22px] sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-white">
              {r.examTitle}
            </h1>
            <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400">
              <span>
                <strong className="text-[#111827] dark:text-white">Candidate Name:</strong> {student.fullName}
              </span>
              {student.registrationNumber && (
                <span>
                  <strong className="text-[#111827] dark:text-white">Registration No:</strong>{' '}
                  <span className="font-mono font-semibold text-[#0B5E2E] dark:text-emerald-400">
                    {student.registrationNumber}
                  </span>
                </span>
              )}
              <span>
                <strong className="text-[#111827] dark:text-white">Date:</strong>{' '}
                {new Date(r.createdAt).toLocaleString()}
              </span>
              <span>
                <strong className="text-[#111827] dark:text-white">Time Spent:</strong>{' '}
                {formatDuration(r.timeSpentSeconds)}
              </span>
            </div>
          </div>

          {/* Score Summary Row */}
          <div className="grid grid-cols-2 divide-y divide-[#E2E8F0] border-b border-[#E2E8F0] sm:grid-cols-5 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
            <div className="bg-[#F0FDF4]/80 p-4 sm:p-5 dark:bg-emerald-950/30">
              <p className="text-xs sm:text-[13px] font-medium text-[#166534] dark:text-emerald-300">Total Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-300">
                {r.scoreOutOf400}/400
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs sm:text-[13px] font-medium text-[#475569] dark:text-slate-400">Percentage</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                {Number(r.percentage).toFixed(1)}%
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs sm:text-[13px] font-medium text-[#475569] dark:text-slate-400">Correct</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
                {r.correctCount}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs sm:text-[13px] font-medium text-[#475569] dark:text-slate-400">Wrong</p>
              <p className="mt-1 font-mono text-2xl font-bold text-rose-700 tabular-nums dark:text-rose-400">
                {r.wrongCount}
              </p>
            </div>
            <div className="col-span-2 p-4 sm:col-span-1 sm:p-5">
              <p className="text-xs sm:text-[13px] font-medium text-[#475569] dark:text-slate-400">Unanswered</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#334155] tabular-nums dark:text-slate-300">
                {r.unansweredCount}
              </p>
            </div>
          </div>

          {/* Subject-by-Subject Performance Table */}
          <div className="p-5">
            <h2 className="font-display text-base sm:text-[17px] font-bold text-[#111827] dark:text-white">
              Subject Performance Breakdown
            </h2>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-[13px] font-semibold text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3 text-right">Questions</th>
                    <th className="px-4 py-3 text-right">Correct</th>
                    <th className="px-4 py-3 text-right">Score (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {(r.subjectBreakdown || []).map((b) => (
                    <tr key={b.subjectId}>
                      <td className="px-4 py-3 font-medium text-[#111827] dark:text-white">
                        {b.subjectName} ({b.subjectCode})
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums">
                        {b.totalQuestions}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                        {b.correctCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-bold text-[#0B5E2E] tabular-nums dark:text-white">
                        {Number(b.percentage).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Question Review & Explanations */}
        {selectedDetail.session.allowReview ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
              Answer Review
            </h2>
            {selectedDetail.reviewItems.map((item) => (
              <div
                key={item.questionId}
                className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-950">
                  <span className="text-xs sm:text-[13px] font-semibold text-[#475569] dark:text-slate-400">
                    Question {item.questionOrder} · {item.subjectName} ·{' '}
                    {item.questionSource === 'verified_past_question'
                      ? `Past Question${item.examYear ? ` (${item.examYear})` : ''}`
                      : 'Practice Question'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold ${
                      item.isCorrect ? 'text-[#15803D] dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {item.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" /> {item.selectedOption ? 'Wrong' : 'Unanswered'}
                      </>
                    )}
                  </span>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-[#111827] dark:text-slate-100">
                    {item.questionText}
                  </p>

                  <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => {
                      const isRight = opt.isCorrect;
                      const isPicked = item.selectedOption === opt.label;
                      let cls =
                        'border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300';
                      if (isRight) {
                        cls =
                          'border-[#0B5E2E] bg-[#F0FDF4] font-semibold text-[#14532D] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200';
                      } else if (isPicked && !isRight) {
                        cls =
                          'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200';
                      }
                      return (
                        <div key={opt.label} className={`rounded-lg border px-3.5 py-2.5 text-[13px] ${cls}`}>
                          <span className="font-bold">{opt.label}.</span> {opt.text}
                          {isRight && <span className="ml-1.5 font-bold">(Correct Answer)</span>}
                          {isPicked && !isRight && <span className="ml-1.5 font-bold">(Your Answer)</span>}
                        </div>
                      );
                    })}
                  </div>

                  {item.explanation && (
                    <p className="mt-3.5 rounded-lg border border-[#D1FAE5] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#1E293B] dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-slate-300">
                      <span className="font-bold text-[#0B5E2E] dark:text-emerald-400">Explanation: </span>
                      {item.explanation}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-[#CBD5E1] bg-white p-5 text-sm text-[#475569] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Answer review is turned off for this examination.
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#0B5E2E] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
          <ClipboardCheck className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <div>
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#111827] dark:text-white">
            My Results
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#475569] dark:text-slate-400">
            View your completed examination scores, subject breakdowns, and explanations.
          </p>
        </div>
      </div>

      {loading || detailLoading ? (
        <div className="rounded-lg border border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#475569] dark:border-slate-800 dark:bg-slate-900">
          Loading results...
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-lg border border-[#CBD5E1] bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-base font-bold text-[#111827] dark:text-white">No Results Yet</p>
          <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
            Complete a practice test or mock examination to view your score here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D1FAE5] bg-[#F0FDF4] text-xs sm:text-[13px] font-bold text-[#0B5E2E] dark:border-slate-800 dark:bg-slate-950 dark:text-emerald-400">
                <tr>
                  <th className="px-4 py-3.5">Examination</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Correct</th>
                  <th className="px-4 py-3.5 text-right">Score (/400)</th>
                  <th className="px-4 py-3.5 text-right">%</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {results.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5 font-semibold text-[#111827] dark:text-white">{r.examTitle}</td>
                    <td className="px-4 py-3.5 text-[13px] text-[#475569] tabular-nums">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[13px] tabular-nums">
                      {r.correctCount}/{r.totalQuestions}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                      {r.scoreOutOf400}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
                      {Number(r.percentage).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(r.sessionId)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#1E293B] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadResultPdf(r, student)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0B5E2E] px-3 text-xs font-semibold text-white hover:bg-[#084722]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AnalyticsData>('/api/student/analytics')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-lg border border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#475569] dark:border-slate-800 dark:bg-slate-900">
        Loading performance summary...
      </div>
    );
  }

  const trend = data?.trend || [];
  const mastery = data?.subjectMastery || [];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#0B5E2E] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
          <BarChart3 className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <div>
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#111827] dark:text-white">
            Performance Summary
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#475569] dark:text-slate-400">
            Review your scores across each subject and recent examination attempts.
          </p>
        </div>
      </div>

      {trend.length === 0 ? (
        <div className="rounded-lg border border-[#CBD5E1] bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-base font-bold text-[#111827] dark:text-white">No Examination History Yet</p>
          <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
            Finish at least one test to see your subject-by-subject scores here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Subject Accuracy Table */}
          <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-[#D1FAE5] bg-[#F0FDF4] px-4 py-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#BBF7D0] bg-white text-[#0B5E2E] dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-400">
                <BarChart3 className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <h2 className="font-display text-base sm:text-[17px] font-bold text-[#0B5E2E] dark:text-white">
                Performance by Subject
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-[13px] font-semibold text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3 text-right">Correct</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {mastery.map((s) => (
                    <tr key={s.subjectCode}>
                      <td className="px-4 py-3 font-medium text-[#111827] dark:text-white">
                        {s.subjectName} ({s.subjectCode})
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums">
                        {s.correctCount}/{s.totalQuestions}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-[13px] font-bold tabular-nums ${
                          s.accuracy >= 70
                            ? 'text-[#15803D] dark:text-emerald-400'
                            : s.accuracy >= 50
                            ? 'text-[#0B5E2E] dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {s.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Attempt History Table */}
          <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D1FAE5] bg-[#ECFDF5] text-[#0B5E2E] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-400">
                <ClipboardCheck className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <h2 className="font-display text-base sm:text-[17px] font-bold text-[#111827] dark:text-white">
                Recent Attempts
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-[13px] font-semibold text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Examination</th>
                    <th className="px-4 py-3 text-right">UTME (/400)</th>
                    <th className="px-4 py-3 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {trend.slice(-10).map((pt) => (
                    <tr key={pt.attemptNumber}>
                      <td className="px-4 py-3 font-mono text-[13px] text-[#475569]">#{pt.attemptNumber}</td>
                      <td className="px-4 py-3 font-medium text-[#111827] dark:text-white">{pt.examTitle}</td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-bold text-[#0B5E2E] tabular-nums dark:text-emerald-400">
                        {pt.scoreOutOf400}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
                        {pt.percentage.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
