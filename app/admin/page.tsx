'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_URL } from '@/lib/api';

// ─── YA EDU Design Token Colors (inlined as CSS vars for Tailwind v4 compatibility) ───
const C = {
  primary: '#091426',
  primaryContainer: '#1e293b',
  secondary: '#0051d5',
  secondaryContainer: '#316bf3',
  secondaryFixed: '#dbe1ff',
  secondaryFixedDim: '#b4c5ff',
  onSecondary: '#ffffff',
  onSecondaryFixed: '#00174b',
  surface: '#f8f9ff',
  surfaceContainer: '#e5eeff',
  surfaceContainerLow: '#eff4ff',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerHigh: '#dce9ff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#45474c',
  outline: '#75777d',
  outlineVariant: '#c5c6cd',
  error: '#ba1a1a',
  errorContainer: '#ffdad6',
  onError: '#ffffff',
  onErrorContainer: '#93000a',
  background: '#f8f9ff',
};

export default function AdminUsersPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'assistant'>('admin');
  const [teacherUsername, setTeacherUsername] = useState('');
  const [validityType, setValidityType] = useState<'LIFETIME' | 'TIME_LIMITED'>('TIME_LIMITED');
  const [durationPreset, setDurationPreset] = useState<'1_MONTH' | 'FULL_TERM' | 'FULL_YEAR' | 'CUSTOM'>('FULL_YEAR');
  const [customExpiryDate, setCustomExpiryDate] = useState('2027-06-30');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);

  // ─── Embedded Super-Admin Login Gate ────────────────────────────────────────
  const [adminLoginUser, setAdminLoginUser] = useState('');
  const [adminLoginPass, setAdminLoginPass] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState('');

  const getAdminHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (currentUser?.adminToken) {
      h['Authorization'] = `Bearer ${currentUser.adminToken}`;
    }
    return h;
  };

  const handleSuperAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminLoginUser.trim() || !adminLoginPass.trim()) {
      setAdminLoginError('يرجى إدخال اسم المستخدم وكلمة المرور');
      return;
    }
    setAdminLoginLoading(true);
    setAdminLoginError('');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          username: adminLoginUser.trim(),
          password: adminLoginPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تسجيل الدخول');
      if (!data.isSuperAdmin || !data.adminToken) {
        throw new Error('هذا الحساب خاص بالمدرسين/المساعدين فقط ولا يملك صلاحية الأدمن الرئيسي');
      }
      localStorage.setItem('mimi_user', JSON.stringify(data));
      setCurrentUser(data);
      setAdminLoginPass('');
      await loadUsers();
    } catch (err: any) {
      setAdminLoginError(err.message || 'تعذر تسجيل الدخول');
    } finally {
      setAdminLoginLoading(false);
    }
  };

  // ─── Modal: تعديل وتمديد الاشتراك ─────────────────────────────────────────
  const [editSubModal, setEditSubModal] = useState(false);
  const [editSubUser, setEditSubUser] = useState<any>(null);
  const [editValidityType, setEditValidityType] = useState<'LIFETIME' | 'TIME_LIMITED'>('TIME_LIMITED');
  const [editDurationPreset, setEditDurationPreset] = useState<'1_MONTH' | 'FULL_TERM' | 'FULL_YEAR' | 'CUSTOM'>('FULL_YEAR');
  const [editCustomDate, setEditCustomDate] = useState('2027-06-30');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'SUSPENDED'>('ACTIVE');
  const [editSubSaving, setEditSubSaving] = useState(false);

  // ─── السناتر المسجلة (ثابتة – يمكن جلبها من API لاحقاً) ─────────────────
  const registeredCenters = [
    'سنتر النور', 'سنتر المعرفة', 'سنتر الفردوس', 'سنتر العلوم',
    'سنتر الأمل', 'سنتر الرشيد', 'سنتر المستقبل', 'سنتر الإبداع',
  ];

  // ─── Modal: ربط السنتر ───────────────────────────────────────────────────
  const [linkCenterModal, setLinkCenterModal] = useState(false);
  const [linkCenterUser, setLinkCenterUser] = useState<any>(null);
  const [selectedCenter, setSelectedCenter] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);

  const openLinkCenter = (u: any) => {
    setLinkCenterUser(u);
    setSelectedCenter(u.linkedCenter || '');
    setLinkCenterModal(true);
  };

  const confirmLinkCenter = async () => {
    if (!selectedCenter) return;
    setLinkSaving(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'linkCenter',
          username: linkCenterUser.username,
          center: selectedCenter,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل ربط السنتر');
      setSuccess(`تم ربط ${linkCenterUser.name} بـ ${selectedCenter} بنجاح`);
      setLinkCenterModal(false);
      await loadUsers();
    } catch {
      setError('فشل ربط السنتر، حاول مجدداً');
    } finally {
      setLinkSaving(false);
    }
  };

  // ─── Modal: حسابات (تسجيل دفعة) ─────────────────────────────────────────
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentUser, setPaymentUser] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentSaving, setPaymentSaving] = useState(false);

  const openPayment = (u: any) => {
    setPaymentUser(u);
    setPaymentAmount('');
    setPaymentModal(true);
  };

  const confirmPayment = async () => {
    if (!paymentAmount || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
      setError('أدخل مبلغاً صحيحاً');
      return;
    }
    setPaymentSaving(true);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'recordPayment',
          username: paymentUser.username,
          amount: Number(paymentAmount),
          date: dateStr,
          time: timeStr,
          timestamp: now.toISOString(),
          center: paymentUser.linkedCenter || '—',
        }),
      });
      setSuccess(`تم تسجيل دفعة ${Number(paymentAmount).toLocaleString('ar-EG')} جنيه من ${paymentUser.name} بتاريخ ${dateStr}`);
      setPaymentModal(false);
    } catch {
      setError('فشل تسجيل الدفعة، حاول مجدداً');
    } finally {
      setPaymentSaving(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('mimi_user');
    if (!stored) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      setCurrentUser(parsed);
      if (!parsed?.isSuperAdmin || !parsed?.adminToken) {
        setLoading(false);
        return;
      }
      loadUsers();
    } catch {
      setCurrentUser(null);
      setLoading(false);
    }
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error('تعذر تحميل الحسابات');
      const data = await res.json();
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (e: any) {
      setError(e.message || 'حدث خطأ أثناء تحميل الحسابات');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !password.trim()) {
      setError('اسم المستخدم والاسم وكلمة المرور مطلوبة');
      return;
    }
    if (role === 'assistant' && !teacherUsername) {
      setError('اختر مدرسًا مرتبطًا بالحساب المساعد');
      return;
    }
    setConfirmModal(true);
  };

  const computeValidityPayload = (
    vType: 'LIFETIME' | 'TIME_LIMITED',
    preset: '1_MONTH' | 'FULL_TERM' | 'FULL_YEAR' | 'CUSTOM',
    customDate: string
  ) => {
    if (vType === 'LIFETIME') {
      return {
        validityType: 'LIFETIME' as const,
        validityDurationLabel: 'مفتوح مدى الحياة',
        validityExpiresAt: null as string | null,
      };
    }
    const target = new Date();
    let label = 'محدد المدة';
    if (preset === '1_MONTH') {
      target.setDate(target.getDate() + 30);
      label = 'شهر واحد';
    } else if (preset === 'FULL_TERM') {
      target.setDate(target.getDate() + 120);
      label = 'فصل دراسي (ترم)';
    } else if (preset === 'FULL_YEAR') {
      target.setDate(target.getDate() + 365);
      label = 'سنة دراسية كاملة';
    } else {
      const parsed = new Date(`${customDate}T23:59:59`);
      if (!isNaN(parsed.getTime())) target.setTime(parsed.getTime());
      label = `محدد حتى ${target.toLocaleDateString('ar-EG')}`;
    }
    return {
      validityType: 'TIME_LIMITED' as const,
      validityDurationLabel: label,
      validityExpiresAt: target.toISOString(),
    };
  };

  const openEditSub = (u: any) => {
    setEditSubUser(u);
    setEditValidityType(u.validityType === 'TIME_LIMITED' ? 'TIME_LIMITED' : 'LIFETIME');
    setEditDurationPreset('FULL_YEAR');
    setEditCustomDate(
      u.validityExpiresAt ? new Date(u.validityExpiresAt).toISOString().split('T')[0] : '2027-06-30'
    );
    setEditStatus(u.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE');
    setEditSubModal(true);
  };

  const confirmEditSub = async () => {
    if (!editSubUser) return;
    setEditSubSaving(true);
    setError('');
    setSuccess('');
    try {
      const validity = computeValidityPayload(editValidityType, editDurationPreset, editCustomDate);
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'updateUserSubscription',
          username: editSubUser.username,
          status: editStatus,
          ...validity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تحديث الاشتراك');
      setSuccess(`تم تحديث اشتراك وحالة ${editSubUser.name} بنجاح`);
      setEditSubModal(false);
      await loadUsers();
    } catch (e: any) {
      setError(e.message || 'حدث خطأ أثناء تحديث الاشتراك');
    } finally {
      setEditSubSaving(false);
    }
  };

  const handleToggleUserStatus = async (u: any) => {
    const nextStatus = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      setError('');
      setSuccess('');
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'updateUserSubscription',
          username: u.username,
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تغيير حالة الحساب');
      setSuccess(nextStatus === 'SUSPENDED' ? `تم إيقاف حساب ${u.name}` : `تم تفعيل حساب ${u.name}`);
      await loadUsers();
    } catch (e: any) {
      setError(e.message || 'تعذر تحديث حالة الحساب');
    }
  };

  const confirmCreate = async () => {
    setConfirmModal(false);
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const validity =
        role === 'admin'
          ? computeValidityPayload(validityType, durationPreset, customExpiryDate)
          : { validityType: 'LIFETIME', validityDurationLabel: 'تابع للمدرس', validityExpiresAt: null };
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'createUser',
          username: username.trim(),
          password: password.trim(),
          name: name.trim(),
          role,
          teacherUsername: role === 'assistant' ? teacherUsername : null,
          ...validity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل إنشاء الحساب');
      setSuccess('تم إنشاء الحساب بنجاح وإرسال بيانات الاعتماد');
      setName(''); setUsername(''); setPassword(''); setRole('admin'); setTeacherUsername('');
      await loadUsers();
    } catch (e: any) {
      setError(e.message || 'حدث خطأ أثناء إنشاء الحساب');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u: any) => {
    if (u.isSuperAdmin) return;
    if (!confirm(`هل أنت متأكد من حذف الحساب (${u.name}) نهائياً؟`)) return;
    try {
      setError('');
      setSuccess('');
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: 'deleteUser',
          username: u.username,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حذف الحساب');
      setSuccess(`تم حذف حساب ${u.name} بنجاح`);
      await loadUsers();
    } catch (e: any) {
      setError(e.message || 'تعذر حذف الحساب');
    }
  };

  const teacherOptions = useMemo(() => users.filter((u: any) => u.role === 'admin' && !u.isSuperAdmin), [users]);

  // ─── Loading State ───────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ background: C.background }} className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div style={{ borderColor: C.secondary }} className="h-12 w-12 animate-spin rounded-full border-4 border-t-transparent" />
          <p style={{ color: C.onSurfaceVariant }} className="text-sm font-medium">جاري تحميل بيانات الحسابات...</p>
        </div>
      </div>
    );
  }

  // ─── Super-Admin Login Gate ───────────────────────────────────────────────────
  if (!currentUser || !currentUser.isSuperAdmin || !currentUser.adminToken) {
    return (
      <div style={{ background: C.background, direction: 'rtl' }} className="flex min-h-screen items-center justify-center p-4">
        <div style={{ background: C.surfaceContainerLowest, borderColor: C.outlineVariant }} className="w-full max-w-md rounded-2xl border p-8 shadow-xl">
          <div className="text-center mb-6">
            <div style={{ background: C.secondaryFixed, color: C.secondary }} className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold">🔐</div>
            <h1 style={{ color: C.primary }} className="font-bold text-xl mb-1">دخول الأدمن الرئيسي للسيستم</h1>
            <p style={{ color: C.onSurfaceVariant }} className="text-xs">
              {currentUser && !currentUser.isSuperAdmin
                ? `الحساب الحالي (${currentUser.name}) هو حساب مدرس/مساعد وليس مشرفاً عاماً. سجل الدخول بحساب الأدمن الرئيسي للمتابعة.`
                : 'هذه اللوحة محمية ومخصصة للمشرف العام فقط.'}
            </p>
          </div>

          {adminLoginError && (
            <div style={{ background: C.errorContainer, color: C.error }} className="mb-4 rounded-xl p-3 text-xs font-bold text-center">
              {adminLoginError}
            </div>
          )}

          <form onSubmit={handleSuperAdminLogin} className="space-y-4">
            <div>
              <label style={{ color: C.onSurface }} className="block text-xs font-bold mb-1.5">اسم مستخدم الأدمن</label>
              <input
                type="text"
                value={adminLoginUser}
                onChange={e => setAdminLoginUser(e.target.value)}
                placeholder="admin"
                dir="ltr"
                style={{ borderColor: C.outlineVariant, color: C.onSurface, background: C.surface }}
                className="w-full rounded-xl border px-4 py-2.5 text-sm outline-none"
                required
              />
            </div>
            <div>
              <label style={{ color: C.onSurface }} className="block text-xs font-bold mb-1.5">كلمة مرور الأدمن</label>
              <input
                type="password"
                value={adminLoginPass}
                onChange={e => setAdminLoginPass(e.target.value)}
                placeholder="••••••••"
                dir="ltr"
                style={{ borderColor: C.outlineVariant, color: C.onSurface, background: C.surface }}
                className="w-full rounded-xl border px-4 py-2.5 text-sm outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={adminLoginLoading}
              style={{ background: C.secondary, color: C.onSecondary }}
              className="w-full rounded-xl py-3 text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
            >
              {adminLoginLoading ? 'جاري التحقق...' : 'دخول لوحة الأدمن'}
            </button>
          </form>

          <button
            type="button"
            style={{ color: C.onSurfaceVariant }}
            className="mt-4 w-full text-center text-xs font-semibold hover:underline cursor-pointer"
            onClick={() => router.push('/years')}
          >
            العودة إلى لوحة السنوات الدراسية
          </button>
        </div>
      </div>
    );
  }

  const adminCount = users.filter((u: any) => u.role === 'admin' && !u.isSuperAdmin).length;
  const assistantCount = users.filter((u: any) => u.role === 'assistant').length;

  return (
    <>
      {/* ── Google Fonts ──────────────────────────────────────────────────── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap');
        .ya-body { font-family: 'IBM Plex Sans Arabic', 'IBM Plex Sans', sans-serif; }
        .mat-icon { font-family: 'Material Symbols Outlined'; font-weight: normal; font-style: normal;
          font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
          display: inline-block; vertical-align: middle; line-height: 1; white-space: nowrap; }
        .mat-icon-fill { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
        .ya-scrollbar::-webkit-scrollbar { width: 5px; }
        .ya-scrollbar::-webkit-scrollbar-track { background: #eff4ff; }
        .ya-scrollbar::-webkit-scrollbar-thumb { background: #c5c6cd; border-radius: 4px; }
        .ya-scrollbar::-webkit-scrollbar-thumb:hover { background: #75777d; }
        @keyframes ya-spin { to { transform: rotate(360deg); } }
        .ya-spin { animation: ya-spin 1s linear infinite; }
        @keyframes ya-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        .ya-pulse { animation: ya-pulse 2s ease-in-out infinite; }
        .ya-hover-lift:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,81,213,0.15); }
        .ya-active:active { transform: scale(0.97); }
        .ya-card-hover:hover { border-color: ${C.secondaryFixedDim}; box-shadow: 0 2px 12px rgba(0,81,213,0.08); }
      `}</style>

      <div className="ya-body" style={{ background: C.background, minHeight: '100vh', direction: 'rtl' }}>

        {/* ══════════════════════════════════════════════════════════════════
            SIDEBAR – Fixed Right
        ══════════════════════════════════════════════════════════════════ */}
        <aside
          className="ya-scrollbar"
          style={{
            position: 'fixed', top: 0, right: 0, height: '100vh', width: '18rem',
            zIndex: 40, background: C.surfaceContainerLowest,
            borderLeft: `1px solid ${C.outlineVariant}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            padding: '1rem', overflowY: 'auto',
          }}
        >
          {/* Brand */}
          <div>
            <div style={{ borderBottom: `1px solid ${C.outlineVariant}40`, paddingBottom: '1rem', marginBottom: '1rem' }}>
              <div className="flex items-center gap-3">
                <div style={{ width: 40, height: 40, borderRadius: 12, background: C.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 6px rgba(9,20,38,0.3)' }}>
                  <span className="mat-icon mat-icon-fill" style={{ color: C.secondaryFixed, fontSize: 20 }}>school</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span style={{ fontWeight: 700, fontSize: 20, color: C.primary, letterSpacing: '-0.02em' }}>YA EDU</span>
                    <span style={{ background: C.secondaryFixed, color: C.secondary, fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>PRO</span>
                  </div>
                  <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>نظام إدارة المؤسسات التعليمية</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={() => {}}
              style={{ width: '100%', background: C.secondary, color: C.onSecondary, borderRadius: 8, padding: '10px 16px', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: 'none', cursor: 'pointer', marginBottom: '0.75rem', boxShadow: '0 1px 4px rgba(0,81,213,0.25)' }}
              className="ya-active"
            >
              <span className="mat-icon" style={{ fontSize: 18 }}>person_add</span>
              إضافة مدرس
            </button>

            {/* Nav */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {[
                { icon: 'dashboard', label: 'الرئيسية', active: false, href: '/years' },
                { icon: 'school', label: 'المدرسين', active: false },
                { icon: 'apartment', label: 'السناتر', active: false },
                { icon: 'card_membership', label: 'الاشتراكات', active: false },
                { icon: 'payments', label: 'المدفوعات', active: false },
                { icon: 'web', label: 'البورتفوليو', active: false },
                { icon: 'notifications', label: 'الإشعارات', active: false },
                { icon: 'manage_accounts', label: 'حسابات المدرسين', active: true },
                { icon: 'analytics', label: 'التقارير', active: false },
                { icon: 'settings', label: 'الإعدادات', active: false },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href || '#'}
                  onClick={item.href ? undefined : (e) => e.preventDefault()}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', borderRadius: 8, textDecoration: 'none',
                    fontSize: 14, fontWeight: item.active ? 600 : 400,
                    color: item.active ? C.secondary : C.onSurfaceVariant,
                    background: item.active ? C.surfaceContainerLow : 'transparent',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { if (!item.active) (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow; }}
                  onMouseLeave={e => { if (!item.active) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <span className={`mat-icon ${item.active ? 'mat-icon-fill' : ''}`} style={{ fontSize: 20, color: item.active ? C.secondary : C.onSurfaceVariant }}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.active && <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.secondary }} />}
                </a>
              ))}
            </nav>
          </div>

          {/* Footer */}
          <div style={{ borderTop: `1px solid ${C.outlineVariant}50`, paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ background: C.surfaceContainerLow, borderRadius: 8, padding: '8px 12px', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="flex items-center gap-2">
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} className="ya-pulse" />
                <span style={{ fontSize: 11, color: C.onSurfaceVariant }}>الخوادم المركزية متصلة</span>
              </div>
              <span style={{ fontSize: 11, color: C.secondary, fontWeight: 700 }}>99.9%</span>
            </div>
            <a href="#" onClick={(e) => e.preventDefault()}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, color: C.onSurfaceVariant, textDecoration: 'none', fontSize: 14, transition: 'all 0.15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <span className="mat-icon" style={{ fontSize: 20 }}>account_circle</span>
              <span>الملف الشخصي — {currentUser?.name}</span>
            </a>
            <a href="#" onClick={(e) => { e.preventDefault(); localStorage.removeItem('mimi_user'); router.push('/login'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, color: C.error, textDecoration: 'none', fontSize: 14, transition: 'all 0.15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = C.errorContainer}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <span className="mat-icon" style={{ fontSize: 20 }}>logout</span>
              تسجيل الخروج
            </a>
          </div>
        </aside>

        {/* ══════════════════════════════════════════════════════════════════
            TOP NAV – Fixed
        ══════════════════════════════════════════════════════════════════ */}
        <header style={{
          position: 'fixed', top: 0, left: 0, right: '18rem', height: 64, zIndex: 30,
          background: C.surfaceContainerLowest, borderBottom: `1px solid ${C.outlineVariant}`,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 2rem',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', width: 360 }}>
            <span className="mat-icon" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: C.outline, fontSize: 18, pointerEvents: 'none' }}>search</span>
            <input
              placeholder="بحث سريع بالاسم أو اسم المستخدم..."
              style={{
                width: '100%', height: 40, paddingRight: 40, paddingLeft: 36,
                background: C.background, border: `1px solid ${C.outlineVariant}`,
                borderRadius: 8, fontSize: 13, color: C.onSurface,
                outline: 'none', fontFamily: 'inherit',
              }}
            />
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 10, color: C.outline, background: C.surfaceContainer, padding: '2px 6px', borderRadius: 4, border: `1px solid ${C.outlineVariant}60`, fontFamily: 'monospace' }}>⌘K</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/years')}
              style={{ height: 36, padding: '0 14px', border: `1px solid ${C.outlineVariant}`, borderRadius: 8, background: C.surfaceContainerLowest, color: C.onSurface, fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', transition: 'all 0.15s' }}
              className="ya-active"
            >
              <span className="mat-icon" style={{ fontSize: 16, color: C.secondary }}>arrow_forward</span>
              العودة للنظام
            </button>

            <div style={{ width: 1, height: 24, background: C.outlineVariant }} />

            {[
              { icon: 'notifications', title: 'الإشعارات', badge: true },
              { icon: 'help', title: 'المساعدة' },
              { icon: 'tune', title: 'الإعدادات' },
            ].map((btn) => (
              <button key={btn.icon} title={btn.title} style={{ position: 'relative', width: 36, height: 36, borderRadius: 8, border: 'none', background: 'transparent', color: C.onSurfaceVariant, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow; (e.currentTarget as HTMLElement).style.color = C.secondary; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.onSurfaceVariant; }}
              >
                <span className="mat-icon" style={{ fontSize: 22 }}>{btn.icon}</span>
                {btn.badge && <span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: '50%', background: C.secondary, border: `2px solid ${C.surfaceContainerLowest}` }} />}
              </button>
            ))}

            <div style={{ width: 1, height: 24, background: C.outlineVariant }} />

            {/* Admin profile */}
            <div className="flex items-center gap-2">
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: C.primary, color: C.secondaryFixed, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                {currentUser?.name?.[0] || 'م'}
              </div>
              <div className="flex flex-col" style={{ textAlign: 'right' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: C.onSurface }}>{currentUser?.name}</span>
                <span style={{ fontSize: 11, color: C.onSurfaceVariant }}>المشرف العام للنظام</span>
              </div>
            </div>
          </div>
        </header>

        {/* ══════════════════════════════════════════════════════════════════
            MAIN CANVAS
        ══════════════════════════════════════════════════════════════════ */}
        <main style={{ marginRight: '18rem', paddingTop: 80, paddingBottom: 40, paddingLeft: '2rem', paddingRight: '2rem', minHeight: '100vh' }}>
          <div style={{ maxWidth: 1340, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Breadcrumb */}
            <nav className="flex items-center gap-2" style={{ fontSize: 12, color: C.onSurfaceVariant }}>
              <a href="/years" style={{ color: C.onSurfaceVariant, textDecoration: 'none' }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = C.secondary} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = C.onSurfaceVariant}>بوابة الإدارة</a>
              <span className="mat-icon" style={{ fontSize: 12 }}>arrow_back_ios</span>
              <span style={{ color: C.onSurface, fontWeight: 600 }}>إدارة حسابات المدرسين والمساعدين</span>
            </nav>

            {/* Page Header */}
            <div style={{ background: C.surfaceContainerLowest, border: `1px solid ${C.outlineVariant}70`, borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 5, background: C.secondary }} />
              <div className="flex items-start gap-4" style={{ paddingRight: 4 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: `${C.secondaryFixed}80`, border: `1px solid ${C.secondaryFixedDim}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span className="mat-icon mat-icon-fill" style={{ fontSize: 24, color: C.secondary }}>manage_accounts</span>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 style={{ fontSize: 22, fontWeight: 700, color: C.primary, margin: 0 }}>إدارة حسابات المدرسين والمساعدين</h1>
                    <span style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', fontSize: 11, padding: '2px 10px', borderRadius: 999, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#059669', display: 'inline-block' }} />
                      جلسة تفعيل فورية
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: C.onSurfaceVariant, margin: '4px 0 0' }}>
                    إنشاء وإدارة حسابات المدرسين والمساعدين وتعيين الصلاحيات الكاملة لكل دور
                  </p>
                </div>
              </div>
              {/* Stats */}
              <div className="flex items-center gap-3" style={{ flexShrink: 0 }}>
                {[
                  { label: 'مدرسين', value: adminCount, icon: 'school', color: C.secondary, bg: C.secondaryFixed },
                  { label: 'مساعدين', value: assistantCount, icon: 'support_agent', color: '#7c3aed', bg: '#ede9fe' },
                  { label: 'إجمالي', value: users.length, icon: 'group', color: C.onSurfaceVariant, bg: C.surfaceContainer },
                ].map(s => (
                  <div key={s.label} style={{ background: s.bg, borderRadius: 10, padding: '10px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 72 }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 20, color: s.color }}>{s.icon}</span>
                    <span style={{ fontSize: 22, fontWeight: 800, color: C.primary, lineHeight: 1.2 }}>{s.value}</span>
                    <span style={{ fontSize: 11, color: C.onSurfaceVariant }}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Alerts */}
            {error && (
              <div style={{ background: C.errorContainer, border: `1px solid ${C.error}40`, borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: C.onErrorContainer }}>
                <span className="mat-icon" style={{ fontSize: 20, color: C.error }}>error</span>
                {error}
                <button onClick={() => setError('')} style={{ marginRight: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: C.error, fontSize: 20, lineHeight: 1 }}>&times;</button>
              </div>
            )}
            {success && (
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#065f46' }}>
                <span className="mat-icon" style={{ fontSize: 20, color: '#059669' }}>check_circle</span>
                {success}
                <button onClick={() => setSuccess('')} style={{ marginRight: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#059669', fontSize: 20, lineHeight: 1 }}>&times;</button>
              </div>
            )}

            {/* ── Two Column Grid ──────────────────────────────────────────── */}
            <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: 20 }}>

              {/* ── SECTION 1: Create Account Form ─────────────────────────── */}
              <section style={{ background: C.surfaceContainerLowest, border: `1px solid ${C.outlineVariant}80`, borderRadius: 12, padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Section header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${C.outlineVariant}50`, paddingBottom: 12 }}>
                  <div className="flex items-center gap-3">
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: C.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span className="mat-icon mat-icon-fill" style={{ fontSize: 18, color: C.onSecondary }}>person_add</span>
                    </div>
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 700, color: C.primary, margin: 0 }}>إنشاء حساب جديد</h2>
                      <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>إضافة مدرس أو مساعد للمنظومة</p>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: C.error, background: `${C.errorContainer}60`, padding: '3px 8px', borderRadius: 6 }}>الحقول (*) إلزامية</span>
                </div>

                <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Full Name */}
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 6 }}>
                      الاسم الكامل *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <span className="mat-icon" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: C.outline, pointerEvents: 'none' }}>badge</span>
                      <input
                        value={name} onChange={e => setName(e.target.value)}
                        placeholder="مثال: أ. محمود مجدي السيد"
                        required
                        style={{ width: '100%', height: 40, paddingRight: 40, paddingLeft: 12, border: `1px solid ${C.outlineVariant}`, borderRadius: 8, fontSize: 13, color: C.onSurface, background: 'white', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
                        onFocus={e => (e.target as HTMLElement).style.borderColor = C.secondary}
                        onBlur={e => (e.target as HTMLElement).style.borderColor = C.outlineVariant}
                      />
                    </div>
                  </div>

                  {/* Username */}
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 6 }}>اسم المستخدم (Username) *</label>
                    <div style={{ position: 'relative' }}>
                      <span className="mat-icon" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: C.outline, pointerEvents: 'none' }}>alternate_email</span>
                      <input
                        value={username} onChange={e => setUsername(e.target.value.toLowerCase())}
                        placeholder="username_en"
                        required dir="ltr"
                        style={{ width: '100%', height: 40, paddingRight: 40, paddingLeft: 12, border: `1px solid ${C.outlineVariant}`, borderRadius: 8, fontSize: 13, color: C.onSurface, background: 'white', outline: 'none', fontFamily: 'monospace', boxSizing: 'border-box', textAlign: 'left', transition: 'border-color 0.15s' }}
                        onFocus={e => (e.target as HTMLElement).style.borderColor = C.secondary}
                        onBlur={e => (e.target as HTMLElement).style.borderColor = C.outlineVariant}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 6 }}>كلمة المرور المؤقتة *</label>
                    <div style={{ position: 'relative' }}>
                      <span className="mat-icon" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: C.outline, pointerEvents: 'none' }}>key</span>
                      <input
                        value={password} onChange={e => setPassword(e.target.value)}
                        type={showPassword ? 'text' : 'password'}
                        placeholder="EduPass#2025!"
                        required dir="ltr"
                        style={{ width: '100%', height: 40, paddingRight: 40, paddingLeft: 40, border: `1px solid ${C.outlineVariant}`, borderRadius: 8, fontSize: 13, color: C.onSurface, background: 'white', outline: 'none', fontFamily: 'monospace', boxSizing: 'border-box', textAlign: 'left', transition: 'border-color 0.15s' }}
                        onFocus={e => (e.target as HTMLElement).style.borderColor = C.secondary}
                        onBlur={e => (e.target as HTMLElement).style.borderColor = C.outlineVariant}
                      />
                      <button type="button" onClick={() => setShowPassword(p => !p)} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.outline, lineHeight: 1, padding: 0 }}>
                        <span className="mat-icon" style={{ fontSize: 18 }}>{showPassword ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Role */}
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 8 }}>نوع الحساب *</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[
                        { value: 'admin', label: 'مدرس / مدير', icon: 'school', desc: 'صلاحيات كاملة' },
                        { value: 'assistant', label: 'مساعد', icon: 'support_agent', desc: 'صلاحيات محدودة' },
                      ].map(opt => (
                        <label key={opt.value} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12, borderRadius: 10, border: `2px solid ${role === opt.value ? C.secondary : C.outlineVariant}`, background: role === opt.value ? C.surfaceContainerLow : 'white', cursor: 'pointer', transition: 'all 0.15s' }}>
                          <input type="radio" name="role" value={opt.value} checked={role === (opt.value as any)} onChange={() => setRole(opt.value as any)} style={{ display: 'none' }} />
                          <div className="flex items-center justify-between">
                            <span className="mat-icon mat-icon-fill" style={{ fontSize: 20, color: role === opt.value ? C.secondary : C.onSurfaceVariant }}>{opt.icon}</span>
                            {role === opt.value && <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.secondary, display: 'inline-block' }} />}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: role === opt.value ? C.secondary : C.onSurface }}>{opt.label}</div>
                            <div style={{ fontSize: 11, color: C.outline }}>{opt.desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Subscription validity (admin/teacher only) */}
                  {role === 'admin' && (
                    <div style={{ background: C.surfaceContainerLow, borderRadius: 10, padding: 12, border: `1px solid ${C.outlineVariant}60`, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: C.onSurface, display: 'block' }}>مدة صلاحية الاشتراك *</label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setValidityType('LIFETIME')}
                          style={{
                            padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                            border: `2px solid ${validityType === 'LIFETIME' ? '#059669' : C.outlineVariant}`,
                            background: validityType === 'LIFETIME' ? '#ecfdf5' : 'white',
                            color: validityType === 'LIFETIME' ? '#065f46' : C.onSurface,
                          }}
                        >
                          مدى الحياة
                        </button>
                        <button
                          type="button"
                          onClick={() => setValidityType('TIME_LIMITED')}
                          style={{
                            padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                            border: `2px solid ${validityType === 'TIME_LIMITED' ? C.secondary : C.outlineVariant}`,
                            background: validityType === 'TIME_LIMITED' ? C.secondaryFixed : 'white',
                            color: validityType === 'TIME_LIMITED' ? C.secondary : C.onSurface,
                          }}
                        >
                          محدد المدة
                        </button>
                      </div>
                      {validityType === 'TIME_LIMITED' && (
                        <>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                            {[
                              { id: '1_MONTH', label: 'شهر' },
                              { id: 'FULL_TERM', label: 'ترم' },
                              { id: 'FULL_YEAR', label: 'سنة' },
                              { id: 'CUSTOM', label: 'تاريخ' },
                            ].map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setDurationPreset(p.id as any)}
                                style={{
                                  padding: '6px 4px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                                  border: `1px solid ${durationPreset === p.id ? C.secondary : C.outlineVariant}`,
                                  background: durationPreset === p.id ? C.secondary : 'white',
                                  color: durationPreset === p.id ? 'white' : C.onSurface,
                                }}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                          {durationPreset === 'CUSTOM' && (
                            <input
                              type="date"
                              value={customExpiryDate}
                              onChange={e => setCustomExpiryDate(e.target.value)}
                              style={{ width: '100%', height: 36, padding: '0 10px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, fontSize: 12, fontFamily: 'monospace', background: 'white' }}
                            />
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Teacher link (assistant only) */}
                  {role === 'assistant' && (
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 6 }}>المدرس المرتبط *</label>
                      <div style={{ position: 'relative' }}>
                        <span className="mat-icon" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: C.outline, pointerEvents: 'none' }}>link</span>
                        <select
                          value={teacherUsername} onChange={e => setTeacherUsername(e.target.value)}
                          style={{ width: '100%', height: 40, paddingRight: 40, paddingLeft: 12, border: `1px solid ${C.outlineVariant}`, borderRadius: 8, fontSize: 13, color: C.onSurface, background: 'white', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', appearance: 'none', cursor: 'pointer' }}
                          onFocus={e => (e.target as HTMLElement).style.borderColor = C.secondary}
                          onBlur={e => (e.target as HTMLElement).style.borderColor = C.outlineVariant}
                        >
                          <option value="">اختر مدرسًا للربط</option>
                          {teacherOptions.map((u: any) => (
                            <option key={u.username} value={u.username}>{u.name} ({u.username})</option>
                          ))}
                        </select>
                        <span className="mat-icon" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: C.outline, pointerEvents: 'none' }}>expand_more</span>
                      </div>
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ height: 44, background: saving ? C.outline : C.primary, color: C.onSecondary, borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s', boxShadow: saving ? 'none' : '0 2px 8px rgba(9,20,38,0.2)' }}
                    className="ya-active"
                  >
                    {saving
                      ? <><span style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block' }} className="ya-spin" />جاري إنشاء الحساب...</>
                      : <><span className="mat-icon mat-icon-fill" style={{ fontSize: 20, color: C.secondaryFixed }}>check_circle</span>إنشاء الحساب وتفعيل الصلاحيات</>
                    }
                  </button>
                </form>
              </section>

              {/* ── SECTION 2: Accounts List ────────────────────────────────── */}
              <section style={{ background: C.surfaceContainerLowest, border: `1px solid ${C.outlineVariant}80`, borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {/* Table header */}
                <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.outlineVariant}60`, background: C.surfaceContainerLow, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div className="flex items-center gap-3">
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: C.surfaceContainer, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span className="mat-icon mat-icon-fill" style={{ fontSize: 18, color: C.primary }}>group</span>
                    </div>
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 700, color: C.primary, margin: 0 }}>الحسابات الحالية</h2>
                      <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>جميع المدرسين والمساعدين المسجلين في المنظومة</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: 12, color: C.onSurfaceVariant, background: C.surfaceContainer, padding: '4px 12px', borderRadius: 999, border: `1px solid ${C.outlineVariant}` }}>{users.length} حساب مسجل</span>
                    <button onClick={loadUsers} style={{ width: 36, height: 36, border: `1px solid ${C.outlineVariant}`, borderRadius: 8, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.onSurfaceVariant, transition: 'all 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'white'}
                      title="تحديث القائمة"
                    >
                      <span className="mat-icon" style={{ fontSize: 18 }}>refresh</span>
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div style={{ overflowX: 'auto', flex: 1 }} className="ya-scrollbar">
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                    <thead>
                      <tr style={{ background: C.surface, borderBottom: `1px solid ${C.outlineVariant}50` }}>
                        {['المستخدم والدور', 'اسم المستخدم', 'الحساب المرتبط', 'السنتر', 'الاشتراك والمتبقي', 'الصلاحيات', 'الإجراءات'].map(h => (
                          <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, color: C.onSurfaceVariant, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ padding: '48px 24px', textAlign: 'center', color: C.outline, fontSize: 14 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                              <span className="mat-icon" style={{ fontSize: 40, color: C.outlineVariant }}>person_off</span>
                              <p style={{ margin: 0 }}>لا توجد حسابات مسجلة بعد</p>
                              <p style={{ margin: 0, fontSize: 12 }}>ابدأ بإنشاء أول حساب من النموذج المجاور</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        users.map((u: any, i: number) => (
                          <tr
                            key={u.username}
                            style={{ borderBottom: `1px solid ${C.outlineVariant}40`, transition: 'background 0.1s' }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                          >
                            {/* Name + avatar */}
                            <td style={{ padding: '12px 16px' }}>
                              <div className="flex items-center gap-3">
                                <div style={{ width: 38, height: 38, borderRadius: 10, background: u.role === 'admin' ? C.secondaryFixed : '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, color: u.role === 'admin' ? C.secondary : '#7c3aed', flexShrink: 0 }}>
                                  {u.name?.[0] || '?'}
                                </div>
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>{u.name}</div>
                                  <div style={{ fontSize: 11, color: C.onSurfaceVariant }}>{u.role === 'admin' ? 'مدرس / مدير' : 'مساعد'}</div>
                                </div>
                              </div>
                            </td>
                            {/* username */}
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{ fontFamily: 'monospace', fontSize: 12, background: C.surfaceContainerLow, padding: '4px 8px', borderRadius: 6, color: C.onSurface }}>{u.username}</span>
                            </td>
                            {/* linked teacher */}
                            <td style={{ padding: '12px 16px', fontSize: 12, color: u.role === 'assistant' && u.teacherUsername ? C.secondary : C.outline }}>
                              {u.role === 'assistant' && u.teacherUsername
                                ? <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="mat-icon" style={{ fontSize: 14 }}>link</span>{u.teacherUsername}</span>
                                : <span style={{ color: C.outlineVariant }}>—</span>
                              }
                            </td>
                            {/* center */}
                            <td style={{ padding: '12px 16px', fontSize: 12 }}>
                              {u.linkedCenter
                                ? <span style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>{u.linkedCenter}</span>
                                : <span style={{ color: C.outlineVariant }}>—</span>
                              }
                            </td>
                            {/* subscription & remaining days */}
                            <td style={{ padding: '12px 16px', fontSize: 11 }}>
                              {u.status === 'SUSPENDED' ? (
                                <span style={{ background: C.errorContainer, color: C.error, padding: '3px 8px', borderRadius: 6, fontWeight: 700, display: 'inline-block' }}>موقوف</span>
                              ) : u.role === 'assistant' ? (
                                <span style={{ color: C.onSurfaceVariant }}>يتبع اشتراك {u.teacherUsername || 'المدرس'}</span>
                              ) : u.validityType === 'TIME_LIMITED' ? (
                                u.isExpired ? (
                                  <div>
                                    <span style={{ background: C.errorContainer, color: C.error, padding: '3px 8px', borderRadius: 6, fontWeight: 700, display: 'inline-block' }}>منتهي الصلاحية</span>
                                    {u.validityExpiresAt && (
                                      <div style={{ color: C.outline, fontSize: 10, marginTop: 2, fontFamily: 'monospace' }}>
                                        انتهى: {new Date(u.validityExpiresAt).toLocaleDateString('ar-EG')}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div>
                                    <span style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '3px 8px', borderRadius: 6, fontWeight: 700, display: 'inline-block' }}>
                                      متبقي: {u.remainingDays ?? 0} يوم
                                    </span>
                                    {u.validityExpiresAt && (
                                      <div style={{ color: C.onSurfaceVariant, fontSize: 10, marginTop: 2, fontFamily: 'monospace' }}>
                                        حتى: {new Date(u.validityExpiresAt).toLocaleDateString('ar-EG')}
                                      </div>
                                    )}
                                  </div>
                                )
                              ) : (
                                <span style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '3px 8px', borderRadius: 6, fontWeight: 700, display: 'inline-block' }}>
                                  مدى الحياة
                                </span>
                              )}
                            </td>
                            {/* role badge */}
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
                                background: u.role === 'admin' ? C.secondaryFixed : '#ede9fe',
                                color: u.role === 'admin' ? C.secondary : '#7c3aed',
                                border: `1px solid ${u.role === 'admin' ? C.secondaryFixedDim : '#ddd6fe'}`,
                              }}>
                                <span className="mat-icon mat-icon-fill" style={{ fontSize: 13 }}>{u.role === 'admin' ? 'shield' : 'support_agent'}</span>
                                {u.role === 'admin' ? 'مدرس' : 'مساعد'}
                              </span>
                            </td>
                            {/* actions */}
                            <td style={{ padding: '12px 16px' }}>
                              <div className="flex items-center gap-1.5">
                                <button title="تجديد / تعديل الاشتراك" onClick={() => openEditSub(u)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.outlineVariant}`, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.secondary, transition: 'all 0.15s' }}>
                                  <span className="mat-icon" style={{ fontSize: 15 }}>schedule</span>
                                </button>
                                <button title={u.status === 'SUSPENDED' ? 'إعادة تفعيل الحساب' : 'إيقاف الحساب'} onClick={() => handleToggleUserStatus(u)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.outlineVariant}`, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: u.status === 'SUSPENDED' ? '#059669' : C.error, transition: 'all 0.15s' }}>
                                  <span className="mat-icon" style={{ fontSize: 15 }}>{u.status === 'SUSPENDED' ? 'check_circle' : 'block'}</span>
                                </button>
                                <button title="ربط بسنتر" onClick={() => openLinkCenter(u)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.outlineVariant}`, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669', transition: 'all 0.15s' }}>
                                  <span className="mat-icon" style={{ fontSize: 15 }}>apartment</span>
                                </button>
                                <button title="تسجيل دفعة" onClick={() => openPayment(u)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.outlineVariant}`, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.onSurfaceVariant, transition: 'all 0.15s' }}>
                                  <span className="mat-icon" style={{ fontSize: 15 }}>payments</span>
                                </button>
                                {!u.isSuperAdmin && (
                                  <button title="حذف الحساب" onClick={() => handleDeleteUser(u)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.errorContainer}`, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.error, transition: 'all 0.15s' }}>
                                    <span className="mat-icon" style={{ fontSize: 15 }}>delete</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table footer */}
                {users.length > 0 && (
                  <div style={{ padding: '12px 16px', borderTop: `1px solid ${C.outlineVariant}60`, background: C.surfaceContainerLow, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: C.onSurfaceVariant }}>
                    <span>عرض {users.length} حساب من إجمالي {users.length} حساب مسجل</span>
                    <div className="flex items-center gap-2">
                      <span style={{ background: C.secondaryFixed, color: C.secondary, borderRadius: 999, padding: '2px 10px', fontWeight: 600, fontSize: 11 }}>مدرسين: {adminCount}</span>
                      <span style={{ background: '#ede9fe', color: '#7c3aed', borderRadius: 999, padding: '2px 10px', fontWeight: 600, fontSize: 11 }}>مساعدين: {assistantCount}</span>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>

        {/* ══════════════════════════════════════════════════════════════════
            CONFIRMATION MODAL
        ══════════════════════════════════════════════════════════════════ */}
        {confirmModal && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(9,20,38,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setConfirmModal(false); }}
          >
            <div style={{ background: C.surfaceContainerLowest, borderRadius: 16, maxWidth: 460, width: '100%', border: `1px solid ${C.outlineVariant}`, boxShadow: '0 20px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
              {/* Modal header */}
              <div style={{ padding: '20px 24px', borderBottom: `1px solid ${C.outlineVariant}60`, background: `${C.surfaceContainerLow}50`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: `${C.secondary}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 22, color: C.secondary }}>verified</span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: C.primary, margin: 0 }}>تأكيد إنشاء الحساب</h3>
                    <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>مراجعة بيانات الحساب قبل الإصدار</p>
                  </div>
                </div>
                <button onClick={() => setConfirmModal(false)} style={{ width: 32, height: 32, borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: C.outline, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, lineHeight: 1 }}>
                  <span className="mat-icon" style={{ fontSize: 20 }}>close</span>
                </button>
              </div>
              {/* Modal body */}
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: C.surfaceContainerLow, borderRadius: 12, border: `1px solid ${C.outlineVariant}60`, padding: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                    {[
                      { label: 'الاسم الكامل', value: name },
                      { label: 'اسم المستخدم', value: username, mono: true },
                      { label: 'نوع الحساب', value: role === 'admin' ? 'مدرس / مدير' : 'مساعد' },
                      ...(role === 'admin' ? [{ label: 'الاشتراك', value: validityType === 'LIFETIME' ? 'مدى الحياة' : durationPreset === '1_MONTH' ? 'شهر واحد' : durationPreset === 'FULL_TERM' ? 'فصل دراسي' : durationPreset === 'FULL_YEAR' ? 'سنة دراسية' : customExpiryDate }] : []),
                      ...(role === 'assistant' ? [{ label: 'المدرس المرتبط', value: teacherUsername, mono: true }] : []),
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: `1px solid ${C.outlineVariant}30` }}>
                        <span style={{ color: C.onSurfaceVariant }}>{row.label}:</span>
                        <span style={{ fontWeight: 700, color: row.mono ? C.secondary : C.primary, fontFamily: row.mono ? 'monospace' : 'inherit' }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 12px', display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#92400e' }}>
                  <span className="mat-icon" style={{ fontSize: 18, color: '#b45309', flexShrink: 0 }}>info</span>
                  <span>سيتم إنشاء الحساب ومنح الصلاحيات فوراً. تأكد من صحة البيانات قبل المتابعة.</span>
                </div>
              </div>
              {/* Modal footer */}
              <div style={{ padding: '16px 24px', borderTop: `1px solid ${C.outlineVariant}60`, background: `${C.surfaceContainerLow}30`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button onClick={() => setConfirmModal(false)} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, background: 'white', color: C.onSurface, fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = C.surfaceContainerLow}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'white'}
                >
                  مراجعة البيانات
                </button>
                <button onClick={confirmCreate} style={{ height: 36, padding: '0 20px', borderRadius: 8, border: 'none', background: C.secondary, color: C.onSecondary, fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s', boxShadow: '0 2px 8px rgba(0,81,213,0.3)' }}
                  className="ya-active"
                >
                  <span className="mat-icon" style={{ fontSize: 16 }}>rocket_launch</span>
                  تأكيد وإنشاء الآن
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            MODAL: تعديل وتمديد الاشتراك
        ══════════════════════════════════════════════════════════════════ */}
        {editSubModal && editSubUser && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(9,20,38,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setEditSubModal(false); }}
          >
            <div style={{ background: C.surfaceContainerLowest, borderRadius: 16, maxWidth: 440, width: '100%', border: `1px solid ${C.outlineVariant}`, boxShadow: '0 20px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
              <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.outlineVariant}60`, background: C.surfaceContainerLow, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: C.primary, margin: 0 }}>تمديد وتعديل اشتراك الحساب</h3>
                  <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>{editSubUser.name} ({editSubUser.username})</p>
                </div>
                <button onClick={() => setEditSubModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: C.outline }}>
                  <span className="mat-icon" style={{ fontSize: 20 }}>close</span>
                </button>
              </div>
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setEditStatus('ACTIVE')}
                    style={{
                      padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      border: `2px solid ${editStatus === 'ACTIVE' ? '#059669' : C.outlineVariant}`,
                      background: editStatus === 'ACTIVE' ? '#ecfdf5' : 'white',
                      color: editStatus === 'ACTIVE' ? '#065f46' : C.onSurface,
                    }}
                  >
                    حساب نشط
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStatus('SUSPENDED')}
                    style={{
                      padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      border: `2px solid ${editStatus === 'SUSPENDED' ? C.error : C.outlineVariant}`,
                      background: editStatus === 'SUSPENDED' ? C.errorContainer : 'white',
                      color: editStatus === 'SUSPENDED' ? C.error : C.onSurface,
                    }}
                  >
                    موقوف مؤقتاً
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setEditValidityType('LIFETIME')}
                    style={{
                      padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      border: `2px solid ${editValidityType === 'LIFETIME' ? '#059669' : C.outlineVariant}`,
                      background: editValidityType === 'LIFETIME' ? '#ecfdf5' : 'white',
                      color: editValidityType === 'LIFETIME' ? '#065f46' : C.onSurface,
                    }}
                  >
                    مدى الحياة
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditValidityType('TIME_LIMITED')}
                    style={{
                      padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      border: `2px solid ${editValidityType === 'TIME_LIMITED' ? C.secondary : C.outlineVariant}`,
                      background: editValidityType === 'TIME_LIMITED' ? C.secondaryFixed : 'white',
                      color: editValidityType === 'TIME_LIMITED' ? C.secondary : C.onSurface,
                    }}
                  >
                    محدد المدة
                  </button>
                </div>
                {editValidityType === 'TIME_LIMITED' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                      {[
                        { id: '1_MONTH', label: '+ شهر' },
                        { id: 'FULL_TERM', label: '+ ترم' },
                        { id: 'FULL_YEAR', label: '+ سنة' },
                        { id: 'CUSTOM', label: 'تاريخ' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setEditDurationPreset(p.id as any)}
                          style={{
                            padding: '6px 4px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                            border: `1px solid ${editDurationPreset === p.id ? C.secondary : C.outlineVariant}`,
                            background: editDurationPreset === p.id ? C.secondary : 'white',
                            color: editDurationPreset === p.id ? 'white' : C.onSurface,
                          }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    {editDurationPreset === 'CUSTOM' && (
                      <input
                        type="date"
                        value={editCustomDate}
                        onChange={e => setEditCustomDate(e.target.value)}
                        style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, fontSize: 12, fontFamily: 'monospace' }}
                      />
                    )}
                  </div>
                )}
              </div>
              <div style={{ padding: '14px 24px', borderTop: `1px solid ${C.outlineVariant}60`, background: `${C.surfaceContainerLow}30`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button onClick={() => setEditSubModal(false)} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, background: 'white', color: C.onSurface, fontSize: 13, cursor: 'pointer' }}>إلغاء</button>
                <button
                  onClick={confirmEditSub}
                  disabled={editSubSaving}
                  style={{ height: 36, padding: '0 20px', borderRadius: 8, border: 'none', background: C.secondary, color: 'white', fontSize: 13, fontWeight: 700, cursor: editSubSaving ? 'not-allowed' : 'pointer' }}
                >
                  {editSubSaving ? 'جاري الحفظ...' : 'حفظ وتطبيق'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            MODAL: ربط السنتر
        ══════════════════════════════════════════════════════════════════ */}
        {linkCenterModal && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(9,20,38,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setLinkCenterModal(false); }}
          >
            <div style={{ background: C.surfaceContainerLowest, borderRadius: 16, maxWidth: 420, width: '100%', border: `1px solid ${C.outlineVariant}`, boxShadow: '0 20px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
              {/* Header */}
              <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.outlineVariant}60`, background: '#ecfdf580', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 20, color: '#059669' }}>apartment</span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: C.primary, margin: 0 }}>ربط بسنتر</h3>
                    <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>{linkCenterUser?.name}</p>
                  </div>
                </div>
                <button onClick={() => setLinkCenterModal(false)} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: C.outline, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="mat-icon" style={{ fontSize: 20 }}>close</span>
                </button>
              </div>
              {/* Body */}
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p style={{ fontSize: 13, color: C.onSurfaceVariant, margin: 0 }}>اختر السنتر المسجل لدينا لربطه بهذا المدرس:</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {registeredCenters.map(center => (
                    <button
                      key={center}
                      onClick={() => setSelectedCenter(center)}
                      style={{
                        padding: '10px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s', textAlign: 'right', display: 'flex', alignItems: 'center', gap: 6,
                        border: `2px solid ${selectedCenter === center ? '#059669' : C.outlineVariant}`,
                        background: selectedCenter === center ? '#ecfdf5' : 'white',
                        color: selectedCenter === center ? '#065f46' : C.onSurface,
                      }}
                    >
                      <span className="mat-icon mat-icon-fill" style={{ fontSize: 16, color: selectedCenter === center ? '#059669' : C.outline }}>apartment</span>
                      {center}
                    </button>
                  ))}
                </div>
                {selectedCenter && (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#065f46', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 16 }}>check_circle</span>
                    سيتم ربط <strong>{linkCenterUser?.name}</strong> بـ <strong>{selectedCenter}</strong>
                  </div>
                )}
              </div>
              {/* Footer */}
              <div style={{ padding: '14px 24px', borderTop: `1px solid ${C.outlineVariant}60`, background: `${C.surfaceContainerLow}30`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button onClick={() => setLinkCenterModal(false)} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, background: 'white', color: C.onSurface, fontSize: 13, cursor: 'pointer' }}>إلغاء</button>
                <button
                  onClick={confirmLinkCenter}
                  disabled={!selectedCenter || linkSaving}
                  style={{ height: 36, padding: '0 20px', borderRadius: 8, border: 'none', background: selectedCenter && !linkSaving ? '#059669' : C.outline, color: 'white', fontSize: 13, fontWeight: 700, cursor: selectedCenter && !linkSaving ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s' }}
                  className="ya-active"
                >
                  {linkSaving
                    ? <><span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block' }} className="ya-spin" />جاري الربط...</>
                    : <><span className="mat-icon" style={{ fontSize: 16 }}>link</span>تأكيد الربط</>
                  }
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            MODAL: حسابات (تسجيل دفعة)
        ══════════════════════════════════════════════════════════════════ */}
        {paymentModal && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(9,20,38,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setPaymentModal(false); }}
          >
            <div style={{ background: C.surfaceContainerLowest, borderRadius: 16, maxWidth: 400, width: '100%', border: `1px solid ${C.outlineVariant}`, boxShadow: '0 20px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
              {/* Header */}
              <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.outlineVariant}60`, background: `${C.secondaryFixed}60`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: C.secondaryFixed, border: `1px solid ${C.secondaryFixedDim}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 20, color: C.secondary }}>payments</span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: C.primary, margin: 0 }}>تسجيل دفعة</h3>
                    <p style={{ fontSize: 12, color: C.onSurfaceVariant, margin: 0 }}>{paymentUser?.name} — {paymentUser?.linkedCenter || 'غير مرتبط بسنتر'}</p>
                  </div>
                </div>
                <button onClick={() => setPaymentModal(false)} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: C.outline, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="mat-icon" style={{ fontSize: 20 }}>close</span>
                </button>
              </div>
              {/* Body */}
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* التاريخ والوقت تلقائي */}
                <div style={{ background: C.surfaceContainerLow, borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: `1px solid ${C.outlineVariant}50` }}>
                  <div className="flex items-center gap-2">
                    <span className="mat-icon" style={{ fontSize: 18, color: C.secondary }}>schedule</span>
                    <span style={{ fontSize: 12, color: C.onSurfaceVariant }}>التاريخ والوقت</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.primary, fontFamily: 'monospace' }}>
                    {new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })} — {new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {/* المبلغ */}
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, color: C.onSurface, display: 'block', marginBottom: 6 }}>المبلغ المدفوع (جنيه) *</label>
                  <div style={{ position: 'relative' }}>
                    <span className="mat-icon mat-icon-fill" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: C.secondary, pointerEvents: 'none' }}>payments</span>
                    <input
                      type="number"
                      min="1"
                      value={paymentAmount}
                      onChange={e => setPaymentAmount(e.target.value)}
                      placeholder="مثال: 500"
                      autoFocus
                      dir="ltr"
                      style={{ width: '100%', height: 48, paddingRight: 44, paddingLeft: 60, border: `2px solid ${C.secondary}`, borderRadius: 10, fontSize: 20, fontWeight: 700, color: C.primary, background: 'white', outline: 'none', fontFamily: 'monospace', boxSizing: 'border-box', textAlign: 'left', transition: 'border-color 0.15s' }}
                    />
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: C.onSurfaceVariant, fontWeight: 600 }}>جنيه</span>
                  </div>
                </div>
                {paymentAmount && Number(paymentAmount) > 0 && (
                  <div style={{ background: C.secondaryFixed, border: `1px solid ${C.secondaryFixedDim}`, borderRadius: 8, padding: '10px 14px', fontSize: 12, color: C.secondary, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="mat-icon mat-icon-fill" style={{ fontSize: 16 }}>info</span>
                    سيتم تسجيل دفعة <strong>{Number(paymentAmount).toLocaleString('ar-EG')} جنيه</strong> من المدرس <strong>{paymentUser?.name}</strong> للسنتر <strong>{paymentUser?.linkedCenter || '—'}</strong>
                  </div>
                )}
              </div>
              {/* Footer */}
              <div style={{ padding: '14px 24px', borderTop: `1px solid ${C.outlineVariant}60`, background: `${C.surfaceContainerLow}30`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button onClick={() => setPaymentModal(false)} style={{ height: 36, padding: '0 16px', borderRadius: 8, border: `1px solid ${C.outlineVariant}`, background: 'white', color: C.onSurface, fontSize: 13, cursor: 'pointer' }}>إلغاء</button>
                <button
                  onClick={confirmPayment}
                  disabled={!paymentAmount || paymentSaving}
                  style={{ height: 36, padding: '0 20px', borderRadius: 8, border: 'none', background: paymentAmount && !paymentSaving ? C.secondary : C.outline, color: 'white', fontSize: 13, fontWeight: 700, cursor: paymentAmount && !paymentSaving ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s', boxShadow: paymentAmount && !paymentSaving ? '0 2px 8px rgba(0,81,213,0.3)' : 'none' }}
                  className="ya-active"
                >
                  {paymentSaving
                    ? <><span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block' }} className="ya-spin" />جاري التسجيل...</>
                    : <><span className="mat-icon mat-icon-fill" style={{ fontSize: 16 }}>check_circle</span>تسجيل الدفعة</>
                  }
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
