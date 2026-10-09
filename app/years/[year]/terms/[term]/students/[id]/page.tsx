'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import QuickActions from '@/components/QuickActions';
import CircularProgress from '@/components/CircularProgress';
import {
  ArrowRight, Phone, Users, ShieldCheck, CalendarCheck2, CreditCard,
  BookOpen, ClipboardList, Plus, Trash2, Check, X, Loader2, UserCheck, UserMinus
} from 'lucide-react';

type TabType = 'attendance' | 'payments' | 'materials' | 'exams' | 'homeworks';

export default function StudentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const year = params.year as string;
  const term = params.term as string;
  const id = params.id as string;

  const [user, setUser] = useState<any>(null);
  const [db, setDb] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('attendance');
  const [reportType, setReportType] = useState<'absence' | 'excused' | 'grades' | 'payments' | 'materials' | 'dailyGroups' | 'homeworkReports'>('absence');
  const [refreshToggle, setRefreshToggle] = useState(false);
  const [expandedReviewHomeworkId, setExpandedReviewHomeworkId] = useState<string | null>(null);
  const [homeworkScoreInputs, setHomeworkScoreInputs] = useState<Record<string, number | string>>({});

  // Mutation states
  const [actionLoading, setActionLoading] = useState(false);

  // Form - New Attendance Record
  const [newAttDate, setNewAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [newAttStatus, setNewAttStatus] = useState<'present' | 'absent' | 'excused'>('present');
  const [newAttNotes, setNewAttNotes] = useState('');

  // Form - Custom Booklet
  const [newMatName, setNewMatName] = useState('');
  const [newMatPrice, setNewMatPrice] = useState('50');
  const [newMatStatus, setNewMatStatus] = useState<'paid' | 'unpaid'>('paid');

  useEffect(() => {
    const stored = localStorage.getItem('mimi_user');
    if (!stored) {
      router.push('/login');
      return;
    }
    const parsed = JSON.parse(stored);
    setUser(parsed);

    const scope = parsed?.role === 'assistant' ? (parsed?.teacherUsername || '') : (parsed?.username || '');
    const url = scope ? `https://phpcolour.com/social/social1/mimi/api.php?teacherUsername=${encodeURIComponent(scope)}` : 'https://phpcolour.com/social/social1/mimi/api.php';

    fetch(url)
      .then(res => res.json())
      .then(data => {
        setDb(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [router, refreshToggle]);

  const handleRefresh = () => {
    setRefreshToggle(prev => !prev);
  };

  if (loading || !db) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-500" />
      </div>
    );
  }

  const student = (db.students || []).find((s: any) => s.id === id && s.year === year);
  if (!student) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 max-w-sm">
          <p className="font-extrabold text-lg text-zinc-700 dark:text-zinc-300">الطالب غير موجود!</p>
          <p className="text-xs text-zinc-400 mt-2">عذراً، لم نتمكن من العثور على ملف الطالب المطلوب في هذه السنة الدراسية</p>
          <button
            onClick={() => router.push(`/years/${year}/terms/${term}/students`)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-2 px-4 text-xs cursor-pointer"
          >
            العودة لقائمة الطلاب
          </button>
        </div>
      </div>
    );
  }

  const termExams = (db.exams || []).filter((e: any) => e.year === year && e.term === term);
  const studentTermData = student.terms[term] || { attendance: [], payments: [], materials: [], exams: [] };
  const homeworks = Array.isArray(db.homeworks) ? db.homeworks : [];
  const homeworkSubmissions = Array.isArray(db.homeworkSubmissions) ? db.homeworkSubmissions : [];

  const getHomeworkQuestionCount = (hw: any) => {
    if (Array.isArray(hw.questions)) return hw.questions.length;
    if (typeof hw.questions === 'string') {
      try {
        return JSON.parse(hw.questions || '[]').length || 0;
      } catch {
        return 0;
      }
    }
    return 0;
  };

  const parseHomeworkQuestions = (hw: any) => {
    if (Array.isArray(hw.questions)) return hw.questions;
    if (typeof hw.questions === 'string') {
      try {
        return JSON.parse(hw.questions || '[]') || [];
      } catch {
        return [];
      }
    }
    return [];
  };

  const parseSubmissionAnswers = (submission: any) => {
    if (!submission || !submission.answers) return {};
    try {
      return typeof submission.answers === 'string' ? JSON.parse(submission.answers || '{}') : submission.answers;
    } catch {
      return {};
    }
  };

  const summarizeQuestionHomework = (hw: any, submission: any) => {
    const questions = parseHomeworkQuestions(hw);
    const answers = parseSubmissionAnswers(submission);
    let correct = 0;
    let wrong = 0;

    questions.forEach((q: any, idx: number) => {
      const choices = Array.isArray(q.choices) ? q.choices : [];
      const correctChoice = choices[Number(q.correctIndex)] || '';
      const selectedChoice = answers[String(idx)] || answers[idx] || '';
      if (selectedChoice === correctChoice) {
        correct += 1;
      } else if (selectedChoice) {
        wrong += 1;
      }
    });

    return { correct, wrong, total: questions.length };
  };

  const homeworkReportRows = homeworks.map((hw: any) => {
    const submission = homeworkSubmissions.find((s: any) => s.homeworkId === hw.id && s.studentId === student.id) || null;
    const questionCount = getHomeworkQuestionCount(hw);
    const groupName = (db.groups || []).find((g: any) => g.id === hw.groupId)?.name || 'كل المجموعات';
    const summary = hw.mode === 'question' && submission ? summarizeQuestionHomework(hw, submission) : null;

    return {
      hw,
      submission,
      questionCount,
      groupName,
      summary,
      modeLabel: hw.mode === 'question' ? 'امتحان إلكتروني' : 'رفع ملف أو صورة'
    };
  });

  // Calculate Overall Grade Percentage
  const sExams = studentTermData.exams || [];
  let totalScoreEarned = 0;
  let totalScoreMax = 0;
  sExams.forEach((exRecord: any) => {
    const examObj = termExams.find((e: any) => e.id === exRecord.examId);
    if (examObj) {
      totalScoreEarned += exRecord.score;
      totalScoreMax += examObj.maxScore;
    }
  });
  const overallPercentage = totalScoreMax > 0 ? (totalScoreEarned / totalScoreMax) * 100 : 0;

  const getGradeName = (g: number) => {
    if (g === 1) return 'الصف الأول الإعدادي';
    if (g === 2) return 'الصف الثاني الإعدادي';
    return 'الصف الثالث الإعدادي';
  };

  // Actions
  const reviewHomeworkSubmission = async (submissionId: string, status: 'pending' | 'correct' | 'wrong' | 'reviewed', score: number | null) => {
    setActionLoading(true);
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'gradeHomeworkSubmission',
          submissionId,
          status,
          score,
          teacherUsername: user?.username || ''
        })
      });

      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // 1. Mark Attendance
  const submitAttendance = async (dateVal: string, statusVal: string, notesVal: string) => {
    setActionLoading(true);
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'markAttendance',
          studentId: student.id,
          year,
          term,
          date: dateVal,
          status: statusVal,
          notes: notesVal
        })
      });
      if (res.ok) {
        setNewAttNotes('');
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Mark Payment
  const togglePaymentStatus = async (monthName: string, currentStatus: 'paid' | 'unpaid', defaultAmount: number) => {
    let finalAmount = defaultAmount;
    if (currentStatus === 'unpaid') {
      const amtStr = prompt('أدخل قيمة الاشتراك المدفوعة لهذا الشهر (ج.م):', String(defaultAmount));
      if (amtStr === null) return;
      const parsed = Number(amtStr);
      if (isNaN(parsed) || parsed <= 0) {
        alert('يرجى إدخال مبلغ صحيح');
        return;
      }
      finalAmount = parsed;
    }

    setActionLoading(true);
    const newStatus = currentStatus === 'paid' ? 'unpaid' : 'paid';
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'markPayment',
          studentId: student.id,
          year,
          term,
          month: monthName,
          status: newStatus,
          amount: finalAmount,
          recordedBy: user.username,
          role: user.role
        })
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleSuspension = async () => {
    setActionLoading(true);
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggleSuspension',
          studentId: student.id,
          year
        })
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Mark/Add Material Booklet
  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatName.trim() || !newMatPrice) return;

    setActionLoading(true);
    const matId = `mat-${Date.now()}`;
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'markMaterial',
          studentId: student.id,
          year,
          term,
          materialId: matId,
          materialName: newMatName.trim(),
          status: newMatStatus,
          price: Number(newMatPrice),
          recordedBy: user.username,
          role: user.role
        })
      });
      if (res.ok) {
        setNewMatName('');
        setNewMatPrice('50');
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleMaterialStatus = async (materialItem: any) => {
    let finalPrice = materialItem.price;
    if (materialItem.status === 'unpaid') {
      const priceStr = prompt('أدخل سعر المذكرة أو المبلغ المدفوع (ج.م):', String(materialItem.price));
      if (priceStr === null) return;
      const parsed = Number(priceStr);
      if (isNaN(parsed) || parsed <= 0) {
        alert('يرجى إدخال سعر صحيح');
        return;
      }
      finalPrice = parsed;
    }

    setActionLoading(true);
    const newStatus = materialItem.status === 'paid' ? 'unpaid' : 'paid';
    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'markMaterial',
          studentId: student.id,
          year,
          term,
          materialId: materialItem.id,
          materialName: materialItem.name,
          status: newStatus,
          price: finalPrice,
          recordedBy: user.username,
          role: user.role
        })
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-zinc-950 font-sans">
      
      {/* Sidebar */}
      <Sidebar user={user} />

      {/* Main Container */}
      <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
        
        {/* Breadcrumb Back Button */}
        <button
          onClick={() => router.push(`/years/${year}/terms/${term}/students`)}
          className="flex items-center gap-2 text-zinc-550 hover:text-blue-650 dark:text-zinc-400 dark:hover:text-blue-400 font-bold mb-8 cursor-pointer transition-colors"
        >
          <ArrowRight className="h-5 w-5" />
          <span>العودة لدليل الطلاب</span>
        </button>

        {/* Student Profile Header Details Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          
          {/* Details Left */}
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-black text-2xl shadow-inner shrink-0">
              {student.name[0]}
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-black text-zinc-900 dark:text-white leading-tight">{student.name}</h1>
                {student.isSuspended && (
                  <span className="text-rose-600 dark:text-rose-400 font-extrabold bg-rose-50 dark:bg-rose-950/20 px-3 py-0.5 rounded-full text-xs border border-rose-100 dark:border-rose-900/30">
                    مطرود
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5 mt-2 text-xs font-semibold text-zinc-400 dark:text-zinc-500 flex-wrap">
                <span className="inline-block py-0.5 px-2 bg-slate-50 dark:bg-zinc-950 rounded-lg">كود: {student.id}</span>
                <span className="h-1 w-1 bg-zinc-300 rounded-full" />
                <span>{getGradeName(student.grade)}</span>
                <span className="h-1 w-1 bg-zinc-300 rounded-full" />
                <div className="flex items-center gap-1.5">
                  <span>المجموعة:</span>
                  <select
                    value={student.groupId || ''}
                    onChange={async (e) => {
                      const newGroupId = e.target.value;
                      setActionLoading(true);
                      try {
                        await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'updateStudentGroup',
                            studentId: student.id,
                            groupId: newGroupId === '' ? null : Number(newGroupId)
                          })
                        });
                        handleRefresh();
                      } catch (err) {
                        console.error(err);
                      } finally {
                        setActionLoading(false);
                      }
                    }}
                    disabled={actionLoading}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-0.5 px-1.5 text-[11px] font-bold outline-none focus:border-blue-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <option value="">بدون مجموعة</option>
                    {(db.groups || [])
                      .filter((g: any) => g.grade === student.grade && g.year === year)
                      .map((g: any) => (
                        <option key={g.id} value={g.id}>{g.name} ({g.time})</option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Contact numbers */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 mt-4 text-xs font-bold text-zinc-650 dark:text-zinc-350">
                {student.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-zinc-400" />
                    <span>تلفون الطالب: {student.phone}</span>
                  </span>
                )}
                {student.guardianPhone && (
                  <span className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-zinc-400" />
                    <span>ولي الأمر: {student.guardianPhone}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Stats Right */}
          <div className="flex items-center gap-6 border-t border-zinc-100 dark:border-zinc-800 pt-4 md:pt-0 md:border-t-0 w-full md:w-auto shrink-0 justify-between md:justify-end flex-wrap md:flex-nowrap">
            <button
              onClick={toggleSuspension}
              disabled={actionLoading}
              className={`flex items-center gap-2 rounded-2xl font-extrabold py-3 px-4.5 text-xs cursor-pointer shadow-sm transition-all hover:scale-105 ${
                student.isSuspended
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/10'
                  : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/10'
              }`}
            >
              {student.isSuspended ? (
                <>
                  <UserCheck className="h-4.5 w-4.5 shrink-0" />
                  <span>إلغاء الفصل (تفعيل)</span>
                </>
              ) : (
                <>
                  <UserMinus className="h-4.5 w-4.5 shrink-0" />
                  <span>فصل الطالب (طرد)</span>
                </>
              )}
            </button>
            <div className="flex items-center gap-4">
              <div>
                <span className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 text-left md:text-right">النسبة العامة</span>
                <span className="block text-[10px] text-zinc-400 mt-0.5 text-left md:text-right">متوسط درجات الامتحانات</span>
              </div>
              <CircularProgress percentage={overallPercentage} size={64} strokeWidth={6} />
            </div>
          </div>

        </div>

        {/* Detailed Student Reports Section */}
        <section className="mb-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-5 no-print">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="block text-[10px] font-black text-zinc-500 dark:text-zinc-400">### تقارير الطلاب التفصيلية</span>
              <h2 className="mt-1 text-lg font-black text-zinc-900 dark:text-white">استعراض وطبباعة التقارير</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-black text-zinc-700 dark:text-zinc-300">اختر نوع التقرير</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as any)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-3 text-xs font-bold outline-none focus:border-blue-500"
              >
                <option value="absence">تقرير غياب الطلاب</option>
                <option value="excused">تقرير أذونات الغياب</option>
                <option value="grades">تقرير النسبة العامة للدرجات</option>
                <option value="payments">تقرير دفع الاشتراكات الشهرية</option>
                <option value="materials">تقرير دفع مذكرات المنهج</option>
                <option value="dailyGroups">تقرير الحضور اليومي للمجموعات</option>
                <option value="homeworkReports">تقرير الواجبات</option>
              </select>
              <button
                onClick={() => window.print()}
                className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-black shadow-sm hover:bg-blue-700"
              >
                طباعة
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-zinc-150 dark:border-zinc-850 p-4">
            {reportType === 'absence' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير غياب الطلاب</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">{student.name}: {studentTermData.attendance.filter((a: any) => a.status === 'absent').length} غياب</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {studentTermData.attendance.filter((a: any) => a.status === 'absent').length === 0 ? 'لا توجد حالات غياب' : studentTermData.attendance.filter((a: any) => a.status === 'absent').map((a: any) => `${a.date} — ${a.notes || 'بدون ملاحظات'}`).join(' • ')}
                </div>
              </div>
            )}
            {reportType === 'excused' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير أذونات الغياب</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">{student.name}: {studentTermData.attendance.filter((a: any) => a.status === 'excused').length} إذن غياب</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {studentTermData.attendance.filter((a: any) => a.status === 'excused').length === 0 ? 'لا توجد أذونات غياب' : studentTermData.attendance.filter((a: any) => a.status === 'excused').map((a: any) => `${a.date} — ${a.notes || 'بدون ملاحظات'}`).join(' • ')}
                </div>
              </div>
            )}
            {reportType === 'grades' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير النسبة العامة للدرجات</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">النسبة الحالية: {Math.round(overallPercentage)}%</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">الدرجات المسجلة: {sExams.length} امتحان</div>
              </div>
            )}
            {reportType === 'payments' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير دفع الاشتراكات الشهرية</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">
                  {studentTermData.payments.length === 0 ? 'لا توجد اشتراكات' : studentTermData.payments.map((p: any) => `${p.month}: ${p.status === 'paid' ? 'مدفوع' : 'غير مدفوع'} ${p.amount} ج.م`).join(' • ')}
                </div>
              </div>
            )}
            {reportType === 'materials' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير دفع مذكرات المنهج</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">
                  {studentTermData.materials.length === 0 ? 'لا توجد مذكرات' : studentTermData.materials.map((m: any) => `${m.name}: ${m.status === 'paid' ? 'مدفوع' : 'غير مدفوع'} ${m.price} ج.م`).join(' • ')}
                </div>
              </div>
            )}
            {reportType === 'dailyGroups' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير الحضور اليومي للمجموعات</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">
                  {db.groups && db.groups.length > 0 ? db.groups.map((g: any) => `${g.name}: ${(studentTermData.attendance || []).filter((a: any) => a.status === 'present').length} حاضر`).join(' • ') : 'لا توجد مجموعات'}
                </div>
              </div>
            )}
            {reportType === 'homeworkReports' && (
              <div className="space-y-2">
                <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">تقرير الواجبات</span>
                <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">
                  {homeworkReportRows.length === 0 ? 'لا توجد واجبات' : homeworkReportRows.map((row: any) => `${row.hw.title}: ${row.submission ? row.submission.status || 'pending' : 'غير مرسل'} ${row.submission?.score ?? ''}`).join(' • ')}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Tab Switcher Grid */}
        <div className="border-b border-zinc-200 dark:border-zinc-800 flex gap-1 mb-8 overflow-x-auto no-print">
          {[
            { id: 'attendance', label: 'الحضور والغياب', icon: CalendarCheck2 },
            { id: 'payments', label: 'الاشتراكات الشهرية', icon: CreditCard },
            { id: 'materials', label: 'مذكرات المنهج', icon: BookOpen },
            { id: 'exams', label: 'درجات الامتحانات', icon: ClipboardList },
            { id: 'homeworks', label: 'الواجبات', icon: BookOpen }
          ].map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  isTabActive
                    ? 'border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-500 font-extrabold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300'
                }`}
              >
                <tab.icon className="h-4.5 w-4.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm">
          
          {/* ========================================================
              TAB: ATTENDANCE & ABSENCE
              ======================================================== */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              
              {/* Daily attendance check form */}
              <div className="no-print rounded-2xl bg-slate-50 dark:bg-zinc-950 p-4 border border-zinc-150 dark:border-zinc-850 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3.5 flex-wrap">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-450 dark:text-zinc-500">تاريخ المحاضرة</span>
                    <input
                      type="date"
                      value={newAttDate}
                      onChange={(e) => setNewAttDate(e.target.value)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none focus:border-blue-505"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-455 dark:text-zinc-500">الحالة</span>
                    <select
                      value={newAttStatus}
                      onChange={(e) => setNewAttStatus(e.target.value as any)}
                      className="rounded-lg border border-zinc-205 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none"
                    >
                      <option value="present">حاضر</option>
                      <option value="absent">غائب</option>
                      <option value="excused">بإذن غياب</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-455 dark:text-zinc-500">ملاحظات أو عذر</span>
                    <input
                      type="text"
                      value={newAttNotes}
                      onChange={(e) => setNewAttNotes(e.target.value)}
                      placeholder="مثال: عذر طبي، سفر"
                      className="w-56 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                
                <button
                  onClick={() => {
                    const getTodayDateString = () => {
                      const d = new Date();
                      const y = d.getFullYear();
                      const m = String(d.getMonth() + 1).padStart(2, '0');
                      const day = String(d.getDate()).padStart(2, '0');
                      return `${y}-${m}-${day}`;
                    };
                    let finalDate = newAttDate;
                    if (newAttDate === getTodayDateString()) {
                      const timeStr = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
                      finalDate = `${newAttDate} (${timeStr})`;
                    }
                    submitAttendance(finalDate, newAttStatus, newAttNotes);
                  }}
                  disabled={actionLoading}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 text-white font-bold py-2 px-4 text-xs cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>تسجيل الحضور</span>
                </button>
              </div>

              {/* Attendance Table */}
              <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-slate-50 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">تاريخ المحاضرة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الحالة</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">ملاحظات الأعذار</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500 no-print">إجراءات سريعة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                    {studentTermData.attendance.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-6 text-xs text-zinc-400">لا يوجد سجل حضور مسجل لهذا الترم</td>
                      </tr>
                    ) : (
                      studentTermData.attendance.sort((a: any, b: any) => b.date.localeCompare(a.date)).map((att: any) => (
                        <tr key={att.date}>
                          <td className="px-4 py-3.5 text-xs font-bold text-zinc-650 dark:text-zinc-350">{att.date}</td>
                          <td className="px-4 py-3.5 text-xs text-center">
                            {att.status === 'present' && <span className="text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-1 rounded-full font-extrabold">حاضر</span>}
                            {att.status === 'absent' && <span className="text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2.5 py-1 rounded-full font-extrabold">غائب</span>}
                            {att.status === 'excused' && <span className="text-amber-500 bg-amber-50 dark:bg-amber-950/20 px-2.5 py-1 rounded-full font-extrabold">بإذن</span>}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-500 font-medium">{att.notes || '—'}</td>
                          <td className="px-4 py-2 text-center no-print">
                            <div className="flex justify-center gap-1.5">
                              <button
                                onClick={() => submitAttendance(att.date, 'present', '')}
                                className="h-7 px-2.5 rounded-lg border border-emerald-100 hover:bg-emerald-50 dark:border-emerald-950/30 text-emerald-600 text-[10px] font-bold cursor-pointer"
                              >
                                حاضر
                              </button>
                              <button
                                onClick={() => submitAttendance(att.date, 'absent', '')}
                                className="h-7 px-2.5 rounded-lg border border-rose-100 hover:bg-rose-50 dark:border-rose-955/30 text-rose-600 text-[10px] font-bold cursor-pointer"
                              >
                                غائب
                              </button>
                              <button
                                onClick={() => {
                                  const text = prompt('ادخل سبب الإذن غياب:', att.notes || '');
                                  if (text !== null) {
                                    submitAttendance(att.date, 'excused', text);
                                  }
                                }}
                                className="h-7 px-2.5 rounded-lg border border-amber-100 hover:bg-amber-50 dark:border-amber-955/30 text-amber-600 text-[10px] font-bold cursor-pointer"
                              >
                                إذن
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB: SUBSCRIPTION PAYMENTS
              ======================================================== */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              
              <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-slate-50 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">الشهر الدراسي</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">مبلغ الاشتراك</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">حالة الدفع</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">تاريخ الدفع والمسجل</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500 no-print">تعديل الدفع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                    {studentTermData.payments.map((p: any) => (
                      <tr key={p.month}>
                        <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-700 dark:text-zinc-200">{p.month}</td>
                        <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{p.amount} ج.م</td>
                        <td className="px-4 py-3.5 text-xs text-center font-bold">
                          {p.status === 'paid' ? (
                            <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${
                              p.confirmed 
                                ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30' 
                                : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                            }`}>
                              {p.confirmed ? 'تم الاستلام والتسليم' : 'قيد التسليم (بانتظار المعلم)'}
                            </span>
                          ) : (
                            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30">
                              غير مدفوع
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-500 font-medium">
                          {p.status === 'paid' && p.paymentDate ? (
                            <div className="flex flex-col gap-0.5">
                              <span>التاريخ: {new Date(p.paymentDate).toLocaleDateString('ar-EG')}</span>
                              <span>المسجل: {p.recordedBy === 'mimi' || p.recordedBy === 'mohamed_hamed' || p.recordedBy === 'محمد حامد' ? 'مستر محمد حامد' : 'المساعد'}</span>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-2 text-center no-print">
                          <button
                            onClick={() => togglePaymentStatus(p.month, p.status, p.amount)}
                            disabled={actionLoading}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-sm ${
                              p.status === 'paid'
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-650 border border-rose-100'
                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/5'
                            }`}
                          >
                            {p.status === 'paid' ? 'إلغاء الدفع' : 'تسجيل كمدفوع'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB: BOOKLETS & MATERIALS
              ======================================================== */}
          {activeTab === 'materials' && (
            <div className="space-y-6">
              
              {/* Add booklet form */}
              <form onSubmit={handleAddMaterial} className="no-print rounded-2xl bg-slate-50 dark:bg-zinc-950 p-4 border border-zinc-150 dark:border-zinc-850 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3.5 flex-wrap">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-450 dark:text-zinc-555">اسم المذكرة أو الكتاب</span>
                    <input
                      type="text"
                      value={newMatName}
                      onChange={(e) => setNewMatName(e.target.value)}
                      placeholder="مثال: مذكرة مراجعة ليلة الامتحان"
                      className="w-56 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none focus:border-blue-500 font-bold"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-450 dark:text-zinc-555">سعر المذكرة</span>
                    <input
                      type="number"
                      value={newMatPrice}
                      onChange={(e) => setNewMatPrice(e.target.value)}
                      className="w-20 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none text-center font-bold"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-zinc-455 dark:text-zinc-500">الحالة</span>
                    <select
                      value={newMatStatus}
                      onChange={(e) => setNewMatStatus(e.target.value as any)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 px-3 text-xs outline-none font-bold text-zinc-700 dark:text-zinc-350"
                    >
                      <option value="paid">مدفوع</option>
                      <option value="unpaid">غير مدفوع</option>
                    </select>
                  </div>
                </div>
                
                <button
                  type="submit"
                  disabled={actionLoading || !newMatName.trim()}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 text-white font-bold py-2.5 px-4 text-xs cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة وتوزيع المذكرة</span>
                </button>
              </form>

              {/* Materials Table */}
              <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-slate-50 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">اسم المذكرة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">سعر المذكرة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">حالة الدفع</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">التاريخ والمسجل</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500 no-print">إجراءات سريعة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                    {studentTermData.materials.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-6 text-xs text-zinc-400">لا يوجد مذكرات مسجلة للطالب</td>
                      </tr>
                    ) : (
                      studentTermData.materials.map((m: any) => (
                        <tr key={m.id}>
                          <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-700 dark:text-zinc-250">{m.name}</td>
                          <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{m.price} ج.م</td>
                          <td className="px-4 py-3.5 text-xs text-center font-bold">
                            {m.status === 'paid' ? (
                              <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${
                                m.confirmed 
                                  ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30' 
                                  : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                              }`}>
                                {m.confirmed ? 'تم الاستلام والتسليم' : 'قيد التسليم (بانتظار المعلم)'}
                              </span>
                            ) : (
                              <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30">
                                لم يتم الدفع
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-500 font-medium">
                            {m.status === 'paid' && m.paymentDate ? (
                              <div className="flex flex-col gap-0.5">
                                <span>التاريخ: {new Date(m.paymentDate).toLocaleDateString('ar-EG')}</span>
                                <span>المسجل: {m.recordedBy === 'mimi' || m.recordedBy === 'mohamed_hamed' || m.recordedBy === 'محمد حامد' ? 'مستر محمد حامد' : 'المساعد'}</span>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-2 text-center no-print">
                            <button
                              onClick={() => toggleMaterialStatus(m)}
                              disabled={actionLoading}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-sm ${
                                m.status === 'paid'
                                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-650 border border-rose-100'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/5'
                              }`}
                            >
                              {m.status === 'paid' ? 'إلغاء الدفع' : 'تسجيل كمدفوع'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB: EXAM SCORES
              ======================================================== */}
          {activeTab === 'exams' && (
            <div className="space-y-6">
              
              <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-slate-50 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">اسم الامتحان</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">تاريخ الامتحان</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الدرجة الحاصل عليها</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الدرجة النهائية</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">النسبة المئوية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                    {studentTermData.exams.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-6 text-xs text-zinc-400">لا يوجد درجات امتحانات مرصودة لهذا الطالب حتى الآن</td>
                      </tr>
                    ) : (
                      studentTermData.exams.map((exRecord: any) => {
                        const examObj = termExams.find((e: any) => e.id === exRecord.examId);
                        if (!examObj) return null;

                        const percent = examObj.maxScore > 0 ? (exRecord.score / examObj.maxScore) * 100 : 0;
                        let textStyle = 'text-emerald-600 dark:text-emerald-450';
                        if (percent < 50) textStyle = 'text-rose-600 dark:text-rose-400';
                        else if (percent < 75) textStyle = 'text-amber-600 dark:text-amber-400';

                        return (
                          <tr key={exRecord.examId}>
                            <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-700 dark:text-zinc-200">{examObj.name}</td>
                            <td className="px-4 py-3.5 text-xs text-center text-zinc-450 dark:text-zinc-500">{examObj.date}</td>
                            <td className="px-4 py-3.5 text-sm text-center font-black text-zinc-900 dark:text-white">{exRecord.score}</td>
                            <td className="px-4 py-3.5 text-xs text-center text-zinc-500">{examObj.maxScore}</td>
                            <td className={`px-4 py-3.5 text-xs text-center font-extrabold ${textStyle}`}>
                              {percent.toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {activeTab === 'homeworks' && (
            <div className="space-y-6">
              <section className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 dark:bg-zinc-900 px-4 py-3">
                  <span className="text-xs font-black text-zinc-700 dark:text-zinc-200">تقارير الطلاب التفصيلية — تقرير الواجبات</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                    <thead className="bg-slate-50 dark:bg-zinc-900">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">عنوان الواجب</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">المجموعة</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">النوع</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">عدد الأسئلة</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">حالة التسليم</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الملف</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">تحليل الطالب</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الدرجة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                      {homeworkReportRows.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-6 text-xs text-zinc-400">لا يوجد تقرير واجبات لهذا الطالب</td>
                        </tr>
                      ) : (
                        homeworkReportRows.map((row: any) => (
                          <tr key={row.hw.id}>
                            <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-700 dark:text-zinc-200">{row.hw.title}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{row.groupName}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{row.modeLabel}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{row.questionCount}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {row.submission ? (
                                <span className={`px-2 py-1 rounded-full ${row.submission.status === 'correct' ? 'text-emerald-600 bg-emerald-50' : row.submission.status === 'wrong' ? 'text-rose-600 bg-rose-50' : row.submission.status === 'reviewed' ? 'text-blue-600 bg-blue-50' : 'text-amber-600 bg-amber-50'}`}>{row.submission.status || 'pending'}</span>
                              ) : (
                                <span className="text-rose-500 dark:text-rose-400">غير مرسل</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {row.submission?.fileUrl ? (
                                <a href={row.submission.fileUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 text-[10px] font-black">
                                  فتح الملف
                                </a>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {row.hw.mode === 'question' && row.submission ? (
                                <div className="flex flex-col gap-1">
                                  <span className="text-emerald-700">صح: {row.summary?.correct ?? 0}</span>
                                  <span className="text-rose-700">غلط: {row.summary?.wrong ?? 0}</span>
                                </div>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {row.submission?.score !== null && row.submission?.score !== undefined ? (
                                <span className="rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 text-[10px] font-black">{row.submission.score}</span>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-slate-50 dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">عنوان الواجب</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">المجموعة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الأسئلة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">رفع الطالب</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الحالة</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">تحليل حل الطالب</th>
                      <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">التقييم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                    {homeworks.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-xs text-zinc-400">لا يوجد واجبات مسجلة لهذا المعلم</td>
                      </tr>
                    ) : (
                      homeworks.map((hw: any) => {
                        const submission = homeworkSubmissions.find((s: any) => s.homeworkId === hw.id && s.studentId === student.id) || null;
                        const questionCount = getHomeworkQuestionCount(hw);
                        const groupName = (db.groups || []).find((g: any) => g.id === hw.groupId)?.name || 'كل المجموعات';
                        const isQuestionMode = hw.mode === 'question';
                        const summary = isQuestionMode && submission ? summarizeQuestionHomework(hw, submission) : null;

                        return (
                          <tr key={hw.id}>
                            <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-700 dark:text-zinc-200">{hw.title}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{groupName}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold text-zinc-650 dark:text-zinc-350">{questionCount}</td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {submission ? (
                                <div className="flex flex-col items-center justify-center gap-1">
                                  <span className="text-emerald-600 dark:text-emerald-450">تم رفع {submission.fileUrl ? 'ملف' : 'إجابة'}</span>
                                  {submission.fileUrl && (
                                    <a href={submission.fileUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 text-[10px] font-black">
                                      فتح الملف
                                    </a>
                                  )}
                                  {submission.score !== null && submission.score !== undefined && (
                                    <span className="rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 text-[10px] font-black">
                                      الدرجة: {submission.score}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">لا يوجد</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {submission ? (
                                <span className={`px-2 py-1 rounded-full ${submission.status === 'correct' ? 'text-emerald-600 bg-emerald-50' : submission.status === 'wrong' ? 'text-rose-600 bg-rose-50' : submission.status === 'reviewed' ? 'text-blue-600 bg-blue-50' : 'text-amber-600 bg-amber-50'}`}>{submission.status || 'pending'}</span>
                              ) : (
                                <span className="text-rose-500 dark:text-rose-400">غير مرسل</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {isQuestionMode && submission ? (
                                <div className="flex flex-col gap-1">
                                  <span className="text-emerald-700">صح: {summary?.correct ?? 0}</span>
                                  <span className="text-rose-700">غلط: {summary?.wrong ?? 0}</span>
                                  <button type="button" onClick={() => setExpandedReviewHomeworkId(expandedReviewHomeworkId === hw.id ? null : hw.id)} className="rounded-lg bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1">
                                    {expandedReviewHomeworkId === hw.id ? 'إخفاء الحل' : 'عرض حل الطالب'}
                                  </button>
                                  {expandedReviewHomeworkId === hw.id && (
                                    <div className="mt-2 rounded-xl border border-zinc-200 bg-white p-2 text-right text-[11px] shadow-sm max-w-xs">
                                      {parseHomeworkQuestions(hw).map((q: any, idx: number) => {
                                        const choices = Array.isArray(q.choices) ? q.choices : [];
                                        const answers = parseSubmissionAnswers(submission);
                                        const selectedChoice = answers[String(idx)] || answers[idx] || '';
                                        const correctChoice = choices[Number(q.correctIndex)] || '';
                                        return (
                                          <div key={idx} className="mb-2 border-b border-zinc-100 pb-2">
                                            <div className="font-black text-zinc-700">س{idx + 1}: {q.question || `السؤال ${idx + 1}`}</div>
                                            <div className="text-zinc-500">إجابة الطالب: <span className="font-black text-blue-700">{selectedChoice || '—'}</span></div>
                                            <div className="text-zinc-500">الإجابة الصحيحة: <span className="font-black text-emerald-700">{correctChoice || '—'}</span></div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-center font-bold">
                              {submission ? (
                                <div className="flex flex-col items-center justify-center gap-2">
                                  <input
                                    type="number"
                                    min={0}
                                    value={homeworkScoreInputs[submission.id] ?? submission.score ?? 0}
                                    onChange={(e) => setHomeworkScoreInputs(prev => ({ ...prev, [submission.id]: e.target.value }))}
                                    className="w-20 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-black text-zinc-700 outline-none"
                                    placeholder="درجة"
                                  />
                                  <div className="flex items-center justify-center gap-2">
                                    <button onClick={() => reviewHomeworkSubmission(submission.id, 'correct', Number(homeworkScoreInputs[submission.id] ?? submission.score ?? 0))} disabled={actionLoading} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">صح</button>
                                    <button onClick={() => reviewHomeworkSubmission(submission.id, 'wrong', Number(homeworkScoreInputs[submission.id] ?? submission.score ?? 0))} disabled={actionLoading} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">خطأ</button>
                                    <button onClick={() => reviewHomeworkSubmission(submission.id, 'reviewed', Number(homeworkScoreInputs[submission.id] ?? submission.score ?? 0))} disabled={actionLoading} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">مراجعة</button>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-zinc-500 dark:text-zinc-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

      </main>

      {/* Floating Action Menu (FAB) */}
      <QuickActions onRefresh={handleRefresh} />

    </div>
  );
}
