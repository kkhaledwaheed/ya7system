'use client';

import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Calendar,
  ClipboardList,
  CreditCard,
  GraduationCap,
  MessageCircle,
  QrCode,
  School,
  Users,
  Wallet,
  FileText,
  LayoutDashboard,
  BarChart3,
} from 'lucide-react';

const systemStats = [
  { label: 'الطلاب', value: '360+', icon: Users },
  { label: 'المجموعات', value: '18', icon: GraduationCap },
  { label: 'السنوات', value: '04', icon: Calendar },
  { label: 'المالية', value: '24/7', icon: Wallet },
];

const featureCards = [
  {
    title: 'لوحة التحكم',
    text: 'لوحة مركزية تعرض ملخص الجداول والطلبات والتقارير في لحظة واحدة.',
    icon: LayoutDashboard,
  },
  {
    title: 'إدارة الطلاب',
    text: 'إضافة بيانات الطلاب، تتبع الصفوف، والدخول إلى كل ملف فردي مع الحضور والمالية.',
    icon: Users,
  },
  {
    title: 'إدارة المجموعات',
    text: 'ترتيب الطلاب في مجموعات حسب الصف والزمن والمستوى الدراسي.',
    icon: School,
  },
  {
    title: 'الامتحانات',
    text: 'إضافة امتحانات، رصد درجات، ومتابعة نتائج الطلاب عبر تقارير تفاعلية.',
    icon: ClipboardList,
  },
  {
    title: 'المالية',
    text: 'إدارة الاشتراكات، النقدية، التقارير اليومية، ومتابعة أموال الطلاب.',
    icon: CreditCard,
  },
  {
    title: 'الأولياء وواجهة الوالدين',
    text: 'بوابة بسيطة لمتابعة تقدم الطلاب وملفهم الأكاديمي والمالي.',
    icon: UserCardIcon,
  },
  {
    title: 'واتساب',
    text: 'إرسال رسائل وفتح قنوات تواصل مباشرة مع المجموعات عبر واتساب.',
    icon: MessageCircle,
  },
  {
    title: 'بطاقات QR',
    text: 'طباعة بطاقات ذكية للطلاب مع QR لتسهيل التعريف بالطالب.',
    icon: QrCode,
  },
];

const pageSystem = [
  { title: 'login', desc: 'صفحة تسجيل الدخول للوصول إلى النظام.' },
  { title: 'years', desc: 'اختيار السنة الدراسية الحالية.' },
  { title: 'terms', desc: 'اختيار الفصل الدراسي داخل العام.' },
  { title: 'dashboard', desc: 'لوحة تحكم للأكاديمية وإدارة البيانات.' },
  { title: 'students', desc: 'إدارة بيانات الطلاب وغالبية حركة النظام.' },
  { title: 'financials', desc: 'المتابعة المالية والاشتراكات وغيرها.' },
  { title: 'parent portal', desc: 'واجهة متابعة أولياء الأمور.' },
];

function UserCardIcon(props: any) {
  return <Users {...props} />;
}

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-zinc-950">
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 text-white">
        <div className="absolute left-0 top-0 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />

        <nav className="relative z-10 flex items-center justify-between px-6 py-5 lg:px-16">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-lg">
              <GraduationCap className="h-7 w-7" />
            </div>
            <div>
              <div className="text-xl font-black tracking-wide">YA EDU</div>
              <div className="text-[10px] font-bold text-blue-100">Academy Management System</div>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-sm font-black md:flex">
            <a className="hover:text-cyan-300" href="#overview">نبذة</a>
            <a className="hover:text-cyan-300" href="#features">المميزات</a>
            <a className="hover:text-cyan-300" href="#pages">نظام الصفحات</a>
            <a className="hover:text-cyan-300" href="#reports">التقارير</a>
          </div>

          <a href="/login" className="rounded-full border border-white/30 px-5 py-2 text-sm font-black transition hover:bg-white hover:text-blue-900">
            دخول النظام
          </a>
        </nav>

        <section className="relative z-10 grid min-h-[620px] items-center gap-10 px-6 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:px-16">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/50 bg-cyan-300/10 px-4 py-2 text-xs font-black text-cyan-100">
              <GraduationCap className="h-4 w-4" />
              نظام إدارة أكاديمي متكامل
            </div>

            <h1 className="text-5xl font-black leading-tight md:text-6xl">
              YA EDU
            </h1>
            <h2 className="mt-4 text-2xl font-black leading-relaxed text-blue-100 md:text-4xl">
              منظومة ذكية لإدارة الطلاب، الحضور، الاختبارات، والمالية
            </h2>

            <p className="mt-6 max-w-2xl text-sm leading-8 text-slate-200 md:text-base">
              منصة أكاديمية كاملة تتيح متابعة الطلبة، تنظيم الصفوف، إدارة المجموعات، تسجيل الدرجات، متابعة الاشتراكات، وتوفير تقارير موجزة للمدرسة وأولياء الأمور.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href="#features" className="rounded-2xl bg-white px-8 py-3 text-sm font-black text-blue-900 shadow-xl transition hover:bg-blue-50">
                استكشف المميزات
              </a>
              <a href="#pages" className="rounded-2xl border border-white/40 px-8 py-3 text-sm font-black text-white transition hover:bg-white/10">
                نظام الصفحات
              </a>
            </div>

            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-4 md:grid-cols-4">
              {systemStats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-center">
                      <Icon className="h-6 w-6 text-cyan-300" />
                    </div>
                    <div className="mt-3 text-center text-2xl font-black">{stat.value}</div>
                    <div className="text-center text-[10px] font-bold text-slate-300">{stat.label}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <section className="relative">
            <div className="rounded-[2.5rem] border border-white/20 bg-white/12 p-4 shadow-2xl backdrop-blur-xl">
              <div className="rounded-[2rem] border border-white/20 bg-slate-950/70 p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <div className="text-xs font-black text-cyan-200">لوحة التشغيل</div>
                    <div className="mt-1 text-2xl font-black text-white">YA EDU</div>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500">
                    <GraduationCap className="h-8 w-8 text-white" />
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {[
                    ['لوحة التحكم', 'dashboard'],
                    ['إدارة الطلاب', 'students'],
                    ['المالية', 'financials'],
                    ['الامتحانات', 'exams'],
                  ].map(([label, tag], idx) => (
                    <div key={label} className="flex items-center justify-between rounded-2xl bg-white/6 px-4 py-3">
                      <span className="font-black text-slate-200">{label}</span>
                      <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-[10px] font-black text-cyan-200">
                        {tag}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-blue-500 p-4">
                    <Calendar className="h-7 w-7 text-white" />
                    <div className="mt-4 text-2xl font-black text-white">24</div>
                    <div className="text-[10px] font-black text-blue-100">تقرير اليوم</div>
                  </div>
                  <div className="rounded-2xl bg-emerald-500 p-4">
                    <ClipboardList className="h-7 w-7 text-white" />
                    <div className="mt-4 text-2xl font-black text-white">07</div>
                    <div className="text-[10px] font-black text-green-50">اختبارات</div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-cyan-300/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-cyan-100">حالة النظام</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[78%] rounded-full bg-emerald-300" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </section>
      </section>

      <section id="overview" className="px-6 py-16 lg:px-16">
        <div className="mb-10 max-w-3xl">
          <div className="mb-3 text-sm font-black text-blue-700">نبذة عن المنصة</div>
          <h2 className="text-4xl font-black text-zinc-950">منصة YA EDU لإدارة التعليم</h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <School className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-xl font-black">الطلاب</h3>
            <p className="mt-3 text-sm leading-7 text-zinc-600">
              تتبع سجل كل طالب، صفه، مجموعته، وملفه الأكاديمي والمالي بشكل مخصص.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ClipboardList className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-xl font-black">الامتحانات</h3>
            <p className="mt-3 text-sm leading-7 text-zinc-600">
              إدارة اختبارات كاملة مع تسجيل الدرجات، استخراج التقارير، ومتابعة الأداء.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-sm border border-slate-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <Wallet className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-xl font-black">المالية</h3>
            <p className="mt-3 text-sm leading-7 text-zinc-600">
              تنظيم الاشتراكات والمعاملات، المتأخرات، وتقارير المستحقات والدفعات.
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="bg-white px-6 py-16 lg:px-16">
        <div className="mb-10 flex items-end justify-between gap-5">
          <div>
            <div className="mb-3 text-sm font-black text-blue-700">المميزات الرئيسية</div>
            <h2 className="text-4xl font-black text-zinc-950">نظام شامل لكل العمليات</h2>
          </div>
          <div className="hidden rounded-full border border-blue-200 px-5 py-2 text-xs font-black text-blue-700 md:block">
            YA EDU / MODULES
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="rounded-3xl border border-slate-100 bg-slate-50 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-black text-zinc-950">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-600">{feature.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="pages" className="px-6 py-16 lg:px-16">
        <div className="mb-10">
          <div className="mb-3 text-sm font-black text-blue-700">نظام الصفحات</div>
          <h2 className="text-4xl font-black text-zinc-950">مسار العمل داخل المنصة</h2>
        </div>

        <div className="grid gap-4">
          {pageSystem.map((page, index) => (
            <div key={page.title} className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <span className="font-black">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <div className="flex-1">
                <div className="text-lg font-black text-zinc-950">{page.title}</div>
                <div className="text-sm text-zinc-600">{page.desc}</div>
              </div>
              <ArrowLeft className="h-5 w-5 text-blue-700" />
            </div>
          ))}
        </div>
      </section>

      <section id="reports" className="bg-slate-950 px-6 py-16 text-white lg:px-16">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <div className="mb-3 text-sm font-black text-cyan-300">التقارير والمرئيات</div>
            <h2 className="text-4xl font-black leading-relaxed">
              تقارير تفاعلية وتقارير طباعة كاملة
            </h2>
            <p className="mt-5 text-sm leading-8 text-slate-300">
              يسهل النظام توليد تقارير الحضور، الغياب، الدرجات، الواجبات، الاشتراكات، والرسوم، مع دعم الطباعة لتوصيل التقارير في شكل رسمي ومريح.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/10 p-4">
                <FileText className="h-7 w-7 text-cyan-300" />
                <div className="mt-4 text-xl font-black">تقارير</div>
                <div className="text-xs text-slate-400">الحضور، الغياب، الإنجاز</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <BarChart3 className="h-7 w-7 text-emerald-300" />
                <div className="mt-4 text-xl font-black">إحصائيات</div>
                <div className="text-xs text-slate-400">تحليل الأداء والنشاط</div>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/8 p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-black text-cyan-300">تقرير الأداء</div>
                <div className="mt-2 text-3xl font-black">الأسبوع الحالي</div>
              </div>
              <div className="rounded-full border border-emerald-300 px-4 py-2 text-xs font-black text-emerald-300">
                نشط
              </div>
            </div>
            <div className="mt-8 space-y-4">
              {[
                ['الحضور', '88%'],
                ['الامتحانات', '76%'],
                ['المالية', '91%'],
                ['الأداء العام', '84%'],
              ].map(([label, value]) => (
                <div key={label}>
                  <div className="mb-2 flex items-center justify-between text-xs font-black text-slate-300">
                    <span>{label}</span>
                    <span>{value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div className="h-2 rounded-full bg-cyan-300" style={{ width: value }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 py-16 lg:px-16">
        <div className="rounded-[2rem] bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white shadow-xl">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <div className="text-sm font-black text-cyan-100">YA EDU</div>
              <h2 className="mt-3 text-4xl font-black">واجهة أكاديمية ذكية ومنظمة</h2>
              <p className="mt-4 max-w-3xl text-sm leading-8 text-blue-50">
                نظام كامل يجمع بين إدارة الطلاب، المعلمين، حضور الطلبة، المجموعات، المذكرات، الدرجات، التقارير، والمالية في لوحة واحدة متكاملة.
              </p>
            </div>
            <a href="/login" className="rounded-2xl bg-white px-8 py-4 text-sm font-black text-blue-900 shadow-xl transition hover:bg-blue-50">
              ابدأ الآن
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm font-black text-zinc-600 lg:px-16">
        YA EDU — نظام إدارة أكاديمي متكامل
      </footer>
    </main>
  );
}

