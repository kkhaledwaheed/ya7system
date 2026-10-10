'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Plus, Users, ClipboardList, FileText, QrCode, X, Loader2,
  Calendar, Award, CheckCircle2, UserCheck, AlertTriangle, FileSpreadsheet, Printer,
  MessageCircle, Check, ExternalLink, Eye, RotateCcw, Copy, CheckCheck, Filter, HelpCircle, BookOpen
} from 'lucide-react';

interface QuickActionsProps {
  onRefresh?: () => void;
}

type ModalType = 'addStudent' | 'addExam' | 'previousExams' | 'reports' | 'qrCode' | 'manageGroups' | 'homework' | 'whatsapp' | 'sanatar' | null;
type ReportType = 'absence' | 'excuse' | 'general' | 'monthly' | 'booklets' | 'daily' | 'homework' | null;

export default function QuickActions({ onRefresh }: QuickActionsProps) {
  const params = useParams();
  const year = params.year as string;
  const term = params.term as string;

  const [isOpen, setIsOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  
  // App data loaded dynamically
  const [students, setStudents] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<any[]>([]);
  const [dbLoading, setDbLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Form States
  // 1. Add Student
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [studentGrade, setStudentGrade] = useState<'1' | '2' | '3'>('1');
  const [studentSubFee, setStudentSubFee] = useState('150');
  const [studentGroupId, setStudentGroupId] = useState('');
  const [studentMode, setStudentMode] = useState<'single' | 'bulk'>('single');
  const [sheetRows, setSheetRows] = useState<any[]>([
    { name: '', phone: '', guardianPhone: '', grade: '1', groupId: '', subscriptionFee: '150' }
  ]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Group Management State
  const [groups, setGroups] = useState<any[]>([]);
  const [groupName, setGroupName] = useState('');
  const [groupTime, setGroupTime] = useState('');
  const [groupGrade, setGroupGrade] = useState<'1' | '2' | '3'>('1');
  const [groupDays, setGroupDays] = useState<string[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);

  const groupDayOptions = [
    { value: 'sun', label: 'الأحد' },
    { value: 'mon', label: 'الإثنين' },
    { value: 'tue', label: 'الثلاثاء' },
    { value: 'wed', label: 'الأربعاء' },
    { value: 'thu', label: 'الخميس' },
    { value: 'fri', label: 'الجمعة' },
    { value: 'sat', label: 'السبت' }
  ];

  const toggleGroupDay = (day: string) => {
    setGroupDays((current) => current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day]
    );
  };

  // 7. Sanatar / Center records
  const [sanatarTab, setSanatarTab] = useState<'center' | 'record' | 'records'>('center');
  // Tab 1: Add Center (name only)
  const [newCenterName, setNewCenterName] = useState('');
  // Tab 2: Add Record (pick center + price + date + group)
  const [recCenterName, setRecCenterName] = useState('');
  const [recGroupId, setRecGroupId] = useState<string>('all');
  const [recAmount, setRecAmount] = useState('');
  const [recDate, setRecDate] = useState(new Date().toISOString().split('T')[0]);
  // Loaded data
  const [sanatarCenterName, setSanatarCenterName] = useState('');
  const [sanatarGroupId, setSanatarGroupId] = useState<string>('all');
  const [sanatarAmount, setSanatarAmount] = useState('');
  const [sanatarDate, setSanatarDate] = useState(new Date().toISOString().split('T')[0]);
  const [sanatarCenters, setSanatarCenters] = useState<any[]>([
    { id: 'center-1', name: 'سنتر الرياض', groupId: 'all', amount: 1500, date: new Date().toISOString().split('T')[0] },
  ]);
  const [sanatarRecords, setSanatarRecords] = useState<any[]>([
    { id: 'record-1', centerName: 'سنتر الرياض', groupId: 'all', amount: 1500, date: new Date().toISOString().split('T')[0] },
  ]);
  // Pure centers list (name only, from centers table)
  const [centersList, setCentersList] = useState<any[]>([]);
  // السناتر المسجلة لدينا في النظام
  const defaultSystemCenters = [
    'سنتر النور',
    'سنتر المعرفة',
    'سنتر الفردوس',
    'سنتر العلوم',
    'سنتر الأمل',
    'سنتر الرشيد',
    'سنتر المستقبل',
    'سنتر الإبداع',
  ];
  const [centerLinks, setCenterLinks] = useState<Record<string, string>>({});
  const [linkCenterTarget, setLinkCenterTarget] = useState<any | null>(null);
  const [selectedLinkCenter, setSelectedLinkCenter] = useState<string>('');
  const [customLinkCenter, setCustomLinkCenter] = useState<string>('');
  const [linkSaving, setLinkSaving] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<any | null>(null);
  const [quickPaymentAmount, setQuickPaymentAmount] = useState<string>('');
  const [paymentSaving, setPaymentSaving] = useState(false);
  // Center Details Dialog
  const [centerDetailsTarget, setCenterDetailsTarget] = useState<any | null>(null);
  const [centerDetailsTab, setCenterDetailsTab] = useState<'groups' | 'records' | 'link'>('groups');
  const [linkGroupId, setLinkGroupId] = useState<string>('');
  const [groupLinkSaving, setGroupLinkSaving] = useState(false);
  // groupCenterLinks: { [groupId]: centerName }
  const [groupCenterLinks, setGroupCenterLinks] = useState<Record<string, string>>({});

  // 2. Add Exam
  const [examName, setExamName] = useState('');
  const [examGrade, setExamGrade] = useState<'1' | '2' | '3'>('1');
  const [examGroupId, setExamGroupId] = useState<string>('');
  const [examMaxScore, setExamMaxScore] = useState('20');
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);

  // 3. Previous Exams / Enter Grades
  const [isViewStudentsModalOpen, setIsViewStudentsModalOpen] = useState(false);
  const [viewingExamDetails, setViewingExamDetails] = useState<any>(null);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examScores, setExamScores] = useState<{ [key: string]: string }>({});

  // 4. Reports
  const [activeReport, setActiveReport] = useState<ReportType>(null);
  const [absenceFrom, setAbsenceFrom] = useState(0);
  const [absenceTo, setAbsenceTo] = useState(10);
  const [excuseFrom, setExcuseFrom] = useState(0);
  const [excuseTo, setExcuseTo] = useState(10);
  const [selectedReportMonth, setSelectedReportMonth] = useState('سبتمبر');
  const [selectedReportDate, setSelectedReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedReportBooklet, setSelectedReportBooklet] = useState('');
  const [allBookletNames, setAllBookletNames] = useState<string[]>([]);
  const [generalFrom, setGeneralFrom] = useState(0);
  const [generalTo, setGeneralTo] = useState(100);
  const [selectedReportGrade, setSelectedReportGrade] = useState<string>('all');
  const [selectedReportGroup, setSelectedReportGroup] = useState<string>('all');
  const [selectedReportHomeworkId, setSelectedReportHomeworkId] = useState<string>('all');
  const [selectedReportStudentName, setSelectedReportStudentName] = useState<string>('');
  const [selectedReportTime, setSelectedReportTime] = useState<string>('17:00');
  const [reportData, setReportData] = useState<any[]>([]);
  const [homeworkDetailsHomeworkId, setHomeworkDetailsHomeworkId] = useState<string | null>(null);
  const [evalScores, setEvalScores] = useState<Record<string, string | number>>({});
  const [evalStatuses, setEvalStatuses] = useState<Record<string, string>>({});
  const [evalLoadingId, setEvalLoadingId] = useState<string | null>(null);
  const [evalSuccessId, setEvalSuccessId] = useState<string | null>(null);
  const [expandedReviewIds, setExpandedReviewIds] = useState<Record<string, boolean>>({});
  const [activeSubmissionStudentId, setActiveSubmissionStudentId] = useState<string>('all');
  const [reviewQuestionFilter, setReviewQuestionFilter] = useState<'all' | 'wrong' | 'correct'>('all');
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);

  const handleGradeSubmission = async (submissionId: string, statusOverride?: string) => {
    setEvalLoadingId(submissionId);
    try {
      const targetSub = homeworkSubmissions.find((s: any) => String(s.id) === String(submissionId));
      const finalStatus = statusOverride || evalStatuses[submissionId] || targetSub?.status || 'reviewed';
      const rawScore = evalScores[submissionId] !== undefined ? evalScores[submissionId] : targetSub?.score;
      const scoreVal = rawScore !== null && rawScore !== undefined && rawScore !== '' && !isNaN(Number(rawScore)) ? Number(rawScore) : null;

      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'gradeHomeworkSubmission',
          submissionId,
          status: finalStatus,
          score: scoreVal,
          teacherUsername: currentUser?.teacherUsername || currentUser?.username || ''
        })
      });

      if (res.ok) {
        setEvalStatuses(prev => ({ ...prev, [submissionId]: finalStatus }));
        setEvalSuccessId(submissionId);
        setTimeout(() => setEvalSuccessId(null), 3000);
        setHomeworkSubmissions(prev => prev.map((s: any) => {
          if (String(s.id) === String(submissionId)) {
            return {
              ...s,
              status: finalStatus,
              score: scoreVal
            };
          }
          return s;
        }));
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEvalLoadingId(null);
    }
  };

  // 5. QR Code Card
  const [selectedQrStudentId, setSelectedQrStudentId] = useState('');
  const [qrMode, setQrMode] = useState<'single' | 'grade'>('single');
  const [selectedQrGrade, setSelectedQrGrade] = useState<1 | 2 | 3>(1);

  // 6. Homework and WhatsApp shortcut forms
  const [homeworkTitle, setHomeworkTitle] = useState('');
  const [homeworkDescription, setHomeworkDescription] = useState('');
  const [homeworkGrade, setHomeworkGrade] = useState<'1' | '2' | '3'>('1');
  const [homeworkMode, setHomeworkMode] = useState<'attachment' | 'question'>('attachment');
  const [homeworkFileMode, setHomeworkFileMode] = useState<'image' | 'pdf'>('image');
  const [homeworkFile, setHomeworkFile] = useState<File | null>(null);
  const [homeworkGroupId, setHomeworkGroupId] = useState<string>('all');
  const [homeworkQuestions, setHomeworkQuestions] = useState<Array<{ question: string; choices: string[]; correctIndex: number }>>([
    { question: '', choices: ['', '', '', ''], correctIndex: 0 },
  ]);

  // Fetch base database info
  const handleSaveHomework = async () => {
    if (!homeworkTitle.trim()) {
      setSuccessMsg('');
      setErrorMsg('عنوان الواجب مطلوب');
      return;
    }

    const formData = new FormData();
    formData.append('action', 'addHomework');
    formData.append('title', homeworkTitle.trim());
    formData.append('description', homeworkDescription.trim());
    formData.append('grade', String(homeworkGrade));
    formData.append('year', String(year));
    formData.append('term', String(term));
    formData.append('groupId', homeworkGroupId === 'all' ? '' : String(homeworkGroupId));
    formData.append('mode', homeworkMode);
    formData.append('fileMode', homeworkFileMode);
    formData.append('teacherUsername', currentUser?.teacherUsername || currentUser?.username || '');
    if (homeworkMode === 'question') {
      formData.append('questions', JSON.stringify(homeworkQuestions));
    }
    if (homeworkMode === 'attachment' && homeworkFile) {
      formData.append('homeworkFile', homeworkFile);
    }

    try {
      setActionLoading(true);
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'فشل إضافة الواجب');
      } else {
        setSuccessMsg('تم حفظ الواجب بنجاح');
        setHomeworkTitle('');
        setHomeworkDescription('');
        setHomeworkFile(null);
        setHomeworkQuestions([{ question: '', choices: ['', '', '', ''], correctIndex: 0 }]);
        setHomeworkMode('attachment');
        setHomeworkFileMode('image');
        setHomeworkGroupId('all');
        setActiveModal(null);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('تعذر الاتصال بالخادم');
    } finally {
      setActionLoading(false);
    }
  };

  // Add center (name only)
  const handleAddCenter = async () => {
    const clean = newCenterName.trim();
    if (!clean) {
      setErrorMsg('اسم السنتر مطلوب');
      return;
    }

    const formData = new FormData();
    formData.append('action', 'addCenter');
    formData.append('centerName', clean);
    formData.append('teacherUsername', currentUser?.teacherUsername || currentUser?.username || '');

    try {
      setActionLoading(true);
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'فشل إضافة السنتر');
        return;
      }
      const newCenter = { id: data.centerId || `c-${Date.now()}`, name: clean };
      setCentersList((prev) => [newCenter, ...prev]);
      setNewCenterName('');
      setSuccessMsg('تم إضافة السنتر بنجاح');
    } catch (err) {
      console.error(err);
      setErrorMsg('تعذر الاتصال بالخادم');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSanatar = async () => {
    const clean = recCenterName.trim();
    if (!clean) {
      setErrorMsg('اختر السنتر أولاً');
      return;
    }
    if (!recAmount || Number(recAmount) <= 0) {
      setErrorMsg('أدخل المبلغ');
      return;
    }

    const formData = new FormData();
    formData.append('action', 'addSanatar');
    formData.append('centerName', clean);
    formData.append('groupId', recGroupId === 'all' ? '' : String(recGroupId));
    formData.append('amount', String(Number(recAmount || 0)));
    formData.append('date', recDate);
    formData.append('teacherUsername', currentUser?.teacherUsername || currentUser?.username || '');

    try {
      setActionLoading(true);
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'فشل حفظ الحساب');
        return;
      }

      const newRecord = {
        id: data.recordId || `record-${Date.now()}`,
        centerName: clean,
        groupId: recGroupId === 'all' ? null : Number(recGroupId),
        amount: Number(recAmount || 0),
        date: recDate,
      };
      setSanatarRecords((prev) => [newRecord, ...prev]);
      setRecCenterName('');
      setRecGroupId('all');
      setRecAmount('');
      setRecDate(new Date().toISOString().split('T')[0]);
      setSuccessMsg('تم إضافة الحساب بنجاح');
    } catch (err) {
      console.error(err);
      setErrorMsg('تعذر الاتصال بالخادم');
    } finally {
      setActionLoading(false);
    }
  };

  // Center link handlers
  const openLinkCenterModal = (center: any) => {
    setLinkCenterTarget(center);
    const existing = centerLinks[center.name] || center.linkedCenter || '';
    if (defaultSystemCenters.includes(existing)) {
      setSelectedLinkCenter(existing);
      setCustomLinkCenter('');
    } else if (existing) {
      setSelectedLinkCenter('custom');
      setCustomLinkCenter(existing);
    } else {
      setSelectedLinkCenter('');
      setCustomLinkCenter('');
    }
  };

  const handleConfirmLinkCenter = async () => {
    if (!linkCenterTarget) return;
    const finalCenter = selectedLinkCenter === 'custom' ? customLinkCenter.trim() : selectedLinkCenter.trim();
    if (!finalCenter) {
      setErrorMsg('يرجى اختيار أو كتابة السنتر المراد الربط به');
      return;
    }

    setLinkSaving(true);
    try {
      const updated = { ...centerLinks, [linkCenterTarget.name]: finalCenter };
      setCenterLinks(updated);
      localStorage.setItem('mimi_center_links', JSON.stringify(updated));

      setCentersList((prev) =>
        prev.map((c) => (c.name === linkCenterTarget.name ? { ...c, linkedCenter: finalCenter } : c))
      );

      const formData = new FormData();
      formData.append('action', 'linkCenter');
      formData.append('centerName', linkCenterTarget.name);
      formData.append('linkedCenter', finalCenter);
      fetch('https://phpcolour.com/social/social1/mimi/api.php', { method: 'POST', body: formData }).catch(() => {});

      setSuccessMsg(`تم ربط "${linkCenterTarget.name}" بـ "${finalCenter}" بنجاح 🔗`);
      setLinkCenterTarget(null);
    } catch {
      setErrorMsg('فشل حفظ الربط');
    } finally {
      setLinkSaving(false);
    }
  };

  const handleUnlinkCenter = async () => {
    if (!linkCenterTarget) return;
    setLinkSaving(true);
    try {
      const updated = { ...centerLinks };
      delete updated[linkCenterTarget.name];
      setCenterLinks(updated);
      localStorage.setItem('mimi_center_links', JSON.stringify(updated));

      setCentersList((prev) =>
        prev.map((c) => (c.name === linkCenterTarget.name ? { ...c, linkedCenter: '' } : c))
      );

      const formData = new FormData();
      formData.append('action', 'linkCenter');
      formData.append('centerName', linkCenterTarget.name);
      formData.append('linkedCenter', '');
      fetch('https://phpcolour.com/social/social1/mimi/api.php', { method: 'POST', body: formData }).catch(() => {});

      setSuccessMsg(`تم فك ربط "${linkCenterTarget.name}" بنجاح`);
      setLinkCenterTarget(null);
    } catch {
      setErrorMsg('فشل فك الربط');
    } finally {
      setLinkSaving(false);
    }
  };

  // Quick Payment (حسابات) handlers
  const openQuickPaymentModal = (center: any) => {
    setPaymentTarget(center);
    setQuickPaymentAmount('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleConfirmQuickPayment = async () => {
    if (!paymentTarget) return;
    const cleanAmount = Number(quickPaymentAmount);
    if (!quickPaymentAmount || isNaN(cleanAmount) || cleanAmount <= 0) {
      setErrorMsg('يرجى إدخال مبلغ صحيح');
      return;
    }

    setPaymentSaving(true);
    const now = new Date();
    const todayDate = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const teacherName = currentUser?.name || currentUser?.username || 'المعلم';

    try {
      const formData = new FormData();
      formData.append('action', 'addSanatar');
      formData.append('centerName', paymentTarget.name);
      formData.append('amount', String(cleanAmount));
      formData.append('date', todayDate);
      formData.append('time', timeStr);
      formData.append('note', `دفع المدرس ${teacherName} للسنتر`);
      formData.append('teacherUsername', currentUser?.teacherUsername || currentUser?.username || '');

      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      const newRecord = {
        id: data.recordId || `record-${Date.now()}`,
        centerName: paymentTarget.name,
        groupId: null,
        amount: cleanAmount,
        date: todayDate,
        time: timeStr,
        note: `دفع المدرس ${teacherName} للسنتر`,
        teacherUsername: currentUser?.username,
      };

      setSanatarRecords((prev) => [newRecord, ...prev]);
      setSuccessMsg(`تم تسجيل دفع ${cleanAmount.toLocaleString()} جنيه للسنتر (${paymentTarget.name}) بنجاح في ${todayDate} الساعة ${timeStr} 💰`);
      setPaymentTarget(null);
      setQuickPaymentAmount('');
    } catch {
      const fallbackRecord = {
        id: `record-${Date.now()}`,
        centerName: paymentTarget.name,
        groupId: null,
        amount: cleanAmount,
        date: todayDate,
        time: timeStr,
        note: `دفع المدرس ${teacherName} للسنتر`,
        teacherUsername: currentUser?.username,
      };
      setSanatarRecords((prev) => [fallbackRecord, ...prev]);
      setSuccessMsg(`تم تسجيل دفعة ${cleanAmount.toLocaleString()} جنيه للسنتر (${paymentTarget.name}) محلياً 💰`);
      setPaymentTarget(null);
      setQuickPaymentAmount('');
    } finally {
      setPaymentSaving(false);
    }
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

  const handleSaveScores = async () => {
    if (!selectedExamId) return;

    const scoresToSave = Object.entries(examScores)
      .filter(([_, score]) => score.trim() !== '')
      .map(([studentId, score]) => ({
        studentId: parseInt(studentId),
        examId: parseInt(selectedExamId),
        score: parseInt(score),
        year: year,
        term: term,
      }));

    if (scoresToSave.length === 0) {
      alert("لم يتم إدخال أي درجات.");
      return;
    }

    try {
      const response = await fetch('https://phpcolour.com/social/social1/mimi/api.php?action=addExamScores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scoresToSave),
      });
      const result = await response.json();
      if (result.success) {
        alert('تم حفظ الدرجات بنجاح!');
        setExamScores({});
        setSelectedExamId(null);
        setActiveModal(null);
        if(onRefresh) onRefresh();
      } else {
        alert('حدث خطأ أثناء حفظ الدرجات.');
      }
    } catch (error) {
      console.error("Error saving scores:", error);
      alert('حدث خطأ فادح.');
    }
  };

  const isChoiceMatch = (choiceText: string, choiceIdx: number, val: any) => {
    if (val === undefined || val === null || val === '') return false;
    const strVal = String(val).trim();
    if (strVal === String(choiceText).trim()) return true;
    if (strVal === String(choiceIdx)) return true;
    return false;
  };

  const getStudentChoiceDisplay = (questionObj: any, val: any) => {
    if (val === undefined || val === null || val === '') return '';
    const qChoices = Array.isArray(questionObj?.choices) ? questionObj.choices : [];
    if (qChoices.includes(val)) return String(val);
    const idx = Number(val);
    if (!isNaN(idx) && qChoices[idx] !== undefined) {
      return qChoices[idx];
    }
    return String(val);
  };

  const summarizeQuestionHomework = (hw: any, submission: any) => {
    const questions = parseHomeworkQuestions(hw);
    const answers = parseSubmissionAnswers(submission);
    let correct = 0;
    let wrong = 0;

    questions.forEach((q: any, idx: number) => {
      const choices = Array.isArray(q.choices) ? q.choices : [];
      const correctChoice = choices[Number(q.correctIndex)] || '';
      const selectedChoice = answers[String(idx)] !== undefined ? answers[String(idx)] : (answers[idx] !== undefined ? answers[idx] : '');
      const studentDisplay = getStudentChoiceDisplay(q, selectedChoice);

      if ((studentDisplay && studentDisplay === correctChoice) || String(selectedChoice) === String(q.correctIndex)) {
        correct += 1;
      } else if (selectedChoice !== '' && selectedChoice !== undefined && selectedChoice !== null) {
        wrong += 1;
      }
    });

    return { correct, wrong, total: questions.length };
  };

  const loadDatabase = async () => {
    setDbLoading(true);
    try {
      const scope = currentUser?.teacherUsername || currentUser?.username || '';
      const url = scope ? `https://phpcolour.com/social/social1/mimi/api.php?teacherUsername=${encodeURIComponent(scope)}` : 'https://phpcolour.com/social/social1/mimi/api.php';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        // Filter students belonging to this year
        const yearStudents = (data.students || []).filter((s: any) => s.year === year);
        setStudents(yearStudents);
        
        // Extract booklet list
        const booklets = Array.from(
          new Set(
            yearStudents.flatMap((s: any) => (s.terms?.[term]?.materials || []).map((m: any) => m.name))
          )
        ) as string[];
        setAllBookletNames(booklets);
        if (booklets.length > 0) {
          setSelectedReportBooklet(booklets[0]);
        }

        // Filter groups belonging to this year
        const yearGroups = (data.groups || []).filter((g: any) => g.year === year);
        setGroups(yearGroups);

        // Filter exams belonging to this year and term
        const yearExams = (data.exams || []).filter((e: any) => e.year === year && e.term === term);
        setExams(yearExams);

        const yearHomeworks = Array.isArray(data.homeworks)
          ? (data.homeworks || []).filter((hw: any) => hw.year === year && String(hw.term) === String(term))
          : [];
        setHomeworks(yearHomeworks);

        const allHomeworkSubmissions = Array.isArray(data.homeworkSubmissions)
          ? data.homeworkSubmissions
          : [];
        setHomeworkSubmissions(allHomeworkSubmissions);


        if (yearStudents.length > 0) {
          setSelectedQrStudentId(yearStudents[0].id);
        }

        const loadedRecords = Array.isArray(data.sanatarRecords) ? data.sanatarRecords : [];
        setSanatarRecords(loadedRecords);
        const distinctCenters = loadedRecords.map((r: any) => ({
          id: String(r.id),
          name: r.centerName,
          groupId: r.groupId ? String(r.groupId) : 'all',
          amount: Number(r.amount || 0),
          date: r.date,
        }));
        setSanatarCenters(distinctCenters);

        const loadedCenters = Array.isArray(data.centersList) ? data.centersList : [];
        setCentersList(loadedCenters);
        const linksFromData: Record<string, string> = {};
        loadedCenters.forEach((c: any) => {
          if (c.linkedCenter) {
            linksFromData[c.name] = c.linkedCenter;
          }
        });
        if (Object.keys(linksFromData).length > 0) {
          setCenterLinks((prev) => ({ ...prev, ...linksFromData }));
        }
      }
    } catch (err) {
      console.error('Failed to load DB details for quick action modals', err);
    } finally {
      setDbLoading(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('mimi_user');
    if (stored) {
      setCurrentUser(JSON.parse(stored));
    }
    const storedLinks = localStorage.getItem('mimi_center_links');
    if (storedLinks) {
      try {
        setCenterLinks(JSON.parse(storedLinks));
      } catch (e) {}
    }
    const storedGroupLinks = localStorage.getItem('mimi_group_center_links');
    if (storedGroupLinks) {
      try {
        setGroupCenterLinks(JSON.parse(storedGroupLinks));
      } catch (e) {}
    }
  }, []);

  const openModal = (type: ModalType) => {
    setActiveModal(type);
    setIsOpen(false);
    setErrorMsg('');
    setSuccessMsg('');
    loadDatabase();
  };

  // 1. Submit Add Student
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (studentMode === 'single') {
      if (!studentName.trim()) {
        setErrorMsg('اسم الطالب مطلوب');
        return;
      }
      if (!studentGrade) {
        setErrorMsg('الصف الدراسي مطلوب');
        return;
      }
    } else {
      // bulk mode — make sure at least one row has a name
      const filledRows = sheetRows.filter((r) => r.name.trim() !== '');
      if (filledRows.length === 0) {
        setErrorMsg('أدخل اسم طالب واحد على الأقل في الجدول');
        return;
      }
    }

    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (studentMode === 'single') {
        // ── Single student ──────────────────────────────
        const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'addStudent',
            student: {
              name: studentName.trim(),
              phone: studentPhone.trim(),
              guardianPhone: guardianPhone.trim(),
              grade: Number(studentGrade),
              year,
              subscriptionFee: Number(studentSubFee),
              groupId: studentGroupId === '' ? null : Number(studentGroupId),
              teacherUsername: currentUser?.teacherUsername || currentUser?.username || null
            }
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'حدث خطأ ما');
        setSuccessMsg(`تم إضافة الطالب بنجاح! كود الطالب التلقائي: ${data.student.id} 🎉`);
        setStudentName('');
        setStudentPhone('');
        setGuardianPhone('');
      } else {
        // ── Bulk students ────────────────────────────────
        const filledRows = sheetRows.filter((r: any) => r.name.trim() !== '');
        let addedCount = 0;
        const errors: string[] = [];

        for (const row of filledRows) {
          const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'addStudent',
              student: {
                name: row.name.trim(),
                phone: (row.phone || '').trim(),
                guardianPhone: (row.guardianPhone || '').trim(),
                grade: Number(row.grade || '1'),
                year,
                subscriptionFee: Number(row.subscriptionFee || '150'),
                groupId: row.groupId === '' ? null : Number(row.groupId),
                teacherUsername: currentUser?.teacherUsername || currentUser?.username || null
              }
            })
          });
          const data = await res.json();
          if (!res.ok) {
            errors.push(`${row.name}: ${data.error || 'فشل'}`);
          } else {
            addedCount++;
          }
        }

        if (errors.length > 0) {
          setErrorMsg(`تم إضافة ${addedCount} طالب. أخطاء: ${errors.join(' | ')}`);
        } else {
          setSuccessMsg(`تم إضافة ${addedCount} طالب بنجاح! 🎉`);
          // reset sheet to one empty row
          setSheetRows([{ name: '', phone: '', guardianPhone: '', grade: '1', groupId: '', subscriptionFee: '150' }]);
        }
      }

      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل إضافة الطلاب');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Submit Add Exam
  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim() || !examMaxScore || !examDate) {
      setErrorMsg('جميع حقول الامتحان مطلوبة');
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const newExamId = `exam-${Date.now()}`;

    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'addExam',
          exam: {
            id: newExamId,
            name: examName.trim(),
            grade: Number(examGrade),
            groupId: examGroupId === '' ? null : Number(examGroupId),
            maxScore: Number(examMaxScore),
            date: examDate,
            year,
            term,
            teacherUsername: currentUser?.teacherUsername || currentUser?.username || null
          }
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ ما');

      setSuccessMsg('تم إضافة الامتحان بنجاح! 📝');
      setExamName('');
      setExamGroupId('');
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل إضافة الامتحان');
    } finally {
      setActionLoading(false);
    }
  };





  // Helper to convert time string to 24h format (HH:MM)
  const formatTimeTo24h = (timeStr: string): string => {
    let cleanTime = timeStr.trim();
    let hours = 0;
    let minutes = 0;
    
    if (cleanTime.toLowerCase().includes('pm') || cleanTime.toLowerCase().includes('am')) {
      const match = cleanTime.match(/(\d+):(\d+)\s*(pm|am)/i);
      if (match) {
        hours = parseInt(match[1]);
        minutes = parseInt(match[2]);
        const ampm = match[3].toLowerCase();
        if (ampm === 'pm' && hours < 12) hours += 12;
        if (ampm === 'am' && hours === 12) hours = 0;
      }
    } else {
      const parts = cleanTime.split(':');
      if (parts.length >= 2) {
        hours = parseInt(parts[0]);
        minutes = parseInt(parts[1]);
      }
    }
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  // Helper to parse time string into minutes from midnight
  const parseTimeToMinutes = (timeStr: string): number => {
    let cleanTime = timeStr.trim();
    let hours = 0;
    let minutes = 0;
    
    if (cleanTime.toLowerCase().includes('pm') || cleanTime.toLowerCase().includes('am')) {
      const match = cleanTime.match(/(\d+):(\d+)\s*(pm|am)/i);
      if (match) {
        hours = parseInt(match[1]);
        minutes = parseInt(match[2]);
        const ampm = match[3].toLowerCase();
        if (ampm === 'pm' && hours < 12) hours += 12;
        if (ampm === 'am' && hours === 12) hours = 0;
      }
    } else {
      const parts = cleanTime.split(':');
      if (parts.length >= 2) {
        hours = parseInt(parts[0]);
        minutes = parseInt(parts[1]);
      }
    }
    return hours * 60 + minutes;
  };

  // 14. Add Group Action
  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !groupTime || !groupGrade || groupDays.length === 0) {
      setErrorMsg('جميع الحقول مطلوبة، بما فيها أيام المجموعة');
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'addGroup',
          name: groupName.trim(),
          time: groupTime,
          grade: Number(groupGrade),
          year,
          days: groupDays.join(','),
          teacherUsername: currentUser?.teacherUsername || currentUser?.username || null
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ ما');

      setSuccessMsg('تم إضافة المجموعة بنجاح! 👥');
      setGroupName('');
      setGroupTime('');
      setGroupDays([]);
      loadDatabase();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل إضافة المجموعة');
    } finally {
      setActionLoading(false);
    }
  };

  // 15. Delete Group Action
  const handleDeleteGroup = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه المجموعة؟ سيتم إزالة الطلاب منها.')) return;

    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('https://phpcolour.com/social/social1/mimi/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'deleteGroup',
          id
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ ما');

      setSuccessMsg('تم حذف المجموعة بنجاح!');
      loadDatabase();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل حذف المجموعة');
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Generate Reports
  const generateReport = () => {
    setErrorMsg('');
    if (!activeReport) return;

    if (activeReport === 'absence') {
      // Students with absences between absenceFrom and absenceTo
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }
      const filtered = targetStudents.filter(s => {
        const absences = (s.terms?.[term]?.attendance || []).filter((a: any) => a.status === 'absent').length;
        return absences >= absenceFrom && absences <= absenceTo;
      }).map(s => {
        const count = (s.terms?.[term]?.attendance || []).filter((a: any) => a.status === 'absent').length;
        return { id: s.id, name: s.name, phone: s.phone, parentPhone: s.guardianPhone, val: count, grade: s.grade };
      });
      setReportData(filtered);
    }

    if (activeReport === 'excuse') {
      // Students with excuses between excuseFrom and excuseTo
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }
      const filtered = targetStudents.filter(s => {
        const excuses = (s.terms?.[term]?.attendance || []).filter((a: any) => a.status === 'excused').length;
        return excuses >= excuseFrom && excuses <= excuseTo;
      }).map(s => {
        const count = (s.terms?.[term]?.attendance || []).filter((a: any) => a.status === 'excused').length;
        return { id: s.id, name: s.name, phone: s.phone, parentPhone: s.guardianPhone, val: count, grade: s.grade };
      });
      setReportData(filtered);
    }

    if (activeReport === 'general') {
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }
      // Calculate general score average for each student, filter by score range generalFrom to generalTo, and sort them descending
      const computed = targetStudents.map(s => {
        const sExams = s.terms?.[term]?.exams || [];
        if (sExams.length === 0) return { id: s.id, name: s.name, phone: s.phone, parentPhone: s.guardianPhone, val: 0, grade: s.grade };

        let totalEarned = 0;
        let totalMax = 0;
        sExams.forEach((exRecord: any) => {
          const examObj = exams.find(e => e.id === exRecord.examId);
          if (examObj) {
            totalEarned += exRecord.score;
            totalMax += examObj.maxScore;
          }
        });

        const percentCorrected = totalMax > 0 ? (totalEarned / totalMax) * 100 : 0;
        return { id: s.id, name: s.name, phone: s.phone, parentPhone: s.guardianPhone, val: percentCorrected, grade: s.grade };
      })
      .filter(s => s.val >= generalFrom && s.val <= generalTo)
      .sort((a, b) => b.val - a.val);

      setReportData(computed);
    }

    if (activeReport === 'monthly') {
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }
      const computed = targetStudents.map(s => {
        const pay = s.terms?.[term]?.payments?.find((p: any) => p.month === selectedReportMonth);
        return {
          id: s.id,
          name: s.name,
          status: pay ? pay.status : 'unpaid',
          confirmed: pay ? pay.confirmed : false,
          grade: s.grade
        };
      });
      setReportData(computed);
    }

    if (activeReport === 'booklets') {
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }
      const computed = targetStudents.map(s => {
        const mat = s.terms?.[term]?.materials?.find((m: any) => m.name === selectedReportBooklet);
        return {
          id: s.id,
          name: s.name,
          status: mat ? mat.status : 'unpaid',
          confirmed: mat ? mat.confirmed : false,
          price: mat ? mat.price : 50,
          grade: s.grade
        };
      });
      setReportData(computed);
    }

    if (activeReport === 'daily') {
      const selectedGroupObj = groups.find(g => String(g.id) === selectedReportGroup);
      const computed: any[] = [];

      // Calculate time window from selectedReportTime (default or customized)
      const targetTimeMins = parseTimeToMinutes(selectedReportTime);
      const startWindow = targetTimeMins - 45;
      const endWindow = targetTimeMins + 15;

      if (selectedGroupObj) {
        students.forEach(s => {
          // Find all attendance records of student s for the selected date
          const dayAtts = (s.terms?.[term]?.attendance || []).filter((a: any) => 
            a.date.startsWith(selectedReportDate)
          );

          const isStudentInThisGroup = String(s.groupId) === String(selectedGroupObj.id);

          if (isStudentInThisGroup) {
            // Student is in this group
            let att = dayAtts.find((a: any) => {
              const timePart = a.date.includes('(') ? a.date.substring(a.date.indexOf('(') + 1, a.date.indexOf(')')) : '';
              if (!timePart) return true; // manual entry without time matches
              const mins = parseTimeToMinutes(timePart);
              return mins >= startWindow && mins <= endWindow;
            });

            // If no window-matching att is found but there is some attendance record for the day, use it
            if (!att && dayAtts.length > 0) {
              att = dayAtts[0];
            }

            computed.push({
              id: s.id,
              name: s.name,
              status: att ? att.status : 'غائب (غير مسجل)',
              notes: att?.notes || '',
              grade: s.grade,
              groupName: selectedGroupObj.name,
              isDifferentGroup: false
            });
          } else {
            // Student is in a different group, or no group
            // Check if they checked in during this group's window today as "present"
            const attInWindow = dayAtts.find((a: any) => {
              if (a.status !== 'present') return false;
              const timePart = a.date.includes('(') ? a.date.substring(a.date.indexOf('(') + 1, a.date.indexOf(')')) : '';
              if (!timePart) return false;
              const mins = parseTimeToMinutes(timePart);
              return mins >= startWindow && mins <= endWindow;
            });

            if (attInWindow) {
              computed.push({
                id: s.id,
                name: s.name,
                status: 'حاضر غير مسجل',
                notes: attInWindow.notes || '',
                grade: s.grade,
                groupName: selectedGroupObj.name,
                isDifferentGroup: true
              });
            }
          }
        });
      } else {
        // No group selected (Show all students of the selected grade/all grades on that date)
        students.forEach(s => {
          const att = s.terms?.[term]?.attendance?.find((a: any) => a.date.startsWith(selectedReportDate));
          computed.push({
            id: s.id,
            name: s.name,
            status: att ? att.status : 'غائب (غير مسجل)',
            notes: att?.notes || '',
            grade: s.grade,
            groupName: 'كل المجموعات',
            isDifferentGroup: false
          });
        });
      }

      const filtered = selectedReportGrade === 'all'
        ? computed
        : computed.filter(s => String(s.grade) === selectedReportGrade);
      setReportData(filtered);
    }

    if (activeReport === 'homework') {
      let targetStudents = students;
      if (selectedReportGrade !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.grade) === selectedReportGrade);
      }
      if (selectedReportGroup !== 'all') {
        targetStudents = targetStudents.filter(s => String(s.groupId) === selectedReportGroup);
      }

      const studentSearch = selectedReportStudentName.trim().toLowerCase();
      if (studentSearch) {
        targetStudents = targetStudents.filter((s: any) => String(s.name || '').toLowerCase().includes(studentSearch));
      }

      const studentsForHomework = targetStudents;
      const targetStudentIds = new Set(studentsForHomework.map((s: any) => String(s.id)));
      const filteredHomeworks = homeworks.filter((hw: any) => {
        if (selectedReportHomeworkId !== 'all' && String(hw.id) !== String(selectedReportHomeworkId)) return false;
        if (selectedReportGrade !== 'all' && String(hw.grade) !== String(selectedReportGrade)) return false;
        if (selectedReportGroup !== 'all' && String(hw.groupId) !== String(selectedReportGroup)) return false;
        return true;
      });

      const computed = filteredHomeworks.map((hw: any) => {
        const rows = homeworkSubmissions.filter((sub: any) => {
          const matchesHomework = String(sub.homeworkId) === String(hw.id);
          const matchesStudent = targetStudentIds.has(String(sub.studentId));
          const matchesStudentName = selectedReportStudentName.trim()
            ? String(sub.studentName || '').toLowerCase().includes(studentSearch)
            : true;
          return matchesHomework && matchesStudent && matchesStudentName;
        });

        const submitted = rows.length;
        const solved = rows.filter((sub: any) => ['correct', 'wrong', 'reviewed', 'graded'].includes(String(sub.status || ''))).length;
        const unsolved = Math.max(studentsForHomework.length - submitted, 0);

        const solvedStudents = rows
          .filter((sub: any) => ['correct', 'wrong', 'reviewed', 'graded'].includes(String(sub.status || '')))
          .map((sub: any) => sub.studentName || `طالب ${sub.studentId}`)
          .filter(Boolean);

        const unsolvedStudents = studentsForHomework
          .filter((s: any) => !rows.some((sub: any) => String(sub.studentId) === String(s.id)))
          .map((s: any) => s.name)
          .filter(Boolean);

        const questionSummary = rows.length > 0
          ? summarizeQuestionHomework(hw, rows[0])
          : { correct: 0, wrong: 0, total: parseHomeworkQuestions(hw).length };

        const filePart = rows.find((s: any) => s.fileUrl)?.fileUrl || '—';
        const scorePart = rows.find((s: any) => s.score !== null && s.score !== undefined)?.score ?? '—';

        return {
          id: hw.id,
          name: hw.title || hw.name || 'واجب',
          phone: '',
          parentPhone: '',
          grade: Number(hw.grade || 1),
          val: submitted,
          solved,
          unsolved,
          total: studentsForHomework.length || 0,
          mode: hw.mode,
          questionSummary,
          solvedStudents,
          unsolvedStudents,
          details: `اسم الواجب: ${hw.title || hw.name || 'واجب'} | نوعه: ${hw.mode === 'question' ? 'امتحان إلكتروني' : 'رفع ملف'} | حل: ${solvedStudents.join(', ') || '-'} | لم يحل: ${unsolvedStudents.join(', ') || '-'} | صح: ${questionSummary.correct} | غلط: ${questionSummary.wrong} | ملف: ${filePart} | الدرجة: ${scorePart}`
        };
      });

      setReportData(computed);
    }
  };

  useEffect(() => {
    if (activeReport) {
      generateReport();
    }
  }, [
    activeReport,
    absenceFrom,
    absenceTo,
    excuseFrom,
    excuseTo,
    selectedReportMonth,
    selectedReportDate,
    selectedReportBooklet,
    generalFrom,
    generalTo,
    selectedReportGrade,
    selectedReportGroup,
    selectedReportHomeworkId,
    selectedReportStudentName,
    selectedReportTime,
    students,
    term,
    exams,
    groups,
    homeworks,
    homeworkSubmissions
  ]);

  const handlePrint = () => {
    window.print();
  };

  const getGradeName = (grade: number) => {
    if (grade === 1) return 'الصف الأول الإعدادي';
    if (grade === 2) return 'الصف الثاني الإعدادي';
    return 'الصف الثالث الإعدادي';
  };

  const openGroupStudents = (groupId: number) => {
    setSelectedGroupId(groupId);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const groupStudents = students.filter((s: any) => String(s.groupId) === String(selectedGroupId));
  const selectedGroup = groups.find((g: any) => g.id === selectedGroupId);

  const getGroupDaysLabel = (days: any) => {
    if (!days) return '—';
    const map: Record<string, string> = {
      sun: 'الأحد',
      mon: 'الإثنين',
      tue: 'الثلاثاء',
      wed: 'الأربعاء',
      thu: 'الخميس',
      fri: 'الجمعة',
      sat: 'السبت'
    };
    if (Array.isArray(days)) {
      return days.map(d => map[String(d).trim()] || String(d)).filter(Boolean).join('، ') || '—';
    }
    if (typeof days === 'string') {
      try {
        const parsed = JSON.parse(days);
        if (Array.isArray(parsed)) {
          return parsed.map(d => map[String(d).trim()] || String(d)).filter(Boolean).join('، ') || '—';
        }
      } catch {}
      return days
        .split(',')
        .map((day) => map[day.trim()] || day.trim())
        .filter(Boolean)
        .join('، ') || '—';
    }
    return String(days);
  };

  const selectedQrStudent = students.find(s => s.id === selectedQrStudentId);

  return (
    <>
      {/* Floating Action Button (FAB) */}
      <div className="fixed bottom-8 right-8 z-40 no-print">
        {isOpen && (
          <div className="absolute bottom-16 right-0 mb-3 flex flex-col gap-3.5 items-end max-h-[calc(100vh-180px)] overflow-y-auto overscroll-contain px-1 pb-2">
            
            {/* Action Buttons */}
            <button
              onClick={() => openModal('addStudent')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>إضافة طالب جديد</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400">
                <Users className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('manageGroups')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>إدارة المجموعات</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400">
                <Users className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('addExam')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>إضافة امتحان جديد</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
                <ClipboardList className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('previousExams')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>رصد درجات الامتحانات</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400">
                <Award className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('homework')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>إضافة واجبات</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400">
                <ClipboardList className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('whatsapp')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>واتساب</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400">
                <MessageCircle className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('sanatar')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>السناتر</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400">
                <Calendar className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('reports')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>تقارير الطلاب والإحصائيات</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400">
                <FileText className="h-5 w-5" />
              </div>
            </button>

            <button
              onClick={() => openModal('qrCode')}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800 py-3 px-4.5 text-sm font-extrabold text-zinc-700 dark:text-zinc-350 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0 transition-all hover:scale-105"
            >
              <span>بطاقات الطلاب و QR Code</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400">
                <QrCode className="h-5 w-5" />
              </div>
            </button>

          </div>
        )}

        {/* Master FAB Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-2xl transition-all duration-300 transform cursor-pointer ${
            isOpen ? 'bg-zinc-700 dark:bg-zinc-800 rotate-45' : 'bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 shadow-blue-500/25 hover:scale-105'
          }`}
        >
          <Plus className="h-8 w-8" />
        </button>
      </div>

      {/* ========================================================
          MODAL 1: ADD STUDENT
          ======================================================== */}
      {activeModal === 'addStudent' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-5xl rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">إضافة طالب جديد</h3>
                <div className="flex rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => setStudentMode('single')}
                    className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${studentMode === 'single' ? 'bg-blue-600 text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
                  >
                    إضافة طالب
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentMode('bulk')}
                    className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${studentMode === 'bulk' ? 'bg-blue-600 text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
                  >
                    إضافة طلاب
                  </button>
                </div>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="p-6 space-y-4">
              {errorMsg && <div className="p-3 text-xs bg-rose-50 border border-rose-100 dark:bg-rose-950/30 dark:border-rose-950 text-rose-600 dark:text-rose-400 rounded-xl font-bold">{errorMsg}</div>}
              {successMsg && <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-950 text-emerald-600 dark:text-emerald-450 rounded-xl font-bold">{successMsg}</div>}

              {studentMode === 'single' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">الصف الدراسي</label>
                      <select
                        value={studentGrade}
                        onChange={(e) => {
                          setStudentGrade(e.target.value as any);
                          setStudentGroupId('');
                        }}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                        disabled={actionLoading}
                      >
                        <option value="1">أولى إعدادي</option>
                        <option value="2">ثانية إعدادي</option>
                        <option value="3">ثالثة إعدادي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">المجموعة الدراسية</label>
                      <select
                        value={studentGroupId}
                        onChange={(e) => setStudentGroupId(e.target.value)}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                        disabled={actionLoading}
                      >
                        <option value="">بدون مجموعة</option>
                        {groups
                          .filter((g: any) => String(g.grade) === studentGrade)
                          .map((g: any) => (
                            <option key={g.id} value={g.id}>{g.name} ({g.time})</option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">قيمة الاشتراك الشهري الافتراضية (ج.م)</label>
                      <input
                        type="number"
                        value={studentSubFee}
                        onChange={(e) => setStudentSubFee(e.target.value)}
                        placeholder="مثال: 150"
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                        disabled={actionLoading}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">اسم الطالب بالكامل</label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="أدخل الاسم الرباعي"
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">رقم الهاتف (الطالب)</label>
                      <input
                        type="text"
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="مثال: 01012345678"
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                        disabled={actionLoading}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">رقم هاتف ولي الأمر</label>
                      <input
                        type="text"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        placeholder="مثال: 01212345678"
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                        disabled={actionLoading}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">الصف الدراسي</label>
                      <select
                        value={studentGrade}
                        onChange={(e) => {
                          setStudentGrade(e.target.value as any);
                          setStudentGroupId('');
                          setSheetRows((rows) => rows.map((row) => ({ ...row, grade: e.target.value, groupId: '' })));
                        }}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                        disabled={actionLoading}
                      >
                        <option value="1">أولى إعدادي</option>
                        <option value="2">ثانية إعدادي</option>
                        <option value="3">ثالثة إعدادي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">المجموعة الدراسية</label>
                      <select
                        value={studentGroupId}
                        onChange={(e) => {
                          setStudentGroupId(e.target.value);
                          setSheetRows((rows) => rows.map((row) => ({ ...row, groupId: e.target.value })));
                        }}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                        disabled={actionLoading}
                      >
                        <option value="">بدون مجموعة</option>
                        {groups
                          .filter((g: any) => String(g.grade) === studentGrade)
                          .map((g: any) => (
                            <option key={g.id} value={g.id}>{g.name} ({g.time})</option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">قيمة الاشتراك الشهري الافتراضية (ج.م)</label>
                      <input
                        type="number"
                        value={studentSubFee}
                        onChange={(e) => {
                          setStudentSubFee(e.target.value);
                          setSheetRows((rows) => rows.map((row) => ({ ...row, subscriptionFee: e.target.value })));
                        }}
                        placeholder="مثال: 150"
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                        disabled={actionLoading}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-zinc-950">
                        <tr>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">اسم الطالب</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">رقم الهاتف</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">هاتف ولي الأمر</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">الصف</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">المجموعة</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">الاشتراك</th>
                          <th className="px-3 py-3 text-right font-black text-zinc-700 dark:text-zinc-300">حذف</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sheetRows.map((row, idx) => (
                          <tr key={idx} className="border-t border-zinc-200 dark:border-zinc-800">
                            <td className="px-2 py-2">
                              <input
                                value={row.name}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].name = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].name.trim() !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                                placeholder="اسم الطالب"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.phone}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].phone = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].phone.trim() !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                                placeholder="010..."
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.guardianPhone}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].guardianPhone = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].guardianPhone.trim() !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                                placeholder="012..."
                              />
                            </td>
                            <td className="px-2 py-2">
                              <select
                                value={row.grade}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].grade = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].grade.trim() !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                              >
                                <option value="1">أولى</option>
                                <option value="2">ثانية</option>
                                <option value="3">ثالثة</option>
                              </select>
                            </td>
                            <td className="px-2 py-2">
                              <select
                                value={row.groupId}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].groupId = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].groupId !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                              >
                                <option value="">بدون مجموعة</option>
                                {groups
                                  .filter((g: any) => String(g.grade) === String(row.grade || studentGrade))
                                  .map((g: any) => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                  ))}
                              </select>
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                value={row.subscriptionFee}
                                onChange={(e) => {
                                  const next = [...sheetRows];
                                  next[idx].subscriptionFee = e.target.value;
                                  if (idx === sheetRows.length - 1 && next[idx].subscriptionFee.trim() !== '') {
                                    next.push({ name: '', phone: '', guardianPhone: '', grade: studentGrade, groupId: studentGroupId, subscriptionFee: studentSubFee });
                                  }
                                  setSheetRows(next);
                                }}
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2 px-2 text-zinc-900 dark:text-white outline-none"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (sheetRows.length > 1) {
                                    setSheetRows(sheetRows.filter((_, i) => i !== idx));
                                  }
                                }}
                                className="rounded-lg border border-rose-200 text-rose-600 px-2 py-2 hover:bg-rose-50 font-black cursor-pointer"
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-between gap-4" />
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-zinc-150 dark:border-zinc-800 mt-6">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-2.5 cursor-pointer disabled:opacity-50 text-sm"
                >
                  {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : studentMode === 'bulk' ? 'حفظ الطلاب' : 'حفظ الطالب'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setStudentMode('single');
                  }}
                  disabled={actionLoading}
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-950 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 font-bold py-2.5 cursor-pointer text-sm"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 1.5: HOMEWORK
          ======================================================== */}
      {activeModal === 'homework' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-4xl max-h-[calc(100vh-40px)] rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">إضافة واجب جديد</h3>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(100vh-180px)]">
              <div className="flex gap-2 rounded-2xl bg-zinc-100 dark:bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setHomeworkMode('attachment')}
                  className={`flex-1 rounded-xl px-4 py-2 text-sm font-black cursor-pointer ${homeworkMode === 'attachment' ? 'bg-blue-600 text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
                >
                  إضافة صورة أو PDF
                </button>
                <button
                  type="button"
                  onClick={() => setHomeworkMode('question')}
                  className={`flex-1 rounded-xl px-4 py-2 text-sm font-black cursor-pointer ${homeworkMode === 'question' ? 'bg-blue-600 text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
                >
                  إضافة سؤال/جواب
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">الصف الدراسي</label>
                  <select
                    value={homeworkGrade}
                    onChange={(e) => setHomeworkGrade(e.target.value as '1' | '2' | '3')}
                    className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="1">أولى إعدادي</option>
                    <option value="2">ثانية إعدادي</option>
                    <option value="3">ثالثة إعدادي</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">المجموعة</label>
                  <select
                    value={homeworkGroupId}
                    onChange={(e) => setHomeworkGroupId(e.target.value)}
                    className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="all">كل المجموعات</option>
                    {groups.map((group: any) => (
                      <option key={group.id} value={group.id}>{group.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">عنوان الواجب</label>
                <input
                  type="text"
                  value={homeworkTitle}
                  onChange={(e) => setHomeworkTitle(e.target.value)}
                  placeholder="مثال: حل صفحة 12"
                  className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              {homeworkMode === 'attachment' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">نوع الملف</label>
                      <div className="flex gap-2 rounded-2xl bg-zinc-100 dark:bg-zinc-950 p-1">
                        <button
                          type="button"
                          onClick={() => setHomeworkFileMode('image')}
                          className={`flex-1 rounded-xl px-3 py-2 text-xs font-black cursor-pointer ${homeworkFileMode === 'image' ? 'bg-blue-600 text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
                        >
                          صورة
                        </button>
                        <button
                          type="button"
                          onClick={() => setHomeworkFileMode('pdf')}
                          className={`flex-1 rounded-xl px-3 py-2 text-xs font-black cursor-pointer ${homeworkFileMode === 'pdf' ? 'bg-blue-600 text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
                        >
                          PDF
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">رفع الملف</label>
                      <input
                        type="file"
                        accept={homeworkFileMode === 'image' ? 'image/*' : '.pdf,application/pdf'}
                        onChange={(e) => setHomeworkFile(e.target.files?.[0] ?? null)}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">تفاصيل الواجب</label>
                    <textarea
                      value={homeworkDescription}
                      onChange={(e) => setHomeworkDescription(e.target.value)}
                      placeholder="اكتب تفاصيل الواجب أو تعليمات التنفيذ"
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 min-h-28"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">سؤال / جواب اختياري</span>
                    <button
                      type="button"
                      onClick={() => setHomeworkQuestions((rows) => [{ question: '', choices: ['', '', '', ''], correctIndex: 0 }, ...rows])}
                      className="rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-black cursor-pointer"
                    >
                      + سؤال جديد
                    </button>
                  </div>

                  {homeworkQuestions.map((row, index) => (
                    <div key={index} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">السؤال</label>
                          <input
                            type="text"
                            value={row.question}
                            onChange={(e) => {
                              const next = [...homeworkQuestions];
                              next[index].question = e.target.value;
                              setHomeworkQuestions(next);
                            }}
                            placeholder="اكتب السؤال"
                            className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        {row.choices.map((choice, choiceIndex) => (
                          <div key={choiceIndex}>
                            <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">اختيار {choiceIndex + 1}</label>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => {
                                const next = [...homeworkQuestions];
                                next[index].choices[choiceIndex] = e.target.value;
                                setHomeworkQuestions(next);
                              }}
                              placeholder={`اختيار ${choiceIndex + 1}`}
                              className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="mt-3">
                        <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">اختيار الإجابة الصحيحة</label>
                        <select
                          value={row.correctIndex}
                          onChange={(e) => {
                            const next = [...homeworkQuestions];
                            next[index].correctIndex = Number(e.target.value);
                            setHomeworkQuestions(next);
                          }}
                          className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                        >
                          {row.choices.map((choice, choiceIndex) => (
                            <option key={choiceIndex} value={choiceIndex}>اختيار {choiceIndex + 1}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex justify-end mt-2">
                        {homeworkQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (homeworkQuestions.length > 1) {
                                setHomeworkQuestions(homeworkQuestions.filter((_, i) => i !== index));
                              }
                            }}
                            className="text-xs font-black text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            حذف السؤال
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-zinc-150 dark:border-zinc-800 mt-6">
                <button
                  type="button"
                  onClick={handleSaveHomework}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-2.5 cursor-pointer text-sm"
                >
                  {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'حفظ الواجب'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-950 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 font-bold py-2.5 cursor-pointer text-sm"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 1.6: WHATSAPP
          ======================================================== */}
      {activeModal === 'whatsapp' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">واتساب</h3>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {groups.length === 0 ? (
                <div className="text-sm font-bold text-zinc-500 dark:text-zinc-400">لا توجد مجموعات حتى الآن</div>
              ) : (
                <div className="space-y-3">
                  {groups.map((group: any) => (
                    <div key={group.id} className="flex items-center justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 px-4 py-3">
                      <div className="text-sm font-black text-zinc-900 dark:text-white">
                        {group.name} <span className="text-zinc-500 dark:text-zinc-400 font-bold">({group.time})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSuccessMsg('SOON.....')}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-black cursor-pointer"
                      >
                        SOON.....
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-950 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 font-bold py-2.5 cursor-pointer text-sm"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 1.7: SANATAR
          ======================================================== */}
      {activeModal === 'sanatar' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-4xl max-h-[calc(100vh-40px)] rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">السناتر</h3>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 border-b border-zinc-150 dark:border-zinc-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSanatarTab('center')}
                  className={`rounded-xl px-4 py-2 text-xs font-black cursor-pointer ${sanatarTab === 'center' ? 'bg-blue-600 text-white' : 'bg-zinc-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'}`}
                >
                  إضافة سنتر
                </button>
                <button
                  type="button"
                  onClick={() => setSanatarTab('record')}
                  className={`rounded-xl px-4 py-2 text-xs font-black cursor-pointer ${sanatarTab === 'record' ? 'bg-blue-600 text-white' : 'bg-zinc-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'}`}
                >
                  إضافة حساب
                </button>
                <button
                  type="button"
                  onClick={() => setSanatarTab('records')}
                  className={`rounded-xl px-4 py-2 text-xs font-black cursor-pointer ${sanatarTab === 'records' ? 'bg-blue-600 text-white' : 'bg-zinc-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'}`}
                >
                  السجلات
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(100vh-180px)]">

              {/* ── Tab 1: Add Center (name only) ── */}
              {sanatarTab === 'center' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                    <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-1">اسم السنتر الجديد</label>
                    <input
                      type="text"
                      value={newCenterName}
                      onChange={(e) => setNewCenterName(e.target.value)}
                      placeholder="مثال: سنتر النور"
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCenter}
                      disabled={actionLoading}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3 py-2.5 text-xs font-black cursor-pointer disabled:opacity-60"
                    >
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : '➕ إضافة السنتر'}
                    </button>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-xs font-black text-zinc-700 dark:text-zinc-300">السناتر المسجلة في النظام</label>
                      <span className="text-[11px] font-bold text-zinc-400">({centersList.length} سنتر)</span>
                    </div>
                    {centersList.length === 0 ? (
                      <p className="text-center text-xs font-bold text-zinc-400 py-4">لا توجد سناتر مسجلة بعد</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {centersList.map((c: any) => {
                          const linked = centerLinks[c.name] || c.linkedCenter;
                          return (
                            <div
                              key={c.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 p-3 hover:border-blue-300 dark:hover:border-zinc-700 transition-all shadow-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-black text-zinc-900 dark:text-white block truncate">{c.name}</span>
                                {linked ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                    🔗 مربوط بـ: {linked}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-zinc-400 block mt-0.5">غير مربوط بسنتر محدد</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => { setCenterDetailsTarget(c); setCenterDetailsTab('groups'); setLinkGroupId(''); }}
                                  className="text-[10px] font-black px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800/50 cursor-pointer transition-colors"
                                  title="تفاصيل السنتر"
                                >
                                  📋 تفاصيل
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openLinkCenterModal(c)}
                                  className="text-[10px] font-black px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200 dark:border-purple-800/50 cursor-pointer transition-colors"
                                  title="ربط السنتر بالسناتر المسجلة لدينا"
                                >
                                  🔗 ربط
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openQuickPaymentModal(c)}
                                  className="text-[10px] font-black px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/50 cursor-pointer transition-colors"
                                  title="تسجيل دفعة للسنتر"
                                >
                                  💰 حسابات
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setRecCenterName(c.name); setSanatarTab('record'); }}
                                  className="text-[10px] font-black px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/50 cursor-pointer transition-colors"
                                >
                                  ➕ حساب
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Tab 2: Add Record (center + group + amount + date) ── */}
              {sanatarTab === 'record' && (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">السنتر</label>
                    <select
                      value={recCenterName}
                      onChange={(e) => setRecCenterName(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    >
                      <option value="">اختر السنتر</option>
                      {centersList.map((c: any) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">المجموعة</label>
                    <select
                      value={recGroupId}
                      onChange={(e) => setRecGroupId(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    >
                      <option value="all">كل المجموعات</option>
                      {groups.map((group: any) => (
                        <option key={group.id} value={group.id}>{group.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">السعر (جنيه)</label>
                      <input
                        type="number"
                        value={recAmount}
                        onChange={(e) => setRecAmount(e.target.value)}
                        placeholder="0"
                        min="0"
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">التاريخ</label>
                      <input
                        type="date"
                        value={recDate}
                        onChange={(e) => setRecDate(e.target.value)}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveSanatar}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2.5 text-xs font-black cursor-pointer disabled:opacity-60"
                  >
                    {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : '💾 حفظ الحساب'}
                  </button>
                </div>
              )}

              {/* ── Tab 3: Records table ── */}
              {sanatarTab === 'records' && (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4">
                  <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-3">سجل حسابات السناتر</label>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800">
                          <th className="px-3 py-2 text-center font-black text-zinc-500 dark:text-zinc-400">السنتر</th>
                          <th className="px-3 py-2 text-center font-black text-zinc-500 dark:text-zinc-400">البيان / المجموعة</th>
                          <th className="px-3 py-2 text-center font-black text-zinc-500 dark:text-zinc-400">المبلغ</th>
                          <th className="px-3 py-2 text-center font-black text-zinc-500 dark:text-zinc-400">التاريخ والوقت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sanatarRecords.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-3 py-6 text-center text-xs font-bold text-zinc-400">لا توجد سجلات بعد</td>
                          </tr>
                        ) : (
                          sanatarRecords.map((record: any) => {
                            const groupName = record.groupId
                              ? (groups.find((g: any) => String(g.id) === String(record.groupId))?.name || `مجموعة ${record.groupId}`)
                              : (record.note || 'دفعة حسابات');
                            return (
                              <tr key={record.id} className="border-b border-zinc-100 dark:border-zinc-800">
                                <td className="px-3 py-2 text-center font-bold text-zinc-900 dark:text-white">{record.centerName}</td>
                                <td className="px-3 py-2 text-center font-bold text-zinc-700 dark:text-zinc-300">{groupName}</td>
                                <td className="px-3 py-2 text-center font-black text-emerald-600 dark:text-emerald-400">{Number(record.amount || 0).toLocaleString()} ج</td>
                                <td className="px-3 py-2 text-center font-bold text-zinc-700 dark:text-zinc-300">
                                  <span>{record.date}</span>
                                  {record.time && (
                                    <span className="text-[10px] text-zinc-400 block font-medium" dir="ltr">{record.time}</span>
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

              <div className="flex gap-3 pt-4 border-t border-zinc-150 dark:border-zinc-800 mt-6">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 cursor-pointer text-sm"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: ربط السنتر بالسناتر المسجلة لدينا
          ======================================================== */}
      {linkCenterTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 no-print animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-150 dark:border-zinc-800">
              <div>
                <h4 className="text-base font-black text-zinc-900 dark:text-white">ربط السنتر بالسناتر المسجلة لدينا</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  السنتر: <strong className="text-blue-600 dark:text-blue-400">{linkCenterTarget.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setLinkCenterTarget(null)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300">
                اختر من السناتر المسجلة لدينا في النظام:
              </label>
              <select
                value={selectedLinkCenter}
                onChange={(e) => setSelectedLinkCenter(e.target.value)}
                className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-purple-500 font-bold"
              >
                <option value="">-- اختر السنتر للربط --</option>
                {defaultSystemCenters.map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
                <option value="custom">سنتر آخر (كتابة يدوية)</option>
              </select>

              {selectedLinkCenter === 'custom' && (
                <input
                  type="text"
                  value={customLinkCenter}
                  onChange={(e) => setCustomLinkCenter(e.target.value)}
                  placeholder="اكتب اسم السنتر المسجل لدينا..."
                  className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-purple-500"
                />
              )}

              {centerLinks[linkCenterTarget.name] && (
                <div className="rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 p-2.5 text-xs text-purple-700 dark:text-purple-300 font-bold flex items-center gap-2">
                  <span>🔗</span>
                  <span>السنتر مربوط حالياً بـ: <strong>{centerLinks[linkCenterTarget.name]}</strong></span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleConfirmLinkCenter}
                disabled={linkSaving || (!selectedLinkCenter && !customLinkCenter)}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black py-2.5 text-xs cursor-pointer disabled:opacity-50"
              >
                {linkSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : '🔗 تأكيد الربط'}
              </button>

              {centerLinks[linkCenterTarget.name] && (
                <button
                  type="button"
                  onClick={handleUnlinkCenter}
                  disabled={linkSaving}
                  className="px-3 py-2.5 rounded-xl border border-red-300 dark:border-red-900/60 text-red-600 dark:text-red-400 font-black text-xs hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  فك الربط
                </button>
              )}

              <button
                type="button"
                onClick={() => setLinkCenterTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-black text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          DIALOG: تفاصيل السنتر
          ======================================================== */}
      {centerDetailsTarget && (() => {
        const cName: string = centerDetailsTarget.linkedCenter || centerLinks[centerDetailsTarget.name] || centerDetailsTarget.name;
        // Groups linked to this center
        const linkedGroups = (groups || []).filter((g: any) => {
          const linkedTo = groupCenterLinks[String(g?.id)];
          if (linkedTo && (linkedTo === cName || linkedTo === centerDetailsTarget.name)) return true;
          if (g?.centerName && (g.centerName === cName || g.centerName === centerDetailsTarget.name)) return true;
          return false;
        });
        // Group by grade
        const byGrade: Record<string, any[]> = {};
        linkedGroups.forEach((g: any) => {
          const gr = String(g?.grade || 'غير محدد');
          if (!byGrade[gr]) byGrade[gr] = [];
          byGrade[gr].push(g);
        });
        const gradeLabel = (gr: string) => gr === '1' ? 'أولى ثانوي' : gr === '2' ? 'ثانية ثانوي' : gr === '3' ? 'ثالثة ثانوي' : `الصف ${gr}`;
        // Records for this center
        const centerRecords = (sanatarRecords || []).filter((r: any) =>
          r?.centerName === centerDetailsTarget.name || (cName && r?.centerName === cName)
        );
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 no-print animate-in fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95">
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
                <div>
                  <h4 className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                    📋 تفاصيل السنتر
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-bold">
                    {centerDetailsTarget.name}
                    {cName !== centerDetailsTarget.name && (
                      <span className="text-purple-600 dark:text-purple-400 mr-1">← مربوط بـ {cName}</span>
                    )}
                  </p>
                </div>
                <button onClick={() => setCenterDetailsTarget(null)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 px-6 pt-3 shrink-0">
                {(['groups', 'records', 'link'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setCenterDetailsTab(tab)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                      centerDetailsTab === tab
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {tab === 'groups' ? `👥 المجموعات (${linkedGroups.length})` : tab === 'records' ? `📄 السجلات (${centerRecords.length})` : '🔗 ربط مجموعة'}
                  </button>
                ))}
              </div>

              {/* Body */}
              <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">

                {/* ── Tab: Groups ── */}
                {centerDetailsTab === 'groups' && (
                  linkedGroups.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-3xl mb-2">👥</p>
                      <p className="text-sm font-bold text-zinc-400">لا توجد مجموعات مرتبطة بهذا السنتر</p>
                      <button
                        onClick={() => setCenterDetailsTab('link')}
                        className="mt-3 text-xs font-black text-indigo-600 dark:text-indigo-400 underline cursor-pointer"
                      >ربط مجموعة الآن</button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {Object.entries(byGrade).sort(([a], [b]) => (Number(a) || 0) - (Number(b) || 0)).map(([grade, grps]) => (
                        <div key={grade}>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-black text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/50 px-2.5 py-1 rounded-lg">
                              🎓 {gradeLabel(grade)}
                            </span>
                            <span className="text-[10px] text-zinc-400 font-bold">{grps.length} مجموعة</span>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {grps.map((g: any) => {
                              const groupStudents = (students || []).filter((s: any) => String(s?.groupId) === String(g?.id));
                              const groupRecords = (sanatarRecords || []).filter((r: any) =>
                                (r?.centerName === centerDetailsTarget.name || r?.centerName === cName) &&
                                String(r?.groupId) === String(g?.id)
                              );
                              const totalPaid = groupRecords.reduce((sum: number, r: any) => sum + Number(r?.amount || 0), 0);
                              return (
                                <div key={g.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3">
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <span className="text-sm font-black text-zinc-900 dark:text-white">{g.name}</span>
                                      {g.days && getGroupDaysLabel(g.days) !== '—' && (
                                        <span className="text-[10px] text-zinc-400 font-bold mr-2">{getGroupDaysLabel(g.days)}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-3 text-right">
                                      <div className="text-center">
                                        <p className="text-xs font-black text-zinc-900 dark:text-white">{groupStudents.length}</p>
                                        <p className="text-[10px] text-zinc-400">طالب</p>
                                      </div>
                                      <div className="text-center">
                                        <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">{totalPaid.toLocaleString()} ج</p>
                                        <p className="text-[10px] text-zinc-400">مدفوع</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {/* ── Tab: Records ── */}
                {centerDetailsTab === 'records' && (
                  centerRecords.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-3xl mb-2">📄</p>
                      <p className="text-sm font-bold text-zinc-400">لا توجد سجلات لهذا السنتر</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-3 flex items-center justify-between">
                        <span className="text-xs font-black text-zinc-600 dark:text-zinc-300">إجمالي المدفوع</span>
                        <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                          {centerRecords.reduce((s: number, r: any) => s + Number(r?.amount || 0), 0).toLocaleString()} ج
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-xs">
                          <thead>
                            <tr className="border-b border-zinc-200 dark:border-zinc-800">
                              <th className="px-2 py-2 text-right font-black text-zinc-500">المجموعة</th>
                              <th className="px-2 py-2 text-center font-black text-zinc-500">المبلغ</th>
                              <th className="px-2 py-2 text-center font-black text-zinc-500">التاريخ</th>
                            </tr>
                          </thead>
                          <tbody>
                            {centerRecords.map((r: any) => {
                              const gn = r.groupId
                                ? (groups.find((g: any) => String(g.id) === String(r.groupId))?.name || `مجموعة ${r.groupId}`)
                                : (r.note || 'عام');
                              return (
                                <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800/60">
                                  <td className="px-2 py-2 font-bold text-zinc-800 dark:text-zinc-200">{gn}</td>
                                  <td className="px-2 py-2 text-center font-black text-emerald-600 dark:text-emerald-400">{Number(r?.amount || 0).toLocaleString()} ج</td>
                                  <td className="px-2 py-2 text-center font-bold text-zinc-500">{r.date}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                )}

                {/* ── Tab: Link Group ── */}
                {centerDetailsTab === 'link' && (
                  <div className="space-y-4">
                    <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                      اربط مجموعة بـ <strong className="text-indigo-600 dark:text-indigo-400">{centerDetailsTarget.name}</strong> ليظهر طلابها في تفاصيل السنتر.
                    </p>
                    <div>
                      <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">اختر المجموعة</label>
                      <select
                        value={linkGroupId}
                        onChange={(e) => setLinkGroupId(e.target.value)}
                        className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-bold"
                      >
                        <option value="">-- اختر مجموعة --</option>
                        {groups.map((g: any) => (
                          <option key={g.id} value={g.id}>
                            {g.name} {groupCenterLinks[String(g.id)] ? `(مربوطة بـ ${groupCenterLinks[String(g.id)]})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Already linked groups for this center */}
                    {linkedGroups.length > 0 && (
                      <div>
                        <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-2">المجموعات المرتبطة حالياً</label>
                        <div className="space-y-1.5">
                          {linkedGroups.map((g: any) => (
                            <div key={g.id} className="flex items-center justify-between rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 px-3 py-2">
                              <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">{g.name}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setGroupCenterLinks(prev => {
                                    const n = { ...prev };
                                    delete n[String(g.id)];
                                    try {
                                      localStorage.setItem('mimi_group_center_links', JSON.stringify(n));
                                    } catch (e) {}
                                    return n;
                                  });
                                }}
                                className="text-[10px] font-black text-red-500 hover:text-red-700 cursor-pointer"
                              >فك الربط</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!linkGroupId || groupLinkSaving}
                      onClick={async () => {
                        if (!linkGroupId) return;
                        setGroupLinkSaving(true);
                        try {
                          const targetName = cName || centerDetailsTarget.name;
                          const updated = { ...groupCenterLinks, [String(linkGroupId)]: targetName };
                          setGroupCenterLinks(updated);
                          try {
                            localStorage.setItem('mimi_group_center_links', JSON.stringify(updated));
                          } catch (e) {}
                          setLinkGroupId('');
                          setCenterDetailsTab('groups');
                        } finally {
                          setGroupLinkSaving(false);
                        }
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black py-2.5 text-xs cursor-pointer disabled:opacity-50"
                    >
                      {groupLinkSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : '🔗 ربط المجموعة'}
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 pb-5 pt-3 shrink-0 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  onClick={() => setCenterDetailsTarget(null)}
                  className="w-full rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-black py-2.5 text-sm cursor-pointer transition-colors"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================
          MODAL: حسابات (تسجيل دفعة من المدرس للسنتر)
          ======================================================== */}
      {paymentTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 no-print animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-150 dark:border-zinc-800">
              <div>
                <h4 className="text-base font-black text-zinc-900 dark:text-white">تسجيل حسابات السنتر</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  دفع المدرس للسنتر: <strong className="text-emerald-600 dark:text-emerald-400">{paymentTarget.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setPaymentTarget(null)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* تفاصيل المدرس والتاريخ والوقت التلقائي */}
              <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-600 dark:text-zinc-400">المدرس:</span>
                  <span className="font-black text-zinc-900 dark:text-white">{currentUser?.name || currentUser?.username || 'المعلم'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-600 dark:text-zinc-400">التاريخ والوقت:</span>
                  <span className="font-black text-blue-600 dark:text-blue-400" dir="ltr">
                    {new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })} • {new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 text-right pt-0.5">
                  ⚡ يتم تسجيل التاريخ والوقت تلقائياً في السجلات لحظة الحفظ
                </p>
              </div>

              <div>
                <label className="block text-xs font-black text-zinc-700 dark:text-zinc-300 mb-1.5">
                  المبلغ المدفوع (جنيه) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  autoFocus
                  value={quickPaymentAmount}
                  onChange={(e) => setQuickPaymentAmount(e.target.value)}
                  placeholder="أدخل المبلغ فقط (مثال: 500)"
                  min="1"
                  className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-3 px-4 text-base font-black text-zinc-900 dark:text-white outline-none focus:border-emerald-500 text-center"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleConfirmQuickPayment}
                disabled={paymentSaving || !quickPaymentAmount || Number(quickPaymentAmount) <= 0}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black py-2.5 text-xs cursor-pointer disabled:opacity-50"
              >
                {paymentSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : '💾 تأكيد وحفظ الدفعة'}
              </button>

              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-black text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: ADD EXAM
          ======================================================== */}
      {activeModal === 'addExam' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">إضافة امتحان جديد</h3>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddExam} className="p-6 space-y-4">
              {errorMsg && <div className="p-3 text-xs bg-rose-50 border border-rose-100 dark:bg-rose-950/30 dark:border-rose-950 text-rose-600 dark:text-rose-400 rounded-xl font-bold">{errorMsg}</div>}
              {successMsg && <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-950 text-emerald-600 dark:text-emerald-450 rounded-xl font-bold">{successMsg}</div>}

              <div>
                <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">اسم الامتحان</label>
                <input
                  type="text"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  placeholder="مثال: اختبار الجبر الأسبوعي الثالث"
                  className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  disabled={actionLoading}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">الصف المستهدف</label>
                  <select
                    value={examGrade}
                    onChange={(e) => {
                      setExamGrade(e.target.value as any);
                      setExamGroupId('');
                    }}
                    className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    disabled={actionLoading}
                  >
                    <option value="1">أولى إعدادي</option>
                    <option value="2">ثانية إعدادي</option>
                    <option value="3">ثالثة إعدادي</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">المجموعة</label>
                  <select
                    value={examGroupId}
                    onChange={(e) => setExamGroupId(e.target.value)}
                    className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    disabled={actionLoading}
                  >
                    <option value="">كل المجموعات</option>
                    {(groups || [])
                      .filter((g: any) => String(g.grade) === String(examGrade) && String(g.year) === String(year))
                      .map((g: any) => (
                        <option key={g.id} value={g.id}>{g.name} ({g.time})</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">الدرجة النهائية</label>
                  <input
                    type="number"
                    value={examMaxScore}
                    onChange={(e) => setExamMaxScore(e.target.value)}
                    placeholder="20"
                    className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    disabled={actionLoading}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">تاريخ الامتحان</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  disabled={actionLoading}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-zinc-150 dark:border-zinc-800 mt-6">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-2.5 cursor-pointer disabled:opacity-50 text-sm"
                >
                  {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'إنشاء الامتحان'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  disabled={actionLoading}
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-955 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 font-bold py-2.5 cursor-pointer text-sm"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: PREVIOUS EXAMS & GRADES
          ======================================================== */}
      {activeModal === 'previousExams' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
            
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50 shrink-0">
              <div>
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">رصد وتعديل درجات الطلاب</h3>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">اختر امتحاناً سابقاً لتسجيل أو تعديل درجات الطلاب المستهدفين</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {dbLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
              ) : exams.length === 0 ? (
                <div className="text-center py-12 text-zinc-400 text-sm">لا يوجد امتحانات مسجلة لهذا الترم حتى الآن</div>
              ) : (
                <>
                  {errorMsg && <div className="p-3 text-xs bg-rose-50 border border-rose-100 dark:bg-rose-950/30 dark:border-rose-950 text-rose-600 dark:text-rose-400 rounded-xl font-bold">{errorMsg}</div>}
                  {successMsg && <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-950 text-emerald-600 dark:text-emerald-450 rounded-xl font-bold">{successMsg}</div>}

                  <div>
                    <label className="block text-xs font-bold text-zinc-655 dark:text-zinc-350 mb-1.5">اختر الامتحان</label>
                    <select
                      value={selectedExamId || ''}
                      onChange={(e) => setSelectedExamId(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                    >
                      {exams.map(e => (
                        <option key={e.id} value={e.id}>{e.name} ({getGradeName(e.grade)}) - الدرجة الكلية: {e.maxScore}</option>
                      ))}
                    </select>
                  </div>

                  {/* Students score entry list */}
                  <div className="space-y-3 mt-6">
                    <h4 className="text-xs font-black text-zinc-650 dark:text-zinc-400 uppercase tracking-wider">كشف درجات الطلاب:</h4>
                    <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden bg-slate-50/30 dark:bg-zinc-950/30">
                      <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                        <thead className="bg-slate-50 dark:bg-zinc-900">
                          <tr>
                            <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">كود</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500">اسم الطالب</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500">الدرجة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                          {(() => {
                            const exam = exams.find(e => e.id === selectedExamId);
                            if (!exam) return null;
                            const targetStudents = students.filter(s => s.grade === exam.grade);
                            
                            if (targetStudents.length === 0) {
                              return (
                                <tr>
                                  <td colSpan={3} className="text-center py-6 text-xs text-zinc-400">لا يوجد طلاب مسجلين في هذا الصف الدراسي حالياً</td>
                                </tr>
                              );
                            }

                            return targetStudents.map(s => (
                              <tr key={s.id}>
                                <td className="px-4 py-3 text-xs text-zinc-500 font-bold">{s.id}</td>
                                <td className="px-4 py-3 text-sm font-bold text-zinc-800 dark:text-zinc-200">{s.name}</td>
                                <td className="px-4 py-2 text-center w-36">
                                  <div className="flex items-center justify-center gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      max={exam.maxScore}
                                      value={examScores[s.id] || ''}
                                      onChange={(e) => setExamScores(prev => ({ ...prev, [s.id]: e.target.value }))}
                                      placeholder="0"
                                      className="block w-20 text-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-1.5 px-2 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                    />
                                    <span className="text-xs text-zinc-450 dark:text-zinc-500 font-medium">/ {exam.maxScore}</span>
                                  </div>
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-6 border-t border-zinc-150 dark:border-zinc-800 flex gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSaveScores}
                disabled={actionLoading || exams.length === 0}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-3.5 cursor-pointer disabled:opacity-50 text-sm shadow-md"
              >
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'حفظ جميع الدرجات'}
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-955 text-zinc-700 dark:text-zinc-300 font-bold py-3.5 cursor-pointer text-sm"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: REPORTS AND STATISTICS (Includes Printable Sheets)
          ======================================================== */}
      {activeModal === 'reports' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:relative print:inset-auto print:bg-transparent print:p-0">
          <div className="w-full max-w-4xl rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh] print:max-h-none print:border-none print:shadow-none print:rounded-none">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50 shrink-0 no-print">
              <div>
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">تقارير الطلاب التفصيلية</h3>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">استعرض واطبع تقارير الحضور والغياب والدرجات وحالة المدفوعات والكتب</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content - Left Sidebar & Right Grid layout */}
            <div className="flex flex-1 overflow-hidden print:overflow-visible">
              
              {/* Left Selector (Reports menu) */}
              <div className="w-64 bg-slate-50/80 dark:bg-zinc-900/30 border-l border-zinc-200 dark:border-zinc-800 p-4 space-y-2 shrink-0 overflow-y-auto no-print">
                <h4 className="text-xs font-black text-zinc-450 dark:text-zinc-500 mb-3 px-2">اختر نوع التقرير</h4>
                
                {[
                  { id: 'absence', label: 'تقرير غياب الطلاب', icon: AlertTriangle },
                  { id: 'excuse', label: 'تقرير أذونات الغياب', icon: UserCheck },
                  { id: 'general', label: 'تقرير النسبة العامة للدرجات', icon: Award },
                  { id: 'monthly', label: 'تقرير دفع الاشتراكات الشهرية', icon: FileSpreadsheet },
                  { id: 'booklets', label: 'تقرير دفع مذكرات المنهج', icon: ClipboardList },
                  { id: 'daily', label: 'تقرير الحضور اليومي للمجموعات', icon: Calendar },
                  { id: 'homework', label: 'تقرير الواجبات', icon: ClipboardList }
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setActiveReport(r.id as any)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-xs font-bold rounded-xl transition-all cursor-pointer text-right ${
                      activeReport === r.id
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'text-zinc-650 hover:bg-slate-200 dark:text-zinc-400 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <r.icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>

              {/* Right Content Area (Parameters & Output Table) */}
              <div className="flex-1 flex flex-col overflow-y-auto p-6 print:p-0 print:overflow-visible">
                {dbLoading ? (
                  <div className="flex justify-center items-center py-24"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
                ) : !activeReport ? (
                  <div className="flex flex-col items-center justify-center py-24 text-zinc-455 text-center no-print">
                    <FileText className="h-12 w-12 text-zinc-300 dark:text-zinc-700 mb-4" />
                    <p className="font-extrabold text-base text-zinc-755 dark:text-zinc-300">لم يتم اختيار أي تقرير</p>
                    <p className="text-xs text-zinc-400 mt-1">الرجاء اختيار أحد التقارير من القائمة الجانبية لبدء العرض</p>
                  </div>
                ) : (
                  <>
                    {/* Report Parameters Panel */}
                    <div className="rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-955/40 p-4 mb-6 flex items-center justify-between no-print gap-4 flex-wrap">
                      <div className="flex items-center gap-4 flex-wrap">
                        {/* Global Grade and Group Filters */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">الصف الدراسي:</span>
                          <select
                            value={selectedReportGrade}
                            onChange={(e) => {
                              setSelectedReportGrade(e.target.value);
                              setSelectedReportGroup('all');
                            }}
                            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-700 dark:text-zinc-300"
                          >
                            <option value="all">كل الصفوف</option>
                            <option value="1">الصف الأول الإعدادي</option>
                            <option value="2">الصف الثاني الإعدادي</option>
                            <option value="3">الصف الثالث الإعدادي</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">المجموعة:</span>
                          <select
                            value={selectedReportGroup}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedReportGroup(val);
                              if (val !== 'all') {
                                const gObj = groups.find(g => String(g.id) === val);
                                if (gObj) {
                                  setSelectedReportGrade(String(gObj.grade));
                                  setSelectedReportTime(formatTimeTo24h(gObj.time));
                                }
                              }
                            }}
                            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-700 dark:text-zinc-300"
                          >
                            <option value="all">كل المجموعات</option>
                            {groups
                              .filter(g => selectedReportGrade === 'all' || String(g.grade) === selectedReportGrade)
                              .map(g => (
                                <option key={g.id} value={g.id}>{g.name} ({g.time})</option>
                              ))}
                          </select>
                        </div>
                        {activeReport === 'absence' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400 font-bold">عدد مرات الغياب:</span>
                            <span className="text-xs text-zinc-500 font-bold">من</span>
                            <input
                              type="number"
                              min={0}
                              value={absenceFrom}
                              onChange={(e) => setAbsenceFrom(Number(e.target.value))}
                              className="w-16 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                            <span className="text-xs text-zinc-500 font-bold">إلى</span>
                            <input
                              type="number"
                              min={0}
                              value={absenceTo}
                              onChange={(e) => setAbsenceTo(Number(e.target.value))}
                              className="w-16 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                          </div>
                        )}

                        {activeReport === 'excuse' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400 font-bold">عدد مرات الأذونات:</span>
                            <span className="text-xs text-zinc-500 font-bold">من</span>
                            <input
                              type="number"
                              min={0}
                              value={excuseFrom}
                              onChange={(e) => setExcuseFrom(Number(e.target.value))}
                              className="w-16 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                            <span className="text-xs text-zinc-500 font-bold">إلى</span>
                            <input
                              type="number"
                              min={0}
                              value={excuseTo}
                              onChange={(e) => setExcuseTo(Number(e.target.value))}
                              className="w-16 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                          </div>
                        )}

                        {activeReport === 'general' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400 font-bold">النسبة العامة (%):</span>
                            <span className="text-xs text-zinc-500 font-bold">من</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={generalFrom}
                              onChange={(e) => setGeneralFrom(Number(e.target.value))}
                              className="w-20 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                            <span className="text-xs text-zinc-500 font-bold">إلى</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={generalTo}
                              onChange={(e) => setGeneralTo(Number(e.target.value))}
                              className="w-20 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs text-center outline-none focus:border-blue-500 font-bold"
                            />
                          </div>
                        )}

                        {activeReport === 'monthly' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-650 dark:text-zinc-400 font-bold">اختر الشهر الدراسي:</span>
                            <select
                              value={selectedReportMonth}
                              onChange={(e) => setSelectedReportMonth(e.target.value)}
                              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold"
                            >
                              <option value="سبتمبر">سبتمبر</option>
                              <option value="أكتوبر">أكتوبر</option>
                              <option value="نوفمبر">نوفمبر</option>
                              <option value="ديسمبر">ديسمبر</option>
                              <option value="يناير">يناير</option>
                              <option value="فبراير">فبراير</option>
                              <option value="مارس">مارس</option>
                              <option value="أبريل">أبريل</option>
                              <option value="مايو">مايو</option>
                              <option value="يونيو">يونيو</option>
                              <option value="يوليو">يوليو</option>
                              <option value="أغسطس">أغسطس</option>
                            </select>
                          </div>
                        )}

                        {activeReport === 'booklets' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-650 dark:text-zinc-400 font-bold">اختر المذكرة:</span>
                            <select
                              value={selectedReportBooklet}
                              onChange={(e) => setSelectedReportBooklet(e.target.value)}
                              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-750 text-zinc-700 dark:text-zinc-300"
                            >
                              {allBookletNames.length === 0 ? (
                                <option value="">لا توجد مذكرات</option>
                              ) : (
                                allBookletNames.map(bName => (
                                  <option key={bName} value={bName}>{bName}</option>
                                ))
                              )}
                            </select>
                          </div>
                        )}

                        {activeReport === 'homework' && (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">اختيار الواجب:</span>
                              <select
                                value={selectedReportHomeworkId}
                                onChange={(e) => setSelectedReportHomeworkId(e.target.value)}
                                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-700 dark:text-zinc-300"
                              >
                                <option value="all">كل الواجبات</option>
                                {homeworks.map((hw: any) => (
                                  <option key={hw.id} value={hw.id}>{hw.title || hw.name || `واجب ${hw.id}`}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">بحث باسم الطالب:</span>
                              <input
                                type="text"
                                value={selectedReportStudentName}
                                onChange={(e) => setSelectedReportStudentName(e.target.value)}
                                placeholder="اسم الطالب"
                                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-700 dark:text-zinc-300"
                              />
                            </div>
                          </>
                        )}

                        {activeReport === 'daily' && (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">اختر التاريخ:</span>
                              <input
                                type="date"
                                value={selectedReportDate}
                                onChange={(e) => setSelectedReportDate(e.target.value)}
                                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-655 dark:text-zinc-400">الساعة:</span>
                              <input
                                type="time"
                                value={selectedReportTime}
                                onChange={(e) => setSelectedReportTime(e.target.value)}
                                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500 font-bold text-zinc-700 dark:text-zinc-300"
                              />
                            </div>
                          </>
                        )}
                      </div>

                      <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-2 px-3 text-xs hover:bg-blue-700 cursor-pointer shadow-sm"
                      >
                        <Printer className="h-4 w-4" />
                        <span>طباعة التقرير</span>
                      </button>
                    </div>

                    <div className="printable-report-area flex-1 flex flex-col">
                      {/* Report Output Header (Only visible in Print or as preview) */}
                      <div className="text-center mb-8 border-b-2 border-zinc-800 pb-4 hidden print:block">
                      <h2 className="text-3xl font-extrabold text-zinc-900">YA EDU</h2>
                      <p className="text-sm text-zinc-555 mt-1">
                        السنة الدراسية: {year} | الفصل الدراسي: {term === '1' ? 'الأول' : 'الثاني'}
                        {selectedReportGrade !== 'all' && ` | الصف: ${getGradeName(Number(selectedReportGrade))}`}
                        {selectedReportGroup !== 'all' && (() => {
                          const gObj = groups.find(g => String(g.id) === selectedReportGroup);
                          return gObj ? ` | المجموعة: ${gObj.name} (${gObj.time})` : '';
                        })()}
                      </p>
                      <h3 className="text-xl font-bold text-zinc-850 mt-4 underline decoration-2 underline-offset-4">
                        {activeReport === 'absence' && `تقرير غياب الطلاب (الذين لديهم غياب من ${absenceFrom} إلى ${absenceTo} محاضرة)`}
                        {activeReport === 'excuse' && `تقرير أذونات الطلاب (الذين لديهم أذونات من ${excuseFrom} إلى ${excuseTo} إذن)`}
                        {activeReport === 'general' && `تقرير كشف الترتيب والنسبة العامة للطلاب (بنسبة من ${generalFrom}% إلى ${generalTo}%)`}
                        {activeReport === 'monthly' && `تقرير دفع الاشتراكات لشهر: ${selectedReportMonth}`}
                        {activeReport === 'booklets' && 'تقرير موقف دفع وتوزيع المذكرات والكتب'}
                        {activeReport === 'daily' && (() => {
                          const gObj = groups.find(g => String(g.id) === selectedReportGroup);
                          const gName = gObj ? `المجموعة: ${gObj.name} (${gObj.time})` : 'كل المجموعات';
                          return `كشف الحضور اليومي للمحاضرة بتاريخ: ${selectedReportDate} (${gName} - ${selectedReportGrade === 'all' ? 'كل الصفوف' : getGradeName(Number(selectedReportGrade))})`;
                        })()}
                        {activeReport === 'homework' && 'تقرير الواجبات'}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-2 text-left">تاريخ استخراج التقرير: {new Date().toLocaleDateString('ar-EG')}</p>
                    </div>

                    {/* Report Data Table */}
                    {activeReport === 'monthly' || activeReport === 'booklets' ? (
                      <div className="space-y-8 print:space-y-6">
                        {/* Summary Counts */}
                        <div className="flex gap-4 no-print flex-wrap">
                          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 rounded-xl border border-emerald-100 dark:border-emerald-900/20 font-bold text-xs">
                            عدد الذين دفعوا: {reportData.filter((r: any) => r.status === 'paid').length} طالب
                          </div>
                          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-455 rounded-xl border border-rose-100 dark:border-rose-900/20 font-bold text-xs">
                            عدد الذين لم يدفعوا: {reportData.filter((r: any) => r.status !== 'paid').length} طالب
                          </div>
                        </div>

                        {/* Paid Students Table */}
                        <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-955 print:border-zinc-300">
                          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between">
                            <h4 className="text-sm font-black text-emerald-700 dark:text-emerald-450">الطلاب الذين دفعوا</h4>
                            <span className="text-xs font-bold text-emerald-600">العدد: {reportData.filter((r: any) => r.status === 'paid').length}</span>
                          </div>
                          <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                            <thead className="bg-slate-50 dark:bg-zinc-900 print:bg-slate-100">
                              <tr>
                                <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">كود</th>
                                <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">الاسم</th>
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الصف الدراسي</th>
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850 print:divide-zinc-200">
                              {reportData.filter((r: any) => r.status === 'paid').length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="text-center py-6 text-xs text-zinc-400">لا يوجد طلاب دفعوا حتى الآن</td>
                                </tr>
                              ) : (
                                reportData.filter((r: any) => r.status === 'paid').map((row: any) => (
                                  <tr key={row.id}>
                                    <td className="px-4 py-2.5 text-xs font-bold text-zinc-500">{row.id}</td>
                                    <td className="px-4 py-2.5 text-sm font-extrabold text-black dark:text-black print:text-black">{row.name}</td>
                                    <td className="px-4 py-2.5 text-xs text-center text-zinc-500">{getGradeName(row.grade)}</td>
                                    <td className="px-4 py-2.5 text-xs text-center">
                                      <span className={`inline-block px-2.5 py-0.5 rounded-full ${row.confirmed ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30' : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'}`}>
                                        تم الدفع {row.confirmed ? '(مستلم)' : '(قيد التسليم)'}
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Unpaid Students Table */}
                        <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-955 print:border-zinc-300">
                          <div className="bg-rose-50/50 dark:bg-rose-950/20 px-4 py-3 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between">
                            <h4 className="text-sm font-black text-rose-700 dark:text-rose-455">الطلاب الذين لم يدفعوا</h4>
                            <span className="text-xs font-bold text-rose-600">العدد: {reportData.filter((r: any) => r.status !== 'paid').length}</span>
                          </div>
                          <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                            <thead className="bg-slate-50 dark:bg-zinc-900 print:bg-slate-100">
                              <tr>
                                <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">كود</th>
                                <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">الاسم</th>
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الصف الدراسي</th>
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850 print:divide-zinc-200">
                              {reportData.filter((r: any) => r.status !== 'paid').length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="text-center py-6 text-xs text-zinc-400">لا يوجد طلاب لم يدفعوا</td>
                                </tr>
                              ) : (
                                reportData.filter((r: any) => r.status !== 'paid').map((row: any) => (
                                  <tr key={row.id}>
                                    <td className="px-4 py-2.5 text-xs font-bold text-zinc-500">{row.id}</td>
                                    <td className="px-4 py-2.5 text-sm font-extrabold text-black dark:text-black print:text-black">{row.name}</td>
                                    <td className="px-4 py-2.5 text-xs text-center text-zinc-500">{getGradeName(row.grade)}</td>
                                    <td className="px-4 py-2.5 text-xs text-center">
                                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30">
                                        لم يتم الدفع
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-955 print:border-zinc-300">
                        <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                          <thead className="bg-slate-50 dark:bg-zinc-900 print:bg-slate-100">
                            <tr>
                              <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">كود</th>
                              <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">الاسم</th>
                              <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الصف الدراسي</th>
                              
                              {/* Dynamic column based on report type */}
                              {activeReport === 'absence' && (
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عدد مرات الغياب</th>
                              )}
                              {activeReport === 'excuse' && (
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عدد مرات الأذونات</th>
                              )}
                              {activeReport === 'general' && (
                                <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">النسبة العامة</th>
                              )}
                              {activeReport === 'daily' && (
                                <>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الحالة</th>
                                  <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">الملاحظات</th>
                                </>
                              )}
                              {activeReport === 'homework' && (
                                <>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عدد التسليمات</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عدد المحلولة</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عدد غير المحلولة</th>
                                  <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">تفاصيل الحل</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">عرض</th>
                                </>
                              )}

                              {activeReport !== 'daily' && activeReport !== 'homework' && (
                                <>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">تليفون الطالب</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">تليفون ولي الأمر</th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850 print:divide-zinc-200">
                            {reportData.length === 0 ? (
                              <tr>
                                <td colSpan={activeReport === 'daily' ? 5 : activeReport === 'homework' ? 7 : 6} className="text-center py-6 text-xs text-zinc-400">لا توجد بيانات لعرضها</td>
                              </tr>
                            ) : (
                              reportData.map((row: any) => (
                                <tr key={row.id}>
                                  <td className="px-4 py-2.5 text-xs font-bold text-zinc-500">{row.id}</td>
                                  <td className="px-4 py-2.5 text-sm font-extrabold text-black dark:text-black print:text-black">{row.name}</td>
                                  <td className="px-4 py-2.5 text-xs text-center text-zinc-500">{getGradeName(row.grade)}</td>
                                  
                                  {/* Dynamic cells */}
                                  {activeReport === 'absence' && (
                                    <td className="px-4 py-2.5 text-sm font-bold text-center text-rose-600 dark:text-rose-450">{row.val} محاضرات</td>
                                  )}
                                  {activeReport === 'excuse' && (
                                    <td className="px-4 py-2.5 text-sm font-bold text-center text-amber-600 dark:text-amber-400">{row.val} أذونات</td>
                                  )}
                                  {activeReport === 'general' && (
                                    <td className="px-4 py-2.5 text-sm font-bold text-center text-blue-600 dark:text-blue-400">{Number(row.val).toFixed(1)}%</td>
                                  )}
                                  {activeReport === 'daily' && (
                                    <>
                                      <td className="px-4 py-2.5 text-xs text-center">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full ${
                                          row.status === 'present' || row.status === 'حاضر'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30'
                                            : row.status === 'absent' || row.status.includes('غائب')
                                            ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-455 border border-rose-100 dark:border-rose-900/30'
                                            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                                        }`}>
                                          {row.status === 'present' ? 'حاضر' : row.status === 'absent' ? 'غائب' : row.status === 'excused' ? 'إذن' : row.status}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2.5 text-xs text-right text-zinc-650 dark:text-zinc-450 max-w-[200px] truncate">{row.notes || '-'}</td>
                                    </>
                                  )}
                                  {activeReport === 'homework' && (
                                    <>
                                      <td className="px-4 py-2.5 text-xs text-center font-black text-zinc-700 dark:text-zinc-250">{row.val}</td>
                                      <td className="px-4 py-2.5 text-xs text-center font-black text-emerald-600 dark:text-emerald-450">{row.solved}</td>
                                      <td className="px-4 py-2.5 text-xs text-center font-black text-rose-600 dark:text-rose-455">{row.unsolved}</td>
                                      <td className="px-4 py-3 text-xs text-right whitespace-normal">
                                         <div className="space-y-1.5 min-w-[280px]">
                                           <div className="flex items-center gap-1.5 flex-wrap">
                                             <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                               row.mode === 'question'
                                                 ? 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                                                 : 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                                             }`}>
                                               {row.mode === 'question' ? '📝 امتحان إلكتروني' : '📎 تسليم ملف/صورة'}
                                             </span>
                                             {row.mode === 'question' && row.questionSummary && (
                                               <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black">
                                                 ✓ {row.questionSummary.correct} صح · ✗ {row.questionSummary.wrong} غلط
                                               </span>
                                             )}
                                           </div>
                                           <div className="text-[11px] leading-relaxed">
                                             <span className="font-black text-emerald-700 dark:text-emerald-400">حلوا ({row.solved}): </span>
                                             <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                               {row.solvedStudents && row.solvedStudents.length > 0 ? row.solvedStudents.join('، ') : 'لا يوجد'}
                                             </span>
                                           </div>
                                           {row.unsolvedStudents && row.unsolvedStudents.length > 0 && (
                                             <div className="text-[11px] leading-relaxed">
                                               <span className="font-black text-rose-700 dark:text-rose-400">لم يحلوا ({row.unsolved}): </span>
                                               <span className="font-medium text-zinc-600 dark:text-zinc-400">
                                                 {row.unsolvedStudents.join('، ')}
                                               </span>
                                             </div>
                                           )}
                                         </div>
                                       </td>
                                      <td className="px-4 py-2.5 text-xs text-center">
                                        <button
                                          type="button"
                                          onClick={() => setHomeworkDetailsHomeworkId(String(row.id))}
                                          className="rounded-lg bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 font-black text-[11px] hover:bg-blue-100 cursor-pointer"
                                        >
                                          عرض
                                        </button>
                                      </td>
                                    </>
                                  )}

                                  {activeReport !== 'daily' && activeReport !== 'homework' && (
                                    <>
                                      <td className="px-4 py-2.5 text-xs text-center text-zinc-600 dark:text-zinc-450">{row.phone || '-'}</td>
                                      <td className="px-4 py-2.5 text-xs text-center text-zinc-600 dark:text-zinc-450">{row.parentPhone || '-'}</td>
                                    </>
                                  )}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {homeworkDetailsHomeworkId && activeReport === 'homework' && (() => {
                      const currentHw = homeworks.find((hw: any) => String(hw.id) === String(homeworkDetailsHomeworkId));
                      const hwQuestions = currentHw ? parseHomeworkQuestions(currentHw) : [];
                      const questionCount = currentHw?.mode === 'question' ? hwQuestions.length : 1;
                      const submissionsForHw = homeworkSubmissions.filter((sub: any) => String(sub.homeworkId) === String(homeworkDetailsHomeworkId));
                      const filteredSubmissions = activeSubmissionStudentId === 'all'
                        ? submissionsForHw
                        : submissionsForHw.filter((sub: any) => String(sub.studentId) === activeSubmissionStudentId);

                      return (
                        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 print:relative print:inset-auto print:bg-transparent print:p-0">
                          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                            
                            {/* Modal Header */}
                            <div className="p-5 sm:p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-gradient-to-r from-slate-50 via-blue-50/30 to-slate-50 dark:from-zinc-900 dark:via-zinc-850 dark:to-zinc-900 shrink-0">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-2xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                                  <ClipboardList className="h-5 w-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="text-lg font-black text-zinc-900 dark:text-white">نافذة تقييم الواجب التفصيلية</h3>
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/40">
                                      {submissionsForHw.length} تسليم
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
                                    {currentHw?.title || 'تفاصيل الواجب'} · {currentHw?.mode === 'question' ? 'امتحان إلكتروني' : 'رفع ملف أو صورة'}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setHomeworkDetailsHomeworkId(null);
                                  setActiveSubmissionStudentId('all');
                                }}
                                className="rounded-xl p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                              >
                                <X className="h-5 w-5" />
                              </button>
                            </div>

                            {/* Submissions Filter by Student (if multiple) */}
                            {submissionsForHw.length > 1 && (
                              <div className="px-6 py-2.5 border-b border-zinc-150 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 flex items-center gap-2 overflow-x-auto shrink-0 text-xs">
                                <span className="text-zinc-500 font-bold shrink-0 ml-1">تصفية حسب الطالب:</span>
                                <button
                                  type="button"
                                  onClick={() => setActiveSubmissionStudentId('all')}
                                  className={`px-3 py-1.5 rounded-xl font-black transition-all cursor-pointer ${
                                    activeSubmissionStudentId === 'all'
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                                  }`}
                                >
                                  كل الطلاب ({submissionsForHw.length})
                                </button>
                                {submissionsForHw.map((sub: any) => {
                                  const pStudent = students.find((s: any) => String(s.id) === String(sub.studentId));
                                  const sName = sub.studentName || pStudent?.name || `طالب ${sub.studentId}`;
                                  const isSelected = activeSubmissionStudentId === String(sub.studentId);
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => setActiveSubmissionStudentId(String(sub.studentId))}
                                      className={`px-3 py-1.5 rounded-xl font-black whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                                        isSelected
                                          ? 'bg-blue-600 text-white shadow-sm'
                                          : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                                      }`}
                                    >
                                      <span>{sName}</span>
                                      <span className={`w-2 h-2 rounded-full ${
                                        sub.status === 'correct' ? 'bg-emerald-400' :
                                        sub.status === 'wrong' ? 'bg-rose-400' :
                                        sub.status === 'reviewed' ? 'bg-blue-400' : 'bg-amber-400'
                                      }`} />
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* Modal Body: Submissions list */}
                            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                              {filteredSubmissions.length === 0 ? (
                                <div className="text-center py-12 text-zinc-400 dark:text-zinc-500">
                                  <ClipboardList className="h-10 w-10 mx-auto mb-2 text-zinc-300 dark:text-zinc-700" />
                                  <p className="text-sm font-black text-zinc-600 dark:text-zinc-300">لا يوجد تسليمات مسجلة لهذا الواجب حتى الآن</p>
                                </div>
                              ) : (
                                filteredSubmissions.map((sub: any) => {
                                  const pStudent = students.find((s: any) => String(s.id) === String(sub.studentId));
                                  const sName = sub.studentName || pStudent?.name || `طالب ${sub.studentId}`;
                                  const questionSummary = currentHw?.mode === 'question'
                                    ? summarizeQuestionHomework(currentHw, sub)
                                    : { correct: 0, wrong: 0, total: 0 };
                                  const isExpanded = expandedReviewIds[sub.id] !== false;

                                  return (
                                    <div key={sub.id} className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 sm:p-6 shadow-sm space-y-5">
                                      
                                      {/* TOP HEADER: 1. اسم الطالب & 2. اسم الواجب */}
                                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-150 dark:border-zinc-850">
                                        {/* 1. اسم الطالب */}
                                        <div className="flex items-center gap-3">
                                          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-base shadow-md shadow-blue-500/10 shrink-0">
                                            {sName.charAt(0) || 'ط'}
                                          </div>
                                          <div>
                                            <div className="text-[11px] font-black text-blue-600 dark:text-blue-400">اسم الطالب</div>
                                            <div className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
                                              <span>{sName}</span>
                                              {pStudent?.grade && (
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                                                  {getGradeName(pStudent.grade)}
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-[11px] font-bold text-zinc-400 flex items-center gap-3 mt-0.5">
                                              <span>كود الطالب: {sub.studentId}</span>
                                              {pStudent?.phone && <span>هاتف: {pStudent.phone}</span>}
                                            </div>
                                          </div>
                                        </div>

                                        {/* 2. اسم الواجب */}
                                         <div className="bg-slate-50 dark:bg-zinc-900/60 rounded-2xl p-3.5 border border-zinc-150 dark:border-zinc-800 min-w-[240px] max-w-md">
                                           <div className="text-[11px] font-black text-zinc-450 dark:text-zinc-500">اسم الواجب</div>
                                           <div className="text-sm font-extrabold text-zinc-800 dark:text-zinc-200 mt-0.5">
                                             {currentHw?.title || currentHw?.name || 'واجب دراسي'}
                                           </div>
                                           <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5 flex-wrap">
                                             <span className="inline-block w-2 h-2 rounded-full bg-blue-500"></span>
                                             <span>النوع: {currentHw?.mode === 'question' ? 'امتحان إلكتروني' : 'رفع ملف أو صورة'}</span>
                                           </div>
                                           {currentHw?.description && (
                                             <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 whitespace-pre-wrap break-words leading-relaxed">
                                               <span className="font-black text-zinc-500 block mb-0.5 text-[10px]">تعليمات / وصف الواجب:</span>
                                               {currentHw.description}
                                             </div>
                                           )}
                                           {currentHw?.fileUrl && (
                                             <div className="mt-2 flex items-center justify-between gap-2 bg-blue-50/70 dark:bg-blue-950/40 p-2 rounded-xl border border-blue-200 dark:border-blue-900/40 text-xs">
                                               <span className="font-bold text-blue-900 dark:text-blue-300 text-[11px]">ملف الأسئلة من الأستاذ:</span>
                                               <a
                                                 href={currentHw.fileUrl}
                                                 target="_blank"
                                                 rel="noreferrer"
                                                 className="inline-flex items-center gap-1 font-black text-blue-600 hover:text-blue-700 text-[11px]"
                                               >
                                                 <span>عرض الملف</span>
                                                 <ExternalLink className="h-3 w-3" />
                                               </a>
                                             </div>
                                           )}
                                         </div>
                                       </div>

                                       {/* STATS ROW: 3. عدد الأسئلة & 4. صح/غلط */}
                                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                                        {/* 3. عدد الأسئلة */}
                                        <div className="rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/40 p-3.5 flex items-center justify-between">
                                          <div>
                                            <span className="block text-[11px] font-black text-zinc-450 dark:text-zinc-500">عدد الأسئلة</span>
                                            <span className="text-base font-black text-zinc-800 dark:text-zinc-100">
                                              {currentHw?.mode === 'question' ? `${questionCount} سؤال` : 'واجب تطبيقي'}
                                            </span>
                                          </div>
                                          <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                                            <FileText className="h-4.5 w-4.5" />
                                          </div>
                                        </div>

                                        {/* 4. صح/غلط */}
                                        <div className="rounded-2xl border border-zinc-150 dark:border-zinc-850 bg-slate-50/60 dark:bg-zinc-900/40 p-3.5 flex items-center justify-between sm:col-span-2">
                                          <div className="flex-1">
                                            <span className="block text-[11px] font-black text-zinc-450 dark:text-zinc-500 mb-1">التقييم (صح / غلط)</span>
                                            {currentHw?.mode === 'question' ? (
                                              <div className="flex items-center gap-3 flex-wrap">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-350 text-xs font-black">
                                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                                  <span>صح: {questionSummary.correct}</span>
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-350 text-xs font-black">
                                                  <X className="h-3.5 w-3.5 text-rose-600" />
                                                  <span>غلط: {questionSummary.wrong}</span>
                                                </span>
                                                {questionCount > 0 && (
                                                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                                                    النسبة: {Math.round((questionSummary.correct / questionCount) * 100)}%
                                                  </span>
                                                )}
                                              </div>
                                            ) : (
                                              <div className="flex items-center gap-2">
                                                <span className={`px-3 py-1 rounded-xl text-xs font-black border ${
                                                  sub.status === 'correct' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40' :
                                                  sub.status === 'wrong' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/40' :
                                                  sub.status === 'reviewed' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900/40' :
                                                  'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/40'
                                                }`}>
                                                  الحالة: {
                                                    sub.status === 'correct' ? 'صح / معتمد' :
                                                    sub.status === 'wrong' ? 'غلط / بحاجة لتعديل' :
                                                    sub.status === 'reviewed' ? 'تمت المراجعة' : 'قيد الانتظار'
                                                  }
                                                </span>
                                                {sub.score !== null && sub.score !== undefined && (
                                                  <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">
                                                    الدرجة: {sub.score}
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* 5. ملف/صورة أو حل كتابي */}
                                       <div className="rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/30 p-4 space-y-3">
                                         <div className="text-xs font-black text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                                           <div className="flex items-center gap-2">
                                             <FileText className="h-4 w-4 text-blue-600" />
                                             <span>ملف / صورة الواجب المرفق أو الإجابة التحريرية</span>
                                           </div>
                                           {sub.answerText && (
                                             <button
                                               type="button"
                                               onClick={() => {
                                                 navigator.clipboard.writeText(sub.answerText);
                                                 setCopiedTextId(sub.id);
                                                 setTimeout(() => setCopiedTextId(null), 2000);
                                               }}
                                               className="inline-flex items-center gap-1 text-[11px] font-black text-blue-600 hover:text-blue-700 cursor-pointer bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-900/40 transition-colors"
                                             >
                                               {copiedTextId === sub.id ? (
                                                 <>
                                                   <Check className="h-3 w-3 text-emerald-600" />
                                                   <span className="text-emerald-600">تم النسخ ✓</span>
                                                 </>
                                               ) : (
                                                 <>
                                                   <Copy className="h-3 w-3" />
                                                   <span>نسخ نص الإجابة</span>
                                                 </>
                                               )}
                                             </button>
                                           )}
                                         </div>

                                         <div className="space-y-3">
                                           {/* 1. File Attachment (if uploaded) */}
                                           {sub.fileUrl && (
                                             <div>
                                               {/\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(sub.fileUrl) ? (
                                                 <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                                                   <a href={sub.fileUrl} target="_blank" rel="noreferrer" className="block shrink-0 group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 max-h-40 max-w-[220px]">
                                                     <img
                                                       src={sub.fileUrl}
                                                       alt="صورة حل الواجب"
                                                       className="max-h-40 object-cover rounded-xl transition-transform group-hover:scale-105"
                                                     />
                                                     <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-black">
                                                       تكبير الصورة ↗
                                                     </div>
                                                   </a>
                                                   <div className="space-y-2">
                                                     <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 block">
                                                       قام الطالب برفع صورة للواجب
                                                     </span>
                                                     <div className="flex items-center gap-2 flex-wrap">
                                                       <a
                                                         href={sub.fileUrl}
                                                         target="_blank"
                                                         rel="noreferrer"
                                                         className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 text-xs font-black transition-colors shadow-sm"
                                                       >
                                                         <span>فتح الصورة بالحجم الكامل</span>
                                                         <ExternalLink className="h-3.5 w-3.5" />
                                                       </a>
                                                     </div>
                                                   </div>
                                                 </div>
                                               ) : (
                                                 <div className="flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                                                   <div className="flex items-center gap-3">
                                                     <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-black text-xs">
                                                       PDF
                                                     </div>
                                                     <div>
                                                       <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 block">ملف واجب مرفق من الطالب</span>
                                                       <span className="text-[11px] text-zinc-400">انقر لفتح واستعراض ملف الحل</span>
                                                     </div>
                                                   </div>
                                                   <a
                                                     href={sub.fileUrl}
                                                     target="_blank"
                                                     rel="noreferrer"
                                                     className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 text-xs font-black transition-colors"
                                                   >
                                                     <span>فتح الملف</span>
                                                     <ExternalLink className="h-3.5 w-3.5" />
                                                   </a>
                                                 </div>
                                               )}
                                             </div>
                                           )}

                                           {/* 2. Written Student Text (shown even if fileUrl is also present!) */}
                                           {sub.answerText && (
                                             <div className="rounded-xl bg-white dark:bg-zinc-900 p-4 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-2">
                                               <div className="flex items-center justify-between text-[11px] font-black text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-850 pb-2">
                                                 <span>ورقة إجابة الطالب المكتوبة</span>
                                                 <span>{sub.answerText.length} حرف</span>
                                               </div>
                                               <p className="whitespace-pre-wrap text-xs font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed bg-slate-50/60 dark:bg-zinc-950/40 p-3.5 rounded-lg border border-zinc-150 dark:border-zinc-850 break-words">
                                                 {sub.answerText}
                                               </p>
                                             </div>
                                           )}

                                           {/* 3. Empty state */}
                                           {!sub.fileUrl && !sub.answerText && (
                                             <div className="text-xs font-bold text-zinc-400 py-1">
                                               لم يقم الطالب برفع ملف أو صورة أو كتابة نص إجابة
                                             </div>
                                           )}
                                         </div>
                                       </div>

                                       {/* 6. تفصيل الحل ومراجعة الأستاذ */}
                                       <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 p-4 sm:p-5 space-y-4">
                                         
                                         {/* Section Header with status and expand toggle */}
                                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                                           <div className="flex items-center gap-2.5">
                                             <div className="h-9 w-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                                               <Award className="h-4.5 w-4.5" />
                                             </div>
                                             <div>
                                               <div className="text-sm font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                                                 <span>تفصيل الحل ومراجعة الأستاذ</span>
                                                 {currentHw?.mode === 'question' && (
                                                   <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/40">
                                                     {hwQuestions.length} أسئلة
                                                   </span>
                                                 )}
                                               </div>
                                               <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                                 {currentHw?.mode === 'question'
                                                   ? 'استعراض كل سؤال وخياراته بالتفصيل ومقارنة اختيار الطالب بالنموذج الصحيح'
                                                   : 'مراجعة الحل المرفق وتسجيل ملاحظات الأستاذ'}
                                               </p>
                                             </div>
                                           </div>

                                           {currentHw?.mode === 'question' && (
                                             <button
                                               type="button"
                                               onClick={() => setExpandedReviewIds(prev => ({ ...prev, [sub.id]: !isExpanded }))}
                                               className="self-start sm:self-auto text-xs font-black text-blue-600 hover:text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900/50 cursor-pointer flex items-center gap-1.5 transition-colors"
                                             >
                                               <Eye className="h-3.5 w-3.5" />
                                               <span>{isExpanded ? 'طي تفاصيل الأسئلة' : 'عرض تفاصيل حل الطالب للأسئلة'}</span>
                                             </button>
                                           )}
                                         </div>

                                         {currentHw?.mode === 'question' ? (
                                           <div>
                                             {isExpanded ? (
                                               <div className="space-y-4">
                                                 {(() => {
                                                   const answers = parseSubmissionAnswers(sub);
                                                   const questionItems = hwQuestions.map((q: any, qIdx: number) => {
                                                     const choices = Array.isArray(q.choices) ? q.choices : [];
                                                     const rawVal = answers[String(qIdx)] !== undefined ? answers[String(qIdx)] : answers[qIdx];
                                                     const correctChoiceText = choices[Number(q.correctIndex)] || '';
                                                     const studentChoiceText = getStudentChoiceDisplay(q, rawVal);
                                                     const isCorrect = (studentChoiceText === correctChoiceText || String(rawVal) === String(q.correctIndex)) && rawVal !== '' && rawVal !== undefined;
                                                     const isUnanswered = rawVal === undefined || rawVal === '' || rawVal === null;

                                                     return {
                                                       q,
                                                       qIdx,
                                                       choices,
                                                       rawVal,
                                                       correctChoiceText,
                                                       studentChoiceText,
                                                       isCorrect,
                                                       isUnanswered
                                                     };
                                                   });

                                                   const totalCount = questionItems.length;
                                                   const correctCount = questionItems.filter((i: any) => i.isCorrect).length;
                                                   const wrongCount = questionItems.filter((i: any) => !i.isCorrect && !i.isUnanswered).length;
                                                   const unansweredCount = questionItems.filter((i: any) => i.isUnanswered).length;
                                                   const successRate = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

                                                   const filteredQuestions = questionItems.filter((item: any) => {
                                                     if (reviewQuestionFilter === 'wrong') return !item.isCorrect;
                                                     if (reviewQuestionFilter === 'correct') return item.isCorrect;
                                                     return true;
                                                   });

                                                   const choiceLetters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

                                                   return (
                                                     <>
                                                       {/* Quick Summary Strip & Performance Meter */}
                                                       <div className="bg-white dark:bg-zinc-950 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
                                                         <div className="flex items-center justify-between flex-wrap gap-2">
                                                           <div className="flex items-center gap-2 flex-wrap text-xs font-black">
                                                             <span className="text-zinc-600 dark:text-zinc-400">ملخص النتيجة:</span>
                                                             <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40">
                                                               <CheckCircle2 className="h-3.5 w-3.5" />
                                                               <span>{correctCount} إجابة صحيحة</span>
                                                             </span>
                                                             <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40">
                                                               <X className="h-3.5 w-3.5" />
                                                               <span>{wrongCount} إجابة خاطئة</span>
                                                             </span>
                                                             {unansweredCount > 0 && (
                                                               <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                                                                 <span>{unansweredCount} لم يُجب</span>
                                                               </span>
                                                             )}
                                                           </div>

                                                           <div className="text-xs font-black text-zinc-700 dark:text-zinc-300">
                                                             نسبة النجاح:{' '}
                                                             <span className={`text-sm font-extrabold ${successRate >= 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                               {successRate}%
                                                             </span>
                                                           </div>
                                                         </div>

                                                         {/* Dual color progress bar */}
                                                         <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden flex">
                                                           <div
                                                             style={{ width: `${totalCount > 0 ? (correctCount / totalCount) * 100 : 0}%` }}
                                                             className="bg-emerald-500 transition-all duration-300"
                                                             title={`صحيح: ${correctCount}`}
                                                           />
                                                           <div
                                                             style={{ width: `${totalCount > 0 ? (wrongCount / totalCount) * 100 : 0}%` }}
                                                             className="bg-rose-500 transition-all duration-300"
                                                             title={`خاطئ: ${wrongCount}`}
                                                           />
                                                         </div>

                                                         {/* Quick Question Navigation Buttons */}
                                                         <div className="pt-2 border-t border-zinc-150 dark:border-zinc-850 flex items-center gap-1.5 flex-wrap">
                                                           <span className="text-[11px] font-bold text-zinc-400 ml-1">التنقل السريع للأسئلة:</span>
                                                           {questionItems.map((item: any) => (
                                                             <button
                                                               key={item.qIdx}
                                                               type="button"
                                                               onClick={() => {
                                                                 const el = document.getElementById(`hw-q-${sub.id}-${item.qIdx}`);
                                                                 if (el) {
                                                                   el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                                   el.classList.add('ring-2', 'ring-blue-500');
                                                                   setTimeout(() => el.classList.remove('ring-2', 'ring-blue-500'), 1500);
                                                                 }
                                                               }}
                                                               className={`h-7 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                                                                 item.isUnanswered
                                                                   ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'
                                                                   : item.isCorrect
                                                                     ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200'
                                                                     : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 hover:bg-rose-200'
                                                               }`}
                                                             >
                                                               <span>س{item.qIdx + 1}</span>
                                                               <span>{item.isUnanswered ? '—' : item.isCorrect ? '✓' : '✗'}</span>
                                                             </button>
                                                           ))}
                                                         </div>
                                                       </div>

                                                       {/* Filter Tabs for Questions */}
                                                       <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                                                         <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                                                           <button
                                                             type="button"
                                                             onClick={() => setReviewQuestionFilter('all')}
                                                             className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                                               reviewQuestionFilter === 'all'
                                                                 ? 'bg-blue-600 text-white shadow-sm'
                                                                 : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                                             }`}
                                                           >
                                                             جميع الأسئلة ({totalCount})
                                                           </button>
                                                           <button
                                                             type="button"
                                                             onClick={() => setReviewQuestionFilter('wrong')}
                                                             className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                                                               reviewQuestionFilter === 'wrong'
                                                                 ? 'bg-rose-600 text-white shadow-sm'
                                                                 : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                                             }`}
                                                           >
                                                             <span>الأخطاء فقط</span>
                                                             <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                                               reviewQuestionFilter === 'wrong'
                                                                 ? 'bg-rose-700 text-white'
                                                                 : 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200'
                                                             }`}>
                                                               {wrongCount + unansweredCount}
                                                             </span>
                                                           </button>
                                                           <button
                                                             type="button"
                                                             onClick={() => setReviewQuestionFilter('correct')}
                                                             className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                                                               reviewQuestionFilter === 'correct'
                                                                 ? 'bg-emerald-600 text-white shadow-sm'
                                                                 : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                                                             }`}
                                                           >
                                                             <span>الإجابات الصحيحة</span>
                                                             <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                                               reviewQuestionFilter === 'correct'
                                                                 ? 'bg-emerald-700 text-white'
                                                                 : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                                                             }`}>
                                                               {correctCount}
                                                             </span>
                                                           </button>
                                                         </div>

                                                         <span className="text-[11px] font-bold text-zinc-400">
                                                           {reviewQuestionFilter === 'wrong' ? 'عرض الأسئلة الخاطئة لمعرفة نقاط الضعف وتصحيحها' :
                                                            reviewQuestionFilter === 'correct' ? 'عرض الأسئلة التي أجابها الطالب بشكل صحيح' : 'عرض كافة تفاصيل الأسئلة والخيارات'}
                                                         </span>
                                                       </div>

                                                       {/* Empty filter message */}
                                                       {filteredQuestions.length === 0 && (
                                                         <div className="text-center py-8 bg-white dark:bg-zinc-950 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 space-y-2">
                                                           <div className="h-10 w-10 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-lg">
                                                             ✓
                                                           </div>
                                                           <div className="text-sm font-black text-zinc-800 dark:text-zinc-200">
                                                             {reviewQuestionFilter === 'wrong'
                                                               ? '🎉 إنجاز رائع! الطالب لم يرتكب أي أخطاء في هذا الواجب'
                                                               : 'لا توجد أسئلة تطابق الفلتر المختار'}
                                                           </div>
                                                           <button
                                                             type="button"
                                                             onClick={() => setReviewQuestionFilter('all')}
                                                             className="text-xs font-black text-blue-600 hover:text-blue-700 underline cursor-pointer"
                                                           >
                                                             العودة لعرض جميع الأسئلة
                                                           </button>
                                                         </div>
                                                       )}

                                                       {/* Questions Cards List */}
                                                       <div className="space-y-4">
                                                         {filteredQuestions.map(({ q, qIdx, choices, rawVal, correctChoiceText, studentChoiceText, isCorrect, isUnanswered }: any) => {
                                                           return (
                                                             <div
                                                               key={qIdx}
                                                               id={`hw-q-${sub.id}-${qIdx}`}
                                                               className={`rounded-2xl border transition-all p-4 space-y-3.5 ${
                                                                 isUnanswered
                                                                   ? 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800'
                                                                   : isCorrect
                                                                     ? 'bg-emerald-50/20 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40 shadow-sm'
                                                                     : 'bg-rose-50/20 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40 shadow-sm'
                                                               }`}
                                                             >
                                                               {/* Card Header */}
                                                               <div className="flex items-start justify-between gap-3">
                                                                 <div className="flex items-center gap-2 flex-wrap">
                                                                   <span className={`inline-flex items-center justify-center h-7 px-3 rounded-xl text-xs font-black ${
                                                                     isUnanswered
                                                                       ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                                                                       : isCorrect
                                                                         ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                                                         : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                                                   }`}>
                                                                     السؤال {qIdx + 1}
                                                                   </span>
                                                                   <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black ${
                                                                     isUnanswered
                                                                       ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                                                                       : isCorrect
                                                                         ? 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                                                                         : 'bg-rose-100/80 dark:bg-rose-900/40 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                                                                   }`}>
                                                                     {isUnanswered ? '— لم يتم الإجابة' : isCorrect ? '✓ إجابة صحيحة' : '✗ إجابة غير صحيحة'}
                                                                   </span>
                                                                 </div>
                                                               </div>

                                                               {/* Question prompt */}
                                                               <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 leading-relaxed pr-1">
                                                                 {q.question || `السؤال رقم ${qIdx + 1}`}
                                                               </div>

                                                               {/* Choices Grid */}
                                                               {choices.length === 0 && (
                                                                 <div className="bg-slate-50/80 dark:bg-zinc-900/60 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs space-y-2">
                                                                   <span className="text-[11px] font-black text-zinc-500 dark:text-zinc-400 block">نص إجابة الطالب:</span>
                                                                   <p className="font-bold text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap break-words leading-relaxed bg-white dark:bg-zinc-950 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                                                                     {rawVal !== undefined && rawVal !== null && rawVal !== '' ? String(rawVal) : 'لم يتم تسجيل إجابة لهذا السؤال'}
                                                                   </p>
                                                                   {correctChoiceText && (
                                                                     <div className="pt-1 text-[11px]">
                                                                       <span className="font-bold text-zinc-500">الإجابة النموذجية: </span>
                                                                       <span className="font-black text-emerald-700 dark:text-emerald-400">{correctChoiceText}</span>
                                                                     </div>
                                                                   )}
                                                                 </div>
                                                               )}

                                                               {choices.length > 0 && (
                                                                 <div className="space-y-1.5 pt-1">
                                                                   <span className="text-[11px] font-black text-zinc-400 block pr-1">خيارات الإجابة:</span>
                                                                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                                     {choices.map((choiceText: string, cIdx: number) => {
                                                                       const isStudentPick = isChoiceMatch(choiceText, cIdx, rawVal);
                                                                       const isModelAnswer = cIdx === Number(q.correctIndex) || choiceText === correctChoiceText;

                                                                       let cardStyle = 'bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300';
                                                                       let letterStyle = 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400';
                                                                       let badge = null;

                                                                       if (isStudentPick && isModelAnswer) {
                                                                         cardStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-500/20 font-black';
                                                                         letterStyle = 'bg-emerald-600 text-white';
                                                                         badge = (
                                                                           <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md shrink-0">
                                                                             <Check className="h-3 w-3" />
                                                                             <span>إجابة الطالب (صحيحة)</span>
                                                                           </span>
                                                                         );
                                                                       } else if (isStudentPick && !isModelAnswer) {
                                                                         cardStyle = 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-950 dark:text-rose-100 ring-2 ring-rose-500/20 font-black';
                                                                         letterStyle = 'bg-rose-600 text-white';
                                                                         badge = (
                                                                           <span className="inline-flex items-center gap-1 text-[10px] font-black text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-900/60 px-2 py-0.5 rounded-md shrink-0">
                                                                             <X className="h-3 w-3" />
                                                                             <span>اختيار الطالب (خاطئ)</span>
                                                                           </span>
                                                                         );
                                                                       } else if (isModelAnswer && !isCorrect) {
                                                                         cardStyle = 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-400 dark:border-emerald-700 border-dashed text-emerald-900 dark:text-emerald-200 font-bold';
                                                                         letterStyle = 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300';
                                                                         badge = (
                                                                           <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md shrink-0">
                                                                             <Check className="h-3 w-3" />
                                                                             <span>الإجابة النموذجية الصحيحة</span>
                                                                           </span>
                                                                         );
                                                                       }

                                                                       return (
                                                                         <div
                                                                           key={cIdx}
                                                                           className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs transition-colors min-h-[46px] ${cardStyle}`}
                                                                         >
                                                                           <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                                                             <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 mt-0.5 ${letterStyle}`}>
                                                                               {choiceLetters[cIdx] || cIdx + 1}
                                                                             </span>
                                                                             <span className="font-bold whitespace-normal break-words leading-relaxed text-zinc-900 dark:text-zinc-100">
                                                                               {choiceText || `الخيار ${cIdx + 1}`}
                                                                             </span>
                                                                           </div>
                                                                           {badge}
                                                                         </div>
                                                                       );
                                                                     })}
                                                                   </div>
                                                                 </div>
                                                               )}

                                                               {/* Answer Comparison Ribbon */}
                                                               <div className="pt-2 border-t border-zinc-150 dark:border-zinc-850 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-zinc-50/80 dark:bg-zinc-900/60 p-3 rounded-xl">
                                                                 <div className="flex items-center gap-3 flex-wrap">
                                                                   <div className="flex items-center gap-1.5">
                                                                     <span className="text-zinc-500 dark:text-zinc-400 font-bold">إجابة الطالب:</span>
                                                                     <span className={`font-black px-2.5 py-0.5 rounded-md whitespace-normal break-words ${
                                                                       isUnanswered
                                                                         ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                                                                         : isCorrect
                                                                           ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                                                           : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                                                     }`}>
                                                                       {studentChoiceText || 'لم يقم بالاختيار'}
                                                                     </span>
                                                                   </div>

                                                                   <div className="flex items-center gap-1.5">
                                                                     <span className="text-zinc-500 dark:text-zinc-400 font-bold">الإجابة الصحيحة:</span>
                                                                     <span className="font-black px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                                                       {correctChoiceText || '—'}
                                                                     </span>
                                                                   </div>
                                                                 </div>

                                                                 <div className="text-[11px] font-black text-zinc-500 dark:text-zinc-400">
                                                                   {isCorrect ? '✓ تم احتساب الدرجة بنجاح' : isUnanswered ? 'لم يتم رصد درجة (لم يُجب)' : '✗ إجابة غير مطابقة للنموذج'}
                                                                 </div>
                                                               </div>
                                                             </div>
                                                           );
                                                         })}
                                                       </div>
                                                     </>
                                                   );
                                                 })()}
                                               </div>
                                             ) : (
                                               <div className="text-xs text-zinc-500 dark:text-zinc-400 py-1">
                                                 أجاب الطالب إجابة صحيحة على {questionSummary.correct} من أصل {questionCount} أسئلة ({questionCount > 0 ? Math.round((questionSummary.correct / questionCount) * 100) : 0}%). انقر على &quot;عرض تفاصيل حل الطالب للأسئلة&quot; لمراجعة تفاصيل كل سؤال والخيارات.
                                               </div>
                                             )}
                                           </div>
                                         ) : (
                                           <div className="bg-white dark:bg-zinc-950 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs space-y-2">
                                             <div className="flex items-center justify-between">
                                               <span className="font-black text-zinc-700 dark:text-zinc-300">ملاحظات وحالة مراجعة الأستاذ:</span>
                                               <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                                 sub.status === 'correct' ? 'bg-emerald-100 text-emerald-800' :
                                                 sub.status === 'wrong' ? 'bg-rose-100 text-rose-800' :
                                                 sub.status === 'reviewed' ? 'bg-blue-100 text-blue-800' :
                                                 'bg-amber-100 text-amber-800'
                                               }`}>
                                                 {sub.status === 'correct' ? 'معتمد ومقبول' : sub.status === 'wrong' ? 'بحاجة لتعديل' : sub.status === 'reviewed' ? 'تمت المراجعة' : 'قيد الانتظار'}
                                               </span>
                                             </div>
                                             <div className="text-zinc-600 dark:text-zinc-400">
                                               {sub.teacherUsername ? (
                                                 <span>تمت مراجعة هذا الواجب بواسطة الأستاذ: <strong className="text-zinc-900 dark:text-white">{sub.teacherUsername}</strong></span>
                                               ) : (
                                                 <span>لم يتم تسجيل مراجع حتى الآن. يمكنك تقييم الواجب ورصد الدرجة من القسم أدناه مباشرة.</span>
                                               )}
                                             </div>
                                           </div>
                                         )}
                                       </div>

                                       {/* 7. إعادة التقييم */}
                                      <div className="rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/20 p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                          <div className="text-xs font-black text-blue-900 dark:text-blue-300 flex items-center gap-2">
                                            <RotateCcw className="h-4 w-4 text-blue-600" />
                                            <span>إعادة التقييم ورصد الدرجة</span>
                                          </div>
                                          {evalSuccessId === sub.id && (
                                            <span className="text-xs font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/40 px-2.5 py-0.5 rounded-full animate-in fade-in">
                                              ✓ تم حفظ التقييم بنجاح
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-wrap">
                                          {/* الدرجة input */}
                                          <div className="flex items-center gap-2">
                                            <label className="text-xs font-black text-zinc-700 dark:text-zinc-300">الدرجة:</label>
                                            <input
                                              type="number"
                                              min={0}
                                              value={evalScores[sub.id] !== undefined ? evalScores[sub.id] : (sub.score ?? '')}
                                              onChange={(e) => setEvalScores(prev => ({ ...prev, [sub.id]: e.target.value }))}
                                              placeholder="درجة"
                                              className="w-24 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-black text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                                            />
                                          </div>

                                          {/* الحالة buttons */}
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-xs font-black text-zinc-700 dark:text-zinc-300 ml-1">الحالة:</span>
                                            {[
                                              { key: 'correct', label: 'صح / ممتاز', color: 'emerald' },
                                              { key: 'wrong', label: 'غلط / غير مجتاز', color: 'rose' },
                                              { key: 'reviewed', label: 'تمت المراجعة', color: 'blue' },
                                              { key: 'pending', label: 'قيد الانتظار', color: 'amber' }
                                            ].map(statusOpt => {
                                              const currentStatus = evalStatuses[sub.id] || sub.status || 'pending';
                                              const isCurrent = currentStatus === statusOpt.key;
                                              return (
                                                <button
                                                  key={statusOpt.key}
                                                  type="button"
                                                  onClick={() => {
                                                    setEvalStatuses(prev => ({ ...prev, [sub.id]: statusOpt.key }));
                                                    handleGradeSubmission(sub.id, statusOpt.key);
                                                  }}
                                                  disabled={evalLoadingId === sub.id}
                                                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                                    isCurrent
                                                      ? statusOpt.color === 'emerald'
                                                        ? 'bg-emerald-600 text-white shadow-sm'
                                                        : statusOpt.color === 'rose'
                                                        ? 'bg-rose-600 text-white shadow-sm'
                                                        : statusOpt.color === 'blue'
                                                        ? 'bg-blue-600 text-white shadow-sm'
                                                        : 'bg-amber-600 text-white shadow-sm'
                                                      : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                                                  }`}
                                                >
                                                  {statusOpt.label}
                                                </button>
                                              );
                                            })}
                                          </div>

                                          {/* حفظ التقييم button */}
                                          <button
                                            type="button"
                                            onClick={() => handleGradeSubmission(sub.id)}
                                            disabled={evalLoadingId === sub.id}
                                            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black px-4 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors mr-auto"
                                          >
                                            {evalLoadingId === sub.id ? (
                                              <>
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                <span>جاري الحفظ...</span>
                                              </>
                                            ) : (
                                              <>
                                                <Check className="h-3.5 w-3.5" />
                                                <span>حفظ التقييم</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>

                                    </div>
                                  );
                                })
                              )}
                            </div>

                          </div>
                        </div>
                      );
                    })()}

                    {/* Report signatures panel (Only visible in Print) */}
                    <div className="mt-16 flex justify-between items-center text-sm font-bold border-t border-zinc-200 pt-6 hidden print:flex">
                      <div>المساعد المسؤول: _______________________</div>
                      <div>توقيع الأستاذ: _______________________</div>
                    </div>
                      </div>
                  </>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-zinc-150 dark:border-zinc-800 flex justify-end bg-slate-50/50 dark:bg-zinc-900/50 shrink-0 no-print">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-955 text-zinc-755 dark:text-zinc-300 font-bold py-2.5 px-6 cursor-pointer text-sm"
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

      {activeModal === 'qrCode' && (() => {
        const gradeStudents = students.filter(s => s.grade === selectedQrGrade);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:relative print:inset-auto print:bg-transparent print:p-0">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col print:max-w-none print:w-full print:border-none print:shadow-none print:rounded-none">
              
              {/* Modal Header */}
              <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50 shrink-0 no-print">
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">بطاقة الطالب و QR Code</h3>
                <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6 flex-1 overflow-y-auto print:overflow-visible print:p-0">
                
                {dbLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
                ) : students.length === 0 ? (
                  <div className="text-center py-12 text-zinc-400 text-sm">لا يوجد طلاب مسجلين لإنشاء بطاقات لهم</div>
                ) : (
                  <>
                    {/* Tab Selector */}
                    <div className="flex gap-2 p-1 bg-slate-100 dark:bg-zinc-950 rounded-2xl no-print">
                      <button
                        type="button"
                        onClick={() => setQrMode('single')}
                        className={`flex-1 text-center py-2 px-3 text-sm font-extrabold rounded-xl transition-all cursor-pointer ${
                          qrMode === 'single'
                            ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'text-zinc-550 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        كارت طالب منفرد
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrMode('grade')}
                        className={`flex-1 text-center py-2 px-3 text-sm font-extrabold rounded-xl transition-all cursor-pointer ${
                          qrMode === 'grade'
                            ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'text-zinc-550 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        كروت صف كامل
                      </button>
                    </div>

                    {qrMode === 'single' ? (
                      <>
                        <div className="no-print">
                          <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-350 mb-1.5">اختر الطالب لعرض كود البطاقة</label>
                          <select
                            value={selectedQrStudentId}
                            onChange={(e) => setSelectedQrStudentId(e.target.value)}
                            className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-955 py-2.5 px-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                          >
                            {students.map(s => (
                              <option key={s.id} value={s.id}>{s.name} (كود: {s.id})</option>
                            ))}
                          </select>
                        </div>

                        {/* ID Card Display Wrapper */}
                        {selectedQrStudent && (
                          <div className="flex flex-col items-center justify-center py-6">
                            
                            {/* Printable ID Card Container */}
                            <div className="printable-report-area print-card w-80 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-800 text-white p-6 shadow-xl flex flex-col items-center justify-between text-center relative overflow-hidden border border-indigo-700 print:w-72 print:shadow-none print:border-zinc-300 print:text-zinc-900 print:from-white print:to-white">
                              
                              {/* Decorative Background for Print vs Screen */}
                              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-8 -mt-8 print:hidden" />
                              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-8 -mb-8 print:hidden" />

                              {/* Card Header */}
                              <div className="mb-4 shrink-0">
                                <h4 className="text-lg font-black tracking-wide print:text-zinc-900">YA EDU</h4>
                                <p className="text-[10px] text-blue-100 dark:text-blue-200 uppercase font-black tracking-widest mt-0.5 print:text-zinc-555">بطاقة عضوية الطالب الذكية</p>
                              </div>

                              {/* QR Code Graphic */}
                              <div className="bg-white p-3.5 rounded-2xl shadow-md mb-4 flex items-center justify-center border border-zinc-150 print:border-zinc-300">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${selectedQrStudent.id}`}
                                  alt={`QR Code for ${selectedQrStudent.name}`}
                                  className="h-32 w-32 shrink-0"
                                />
                              </div>

                              {/* Student Details */}
                              <div className="w-full shrink-0">
                                <h3 className="text-xl font-extrabold truncate print:text-zinc-900">{selectedQrStudent.name}</h3>
                                <div className="mt-2 text-xs font-semibold flex items-center justify-center gap-1 bg-white/10 print:bg-slate-100 print:text-zinc-700 py-1 px-3 rounded-full mx-auto w-max">
                                  <span>كود الطالب:</span>
                                  <span className="font-extrabold text-sm tracking-wider">{selectedQrStudent.id}</span>
                                </div>
                                <p className="text-[10px] text-blue-200 mt-2 font-medium print:text-zinc-500">
                                  {getGradeName(selectedQrStudent.grade)} | السنة: {year}
                                </p>
                              </div>
                              
                            </div>

                          </div>
                        )}
                      </>
                    ) : (
                      <div className="space-y-4">
                        {/* Grade Selector */}
                        <div className="no-print">
                          <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-350 mb-1.5">اختر الصف الدراسي</label>
                          <div className="flex gap-2">
                            {[1, 2, 3].map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => setSelectedQrGrade(g as 1 | 2 | 3)}
                                className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl cursor-pointer transition-all border ${
                                  selectedQrGrade === g
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                    : 'bg-white dark:bg-zinc-955 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-slate-55'
                                }`}
                              >
                                {getGradeName(g)}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Cards Grid Preview on Screen */}
                        <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-zinc-955/20 max-h-[300px] overflow-y-auto no-print">
                          {gradeStudents.length === 0 ? (
                            <div className="text-center py-8 text-zinc-400 text-sm">لا يوجد طلاب في هذا الصف</div>
                          ) : (
                            <div className="grid grid-cols-1 gap-3">
                              {gradeStudents.map((student) => (
                                <div
                                  key={student.id}
                                  className="w-full flex items-center justify-between p-4 bg-white dark:bg-zinc-905 border border-zinc-205 dark:border-zinc-800 rounded-2xl shadow-sm"
                                >
                                  <div className="flex-1 text-right">
                                    <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">{student.name}</h4>
                                    <p className="text-xs text-zinc-550 mt-1">كود الطالب: <span className="font-bold">{student.id}</span></p>
                                  </div>
                                  <div className="shrink-0 bg-white p-1 rounded-lg border border-zinc-150">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={`https://api.qrserver.com/v1/create-qr-code/?size=60x65&data=${student.id}`}
                                      alt="QR Preview"
                                      className="h-10 w-10 shrink-0"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Print-Only Grid of Cards with Crop Marks */}
                        {gradeStudents.length > 0 && (
                          <div className="hidden print:grid print:grid-cols-2 print:gap-0 print:border-t print:border-r print:border-dashed print:border-zinc-400 print:w-max print:mx-auto print:my-0">
                            {gradeStudents.map((student) => (
                              <div
                                key={student.id}
                                className="print-card print:w-[9.5cm] print:h-[6.0cm] print:border-b print:border-l print:border-dashed print:border-zinc-400 print:p-5 print:flex print:flex-row print:items-center print:justify-between print:text-zinc-900 print:bg-white print:rounded-none print:shadow-none print:break-inside-avoid print:page-break-inside-avoid"
                                style={{ direction: 'rtl' }}
                              >
                                {/* Details */}
                                <div className="flex-1 flex flex-col justify-center text-right pl-4">
                                  <h4 className="text-xs font-black text-zinc-900 mb-0.5">YA EDU</h4>
                                  <p className="text-[8px] text-zinc-555 uppercase font-black tracking-widest mb-3">بطاقة عضوية الطالب الذكية</p>
                                  <h3 className="text-base font-black text-zinc-905 truncate mb-1.5">{student.name}</h3>
                                  <div className="text-[10px] font-bold text-zinc-700 bg-slate-100 py-0.5 px-2.5 rounded-full w-max mb-1.5">
                                    <span>كود الطالب: </span>
                                    <span className="font-extrabold tracking-wider">{student.id}</span>
                                  </div>
                                  <p className="text-[9px] text-zinc-450 font-bold">
                                    {getGradeName(student.grade)} | السنة: {year}
                                  </p>
                                </div>
                                {/* QR */}
                                <div className="bg-white p-1.5 rounded-xl border border-zinc-200 flex items-center justify-center shrink-0 shadow-sm">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${student.id}`}
                                    alt="QR Code"
                                    className="h-16 w-16 shrink-0"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Actions */}
              <div className="p-6 border-t border-zinc-150 dark:border-zinc-800 flex gap-3 bg-slate-50/50 dark:bg-zinc-900/50 shrink-0 no-print">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={qrMode === 'single' ? !selectedQrStudent : gradeStudents.length === 0}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white font-bold py-3 text-sm cursor-pointer disabled:opacity-50 hover:bg-blue-700 transition-all shadow-sm"
                >
                  <Printer className="h-4 w-4" />
                  <span>طباعة الكروت / تصدير PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-55 dark:bg-zinc-955 text-zinc-700 dark:text-zinc-300 font-bold py-3 text-sm cursor-pointer"
                >
                  إغلاق
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {activeModal === 'manageGroups' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50 shrink-0">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">إدارة المجموعات</h3>
              <button onClick={() => setActiveModal(null)} className="text-zinc-400 hover:text-zinc-650 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {errorMsg && <div className="p-3 text-xs bg-rose-50 border border-rose-100 dark:bg-rose-950/30 dark:border-rose-950 text-rose-600 dark:text-rose-400 rounded-xl font-bold">{errorMsg}</div>}
              {successMsg && <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-950 text-emerald-600 dark:text-emerald-450 rounded-xl font-bold">{successMsg}</div>}

              {/* Add Group Form */}
              <form onSubmit={handleAddGroup} className="p-4 bg-slate-50 dark:bg-zinc-950 border border-zinc-150 dark:border-zinc-850 rounded-2xl space-y-4">
                <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">إنشاء مجموعة جديدة</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">اسم المجموعة</label>
                    <input
                      type="text"
                      placeholder="مثال: مجموعة السبت ٣"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 px-3 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                      disabled={actionLoading}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">ساعة المجموعة</label>
                    <input
                      type="time"
                      value={groupTime}
                      onChange={(e) => setGroupTime(e.target.value)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 px-3 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                      disabled={actionLoading}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">الصف المستهدف</label>
                    <select
                      value={groupGrade}
                      onChange={(e) => setGroupGrade(e.target.value as any)}
                      className="block w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 px-3 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500 font-bold"
                      disabled={actionLoading}
                    >
                      <option value="1">الصف الأول الإعدادي</option>
                      <option value="2">الصف الثاني الإعدادي</option>
                      <option value="3">الصف الثالث الإعدادي</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400">أيام المجموعة</label>
                  <div className="flex flex-wrap gap-2">
                    {groupDayOptions.map((day) => (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleGroupDay(day.value)}
                        disabled={actionLoading}
                        className={`rounded-xl border px-3 py-1.5 text-[11px] font-black transition ${groupDays.includes(day.value)
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800'} `}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-white font-bold py-2 text-xs cursor-pointer shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span>إنشاء المجموعة</span>
                </button>
              </form>

              {/* Groups List */}
              <div className="space-y-3">
                <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">المجموعات الحالية ({groups.length})</h4>
                <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl overflow-hidden">
                  <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                    <thead className="bg-slate-50 dark:bg-zinc-900">
                      <tr>
                        <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500">اسم المجموعة</th>
                        <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">التوقيت</th>
                        <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">الصف الدراسي</th>
                        <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">أيام المجموعة</th>
                        <th className="px-4 py-2.5 text-center text-xs font-bold text-zinc-500">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
                      {groups.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-6 text-xs text-zinc-400">لا يوجد مجموعات مضافة حالياً</td>
                        </tr>
                      ) : (
                        groups.map(g => (
                          <tr
                            key={g.id}
                            onClick={() => openGroupStudents(g.id)}
                            className={`cursor-pointer transition hover:bg-blue-50 dark:hover:bg-blue-950/20 ${selectedGroupId === g.id ? 'bg-blue-50 dark:bg-blue-950/30' : ''}`}
                          >
                            <td className="px-4 py-3 text-xs font-extrabold text-zinc-800 dark:text-zinc-200">{g.name}</td>
                            <td className="px-4 py-3 text-xs text-center font-bold text-zinc-650 dark:text-zinc-450">{g.time}</td>
                            <td className="px-4 py-3 text-xs text-center text-zinc-500">{getGradeName(g.grade)}</td>
                            <td className="px-4 py-3 text-xs text-center font-bold text-zinc-650 dark:text-zinc-450">{getGroupDaysLabel(g.days || '')}</td>
                            <td className="px-4 py-2 text-center">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteGroup(g.id);
                                }}
                                disabled={actionLoading}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded-lg border border-rose-100 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-455 cursor-pointer"
                              >
                                حذف
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {selectedGroup && (
                  <div className="border border-zinc-150 dark:border-zinc-850 rounded-2xl p-4 bg-slate-50 dark:bg-zinc-950">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">الطلاب في {selectedGroup.name}</h4>
                        <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">{selectedGroup.time} • {getGroupDaysLabel(selectedGroup.days || '')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedGroupId(null)}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-black text-zinc-700 dark:text-zinc-300"
                      >
                        إغلاق
                      </button>
                    </div>
                    <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                      {groupStudents.length === 0 ? (
                        <p className="text-center text-[11px] font-bold text-zinc-400">لا يوجد طلاب داخل هذه المجموعة</p>
                      ) : (
                        groupStudents.map((student: any) => (
                          <div key={student.id} className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2">
                            <span className="text-xs font-black text-zinc-800 dark:text-zinc-200">{student.name}</span>
                            <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">{student.phone || 'بدون هاتف'}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-zinc-150 dark:border-zinc-800 flex justify-end bg-slate-50/50 dark:bg-zinc-900/50 shrink-0">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-955 text-zinc-700 dark:text-zinc-300 font-bold py-2 px-6 cursor-pointer text-sm"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}