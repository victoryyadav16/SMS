import { useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Bell, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, CreditCard, GraduationCap, LayoutDashboard, LogOut, Menu, MoreHorizontal, Search, Settings2, Users, X } from "lucide-react";
import { api } from "../api.js";

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "People", icon: Users, roles: ["Admin"] },
  { label: "Classes & subjects", icon: BookOpen, roles: ["Admin", "Teacher"] },
  { label: "Timetable", icon: CalendarDays },
  { label: "Attendance", icon: Check },
  { label: "Exams & results", icon: GraduationCap },
  { label: "Fees", icon: CreditCard, roles: ["Admin", "Student", "Parent"] },
  { label: "Notices", icon: Bell }
];
const weekday = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
const dateLabel = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date());
const upcoming = [
  { day: "12", month: "JUN", title: "Science fair showcase", detail: "Main auditorium · 10:00 AM", color: "bg-[#edf4df] text-[#51753b]" },
  { day: "14", month: "JUN", title: "Mid-term assessments", detail: "All grades · Starts Monday", color: "bg-[#f9eee2] text-[#b87936]" },
  { day: "18", month: "JUN", title: "Family learning evening", detail: "West hall · 5:30 PM", color: "bg-[#edeafb] text-[#7167ac]" }
];

function Metric({ label, value, change, icon: Icon, tone }) {
  return <article className="panel p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-[30px] font-semibold tracking-tight text-slate-800">{value}</p></div><div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></div></div><div className="mt-3 flex items-center gap-1.5 text-xs"><span className="flex items-center font-semibold text-emerald-700"><ArrowUpRight size={14} />{change}</span><span className="text-slate-400">vs last month</span></div></article>;
}

function initials(name = "") { return name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase(); }

function DebouncedSearchInput({ onSearch }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => onSearch(value), 250);
    return () => window.clearTimeout(timeout);
  }, [value, onSearch]);

  return <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search anything..." className="w-32 border-0 bg-transparent text-xs outline-none placeholder:text-slate-400" />;
}

export default function Dashboard({ user, onLogout }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api("/dashboard", { signal: controller.signal }).then(setData).catch((err) => {
      if (err.name !== "AbortError") setError(err.message);
    });
    return () => controller.abort();
  }, []);

  const menu = navItems.filter((item) => !item.roles || item.roles.includes(user.role));
  const isAdmin = user.role === "Admin";
  const stats = data?.stats || {};
  const chartData = data?.attendanceTrend || [];
  const viewTitle = active === "Overview" ? "Campus overview" : active;
  const dismiss = () => setMobileNav(false);

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
      {mobileNav && <button aria-label="Close navigation" onClick={dismiss} className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-slate-100 bg-white px-4 transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center justify-between px-2"><a href="#" className="flex items-center gap-2.5 font-semibold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4da] text-[#527a38]"><BookOpen size={19} /></span> Northstar<span className="ml-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-slate-500">CAMPUS</span></a><button aria-label="Close menu" onClick={dismiss} className="lg:hidden"><X size={18} /></button></div>
        <div className="mx-1 mb-6 mt-3 rounded-xl border border-slate-100 bg-[#fbfcfd] p-3"><div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-[#193b44] text-xs font-semibold text-white">{initials(user.name)}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{user.name}</p><p className="mt-0.5 text-[10px] text-slate-500">{user.role} account</p></div><ChevronDown size={14} className="text-slate-400" /></div></div>
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.13em] text-slate-400">WORKSPACE</p>
        <nav className="space-y-1">{menu.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); dismiss(); }} className={`nav-item ${active === label ? "nav-active" : ""}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === "Notices" && data?.notices?.length > 0 && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#8eaa57]" />}</button>)}</nav>
        <div className="mt-auto pb-5"><p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.13em] text-slate-400">SUPPORT</p><button className="nav-item"><CircleHelp size={17} />Help & support</button><button className="nav-item"><Settings2 size={17} />Settings</button><button onClick={onLogout} className="nav-item mt-1 text-slate-500"><LogOut size={17} />Sign out</button><div className="mt-4 border-t border-slate-100 pt-4 text-[10px] text-slate-400"><div className="flex justify-between"><span>Northstar Academy</span><span>v1.0</span></div><div className="mt-1">© 2026 · Learning together</div></div></div>
      </aside>
      <main className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-100 bg-white/95 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3"><button aria-label="Open menu" onClick={() => setMobileNav(true)} className="rounded-lg p-2 hover:bg-slate-50 lg:hidden"><Menu size={19} /></button><div className="text-xs text-slate-400">Workspace <span className="mx-1.5">/</span><span className="font-medium text-slate-700">{viewTitle}</span></div></div>
          <div className="flex items-center gap-3"><label className="hidden items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 md:flex"><Search size={15} className="text-slate-400" /><DebouncedSearchInput onSearch={setSearch} /><kbd className="rounded border border-slate-200 px-1 text-[9px] text-slate-400">⌘ K</kbd></label><button aria-label="Notifications" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#8eaa57]" /></button><span className="h-6 border-l border-slate-200" /><div className="grid h-8 w-8 place-items-center rounded-full bg-[#f0e8dc] text-[10px] font-semibold text-[#805f3d]">{initials(user.name)}</div><span className="hidden text-xs font-medium sm:block">{user.name}</span></div>
        </header>
        <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">
          {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs text-slate-400"><Clock3 size={13} /> {dateLabel}</div><h1 className="text-[26px] font-semibold tracking-tight">{viewTitle}</h1><p className="mt-1 text-sm text-slate-500">{isAdmin ? "A little progress adds up to a lot of possibility." : `Welcome back, ${user.name.split(" ")[0]}. Here's your school day at a glance.`}</p></div><button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm"><CalendarDays size={14} /> This academic year <ChevronDown size={13} /></button></div>
          {active !== "Overview" ? <ResourceView title={active} role={user.role} search={search} /> : <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {isAdmin ? <>
                <Metric label="Enrolled students" value={stats.students ?? "—"} change="8.2%" icon={GraduationCap} tone="bg-[#eef4e4] text-[#668546]" />
                <Metric label="Teaching staff" value={stats.teachers ?? "—"} change="3.1%" icon={Users} tone="bg-[#eaf0fa] text-[#6482b5]" />
                <Metric label="Active classes" value={stats.classes ?? "—"} change="2 new" icon={BookOpen} tone="bg-[#f7efe5] text-[#b38551]" />
                <article className="panel p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">Outstanding fees</p><p className="mt-3 text-[30px] font-semibold tracking-tight">{stats.outstandingFees == null ? "—" : `$${stats.outstandingFees.toLocaleString()}`}</p></div><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#f5eafa] text-[#9b6daa]"><CreditCard size={19} /></div></div><div className="mt-3 flex items-center gap-1.5 text-xs"><span className="flex items-center font-semibold text-rose-600"><ArrowDownRight size={14} /> 4.6%</span><span className="text-slate-400">from last month</span></div></article>
              </> : <>
                <Metric label="Attendance" value={`${Math.round(((data?.attendance || []).filter((entry) => entry.status === "Present" || entry.status === "Late").length / Math.max((data?.attendance || []).length, 1)) * 100)}%`} change="This term" icon={Check} tone="bg-[#eef4e4] text-[#668546]" />
                <Metric label="Upcoming exams" value={data?.exams?.length ?? "—"} change="View schedule" icon={GraduationCap} tone="bg-[#eaf0fa] text-[#6482b5]" />
                <Metric label="Fee records" value={data?.fees?.length ?? "—"} change="Current year" icon={CreditCard} tone="bg-[#f7efe5] text-[#b38551]" />
                <Metric label="Notices" value={data?.notices?.length ?? "—"} change="Latest updates" icon={Bell} tone="bg-[#f5eafa] text-[#9b6daa]" />
              </>}
            </div>
            <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,.85fr)]">
              <section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5"><div><h2 className="text-sm font-semibold">Campus pulse</h2><p className="mt-1 text-xs text-slate-400">Monthly attendance & average exam results</p></div><span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-500">Last 7 months</span></div><div className="mt-4 flex gap-5 px-5 text-[11px] text-slate-500"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#79965b]" /> Attendance</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#9fb5cf]" /> Exam results</span></div><div className="h-[245px] w-full px-2 pb-2 pt-4">{chartData.length ? <CampusChart data={chartData} /> : <div className="grid h-full place-items-center text-xs text-slate-400">Attendance and exam data will appear here.</div>}</div><div className="flex items-center gap-1 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500"><Activity size={13} className="text-[#759052]" /> Trends reflect records from the last seven months.</div></section>
              <section className="panel"><div className="flex items-center justify-between px-5 pt-5"><div><h2 className="text-sm font-semibold">Coming up</h2><p className="mt-1 text-xs text-slate-400">A few dates to save</p></div><button aria-label="More events" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50"><MoreHorizontal size={17} /></button></div><div className="mt-3 divide-y divide-slate-100 px-5">{upcoming.map((event) => <div key={event.title} className="flex items-center gap-3 py-4"><div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl ${event.color}`}><span className="text-sm font-semibold leading-4">{event.day}</span><span className="text-[8px] font-bold tracking-wide">{event.month}</span></div><div className="min-w-0"><p className="truncate text-xs font-semibold">{event.title}</p><p className="mt-1 truncate text-[10px] text-slate-400">{event.detail}</p></div><ChevronRight size={15} className="ml-auto shrink-0 text-slate-300" /></div>)}</div><button className="mx-5 mb-4 mt-1 flex w-[calc(100%-2.5rem)] items-center justify-center gap-1 rounded-lg border border-slate-200 py-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50">View school calendar <ArrowUpRight size={13} /></button></section>
            </div>
            <section className="panel mt-5 overflow-hidden"><div className="flex items-center justify-between px-5 py-4"><div><h2 className="text-sm font-semibold">{isAdmin ? "School announcements" : "Your latest updates"}</h2><p className="mt-1 text-xs text-slate-400">The latest from around campus</p></div><button onClick={() => setActive("Notices")} className="text-xs font-medium text-[#557641] hover:underline">View all notices <ArrowRightIcon /></button></div><div className="divide-y divide-slate-100">{data?.notices?.length ? data.notices.slice(0, 3).map((notice) => <div key={notice._id} className="flex items-center gap-3 px-5 py-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eef4e4] text-[#68874a]"><Bell size={15} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{notice.title}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">{notice.message}</p></div><span className="hidden text-[10px] text-slate-400 sm:block">{notice.targetRole}</span></div>) : <div className="px-5 py-6 text-center text-xs text-slate-400">{data ? "No announcements yet." : "Loading announcements…"}</div>}</div></section>
          </>}
        </div>
      </main>
    </div>
  );
}

function ArrowRightIcon() { return <span aria-hidden="true">→</span>; }

function CampusChart({ data }) {
  const left = 38;
  const right = 584;
  const top = 14;
  const bottom = 178;
  const x = (index) => data.length === 1 ? (left + right) / 2 : left + index * (right - left) / (data.length - 1);
  const y = (value) => bottom - Math.max(0, Math.min(100, value)) * (bottom - top) / 100;
  const pointsFor = (field) => data.flatMap((entry, index) =>
    entry[field] == null ? [] : [{ x: x(index), y: y(entry[field]), month: entry.month, value: entry[field] }]
  );
  const attendance = pointsFor("attendance");
  const learning = pointsFor("learningProgress");
  const line = (points) => points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = (points) => points.length ? `${points[0].x},${bottom} ${line(points)} ${points[points.length - 1].x},${bottom}` : "";

  return <svg role="img" aria-label="Monthly school attendance and average exam results" viewBox="0 0 600 210" className="h-full w-full" preserveAspectRatio="none">
    <defs>
      <linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#79965b" stopOpacity=".16" /><stop offset="100%" stopColor="#79965b" stopOpacity="0" /></linearGradient>
      <linearGradient id="examFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9fb5cf" stopOpacity=".18" /><stop offset="100%" stopColor="#9fb5cf" stopOpacity="0" /></linearGradient>
    </defs>
    {[0, 25, 50, 75, 100].map((value) => <g key={value}><line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#edf0f3" strokeDasharray="3 4" /><text x="27" y={y(value) + 3} textAnchor="end" fill="#98a1ad" fontSize="9">{value}</text></g>)}
    {attendance.length > 1 && <polygon points={area(attendance)} fill="url(#attendanceFill)" />}
    {learning.length > 1 && <polygon points={area(learning)} fill="url(#examFill)" />}
    <polyline points={line(attendance)} fill="none" stroke="#79965b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <polyline points={line(learning)} fill="none" stroke="#9fb5cf" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    {[...attendance.map((point) => ({ ...point, series: "Attendance", color: "#79965b" })), ...learning.map((point) => ({ ...point, series: "Exam results", color: "#9fb5cf" }))].map((point) => <circle key={`${point.series}-${point.month}`} cx={point.x} cy={point.y} r="3" fill="white" stroke={point.color} strokeWidth="2"><title>{`${point.month} ${point.series}: ${point.value}%`}</title></circle>)}
    {data.map((entry, index) => <text key={entry.month} x={x(index)} y="199" textAnchor="middle" fill="#98a1ad" fontSize="10">{entry.month}</text>)}
  </svg>;
}

function ResourceView({ title, role, search }) {
  const [peopleType, setPeopleType] = useState("students");
  const [academicType, setAcademicType] = useState("classes");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [relationOptions, setRelationOptions] = useState({});
  const [selectedClassId, setSelectedClassId] = useState("");
  const [examResults, setExamResults] = useState([]);
  const [relationsLoading, setRelationsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const resource = title === "People" ? peopleType : title === "Classes & subjects" ? academicType : ({
    "Timetable": "timetable",
    "Attendance": "attendance",
    "Exams & results": "exams",
    "Fees": "fees",
    "Notices": "notices"
  }[title]);
  const createFields = {
    students: [["name", "Full name"], ["email", "Email", "email"], ["password", "Temporary password", "password"], ["phone", "Phone"], ["class", "Class"], ["parent", "Parent"]],
    teachers: [["name", "Full name"], ["email", "Email", "email"], ["password", "Temporary password", "password"], ["phone", "Phone"], ["assignedClasses", "Assigned class IDs (comma-separated)", "array"], ["subjects", "Subject IDs (comma-separated)", "array"]],
    parents: [["name", "Full name"], ["email", "Email", "email"], ["password", "Temporary password", "password"], ["phone", "Phone"], ["children", "Student IDs (comma-separated)", "array"]],
    classes: [["name", "Class name"], ["section", "Section"], ["room", "Room"], ["classTeacher", "Class teacher ID"], ["subjects", "Subject IDs (comma-separated)", "array"]],
    subjects: [["name", "Subject name"], ["code", "Subject code"], ["teacher", "Teacher ID"], ["classes", "Class IDs (comma-separated)", "array"]],
    timetable: [["class", "Class ID"], ["subject", "Subject ID"], ["teacher", "Teacher ID"], ["day", "Day"], ["startTime", "Start time (HH:MM)"], ["endTime", "End time (HH:MM)"], ["room", "Room"]],
    attendance: [["student", "Student ID"], ["class", "Class ID"], ["date", "Date", "date"], ["status", "Status"], ["note", "Note"]],
    exams: [["title", "Exam title"], ["class", "Class"], ["subject", "Subject"], ["examDate", "Exam date", "date"], ["maxMarks", "Maximum marks", "number"]],
    fees: [["student", "Student"], ["title", "Fee title"], ["amountDue", "Amount due", "number"], ["amountPaid", "Amount paid", "number"], ["dueDate", "Due date", "date"]],
    notices: [["title", "Notice title"], ["message", "Message", "textarea"], ["targetRole", "Audience"]]
  };
  const editable = role === "Admin" || (role === "Teacher" && ["timetable", "attendance", "exams", "notices"].includes(resource));
  const fields = (createFields[resource] || []).filter(([name]) => !(role === "Teacher" && resource === "timetable" && name === "teacher"));
  const requiredRelationOptions = resource === "timetable"
    ? ["class", "subject", ...(role === "Admin" ? ["teacher"] : [])]
    : resource === "attendance" ? ["student", "class"]
    : resource === "exams" ? ["class", "subject"]
    : resource === "fees" ? ["student"]
    : resource === "students" ? ["class", "parent"] : [];
  const relationOptionsReady = !["timetable", "attendance", "exams", "fees"].includes(resource) ||
    requiredRelationOptions.every((field) => relationOptions[field]?.length > 0);

  useEffect(() => {
    if (!resource) return;
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api(`/${resource}?search=${encodeURIComponent(search)}`, { signal: controller.signal }).then((result) => {
      if (active) setItems(result.items);
    }).catch((err) => {
      if (active && err.name !== "AbortError") setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; controller.abort(); };
  }, [resource, search, refresh]);

  useEffect(() => {
    if (!dialog || !["timetable", "students", "attendance", "exams", "fees"].includes(resource)) {
      setRelationOptions({});
      setSelectedClassId("");
      setExamResults([]);
      setRelationsLoading(false);
      return;
    }
    if (resource === "attendance" || resource === "exams") {
      const selectedClass = dialog.item?.class;
      setSelectedClassId(typeof selectedClass === "object" ? selectedClass?._id || "" : selectedClass || "");
    }
    if (resource === "exams") {
      setExamResults((dialog.item?.results || []).map((result) => ({
        student: typeof result.student === "object" ? result.student?._id || "" : result.student || "",
        obtainedMarks: String(result.obtainedMarks ?? ""),
        remarks: result.remarks || ""
      })));
    }
    let active = true;
    setRelationOptions({});
    setRelationsLoading(true);
    const requestMap = resource === "timetable"
      ? {
        class: api("/classes?limit=50"),
        subject: api("/subjects?limit=50"),
        ...(role === "Admin" ? { teacher: api("/teachers?limit=50") } : {})
      }
      : resource === "attendance"
        ? {
          class: api("/classes?limit=50"),
          student: api("/students?limit=50")
        }
      : resource === "exams"
        ? {
          class: api("/classes?limit=50"),
          subject: api("/subjects?limit=50"),
          student: api("/students?limit=50")
        }
      : resource === "fees"
        ? { student: api("/students?limit=50") }
      : {
        class: api("/classes?limit=50"),
        parent: api("/parents?limit=50")
      };
    Promise.all(Object.entries(requestMap).map(async ([key, request]) => [key, (await request).items])).then((entries) => {
      if (active) setRelationOptions(Object.fromEntries(entries));
    }).catch((err) => {
      if (active) {
        setRelationOptions({});
        setError(`Could not load related records: ${err.message}`);
      }
    }).finally(() => {
      if (active) setRelationsLoading(false);
    });
    return () => { active = false; };
  }, [dialog, resource, role, refresh]);

  if (!resource) return <div className="panel p-8 text-sm text-slate-500">This workspace view is not available yet.</div>;
  function toFormValues(item) {
    return Object.fromEntries(fields.map(([name]) => {
      let value = item?.[name];
      if (value && typeof value === "object" && !Array.isArray(value)) value = value._id || value;
      if (name === "results" && Array.isArray(value)) {
        value = JSON.stringify(value.map((result) => ({
          ...result,
          student: typeof result.student === "object" ? result.student?._id : result.student
        })), null, 2);
      } else if (Array.isArray(value)) value = value.map((entry) => typeof entry === "object" ? entry._id : entry).join(", ");
      if (["date", "examDate", "dueDate"].includes(name) && value) value = new Date(value).toISOString().slice(0, 10);
      return [name, value ?? ""];
    }));
  }
  async function saveRecord(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {};
    for (const [name, value] of form.entries()) {
      const field = fields.find((entry) => entry[0] === name);
      if (!value && name === "password" && dialog.item) continue;
      if (!value && ["phone", "class", "parent", "classTeacher", "teacher", "room", "note"].includes(name)) continue;
      try {
        payload[name] = field?.[2] === "array" ? value.split(",").map((id) => id.trim()).filter(Boolean)
          : field?.[2] === "number" ? Number(value)
          : (field?.[2] === "json" || name === "results") ? JSON.parse(value || "[]")
          : value;
      } catch {
        setError(`${name} must contain valid JSON.`);
        setBusy(false);
        return;
      }
    }
    if (resource === "fees" && Number(payload.amountPaid ?? 0) > Number(payload.amountDue)) {
      setError("Amount paid cannot exceed amount due.");
      setBusy(false);
      return;
    }
    if (resource === "exams") {
      const maxMarks = Number(payload.maxMarks);
      const results = payload.results || [];
      if (!Number.isFinite(maxMarks) || maxMarks < 1) {
        setError("Maximum marks must be at least 1.");
        setBusy(false);
        return;
      }
      const studentIds = results.map((result) => result.student);
      if (studentIds.length !== new Set(studentIds).size) {
        setError("A student can only have one result per exam.");
        setBusy(false);
        return;
      }
      if (results.some((result) => !result.student || !Number.isFinite(Number(result.obtainedMarks)) || Number(result.obtainedMarks) < 0 || Number(result.obtainedMarks) > maxMarks)) {
        setError("Each result needs a student and marks between 0 and the maximum marks.");
        setBusy(false);
        return;
      }
      payload.results = results.map((result) => ({ ...result, obtainedMarks: Number(result.obtainedMarks) }));
    }
    if (resource === "notices") {
      payload.title = String(payload.title || "").trim();
      payload.message = String(payload.message || "").trim();
      if (!payload.title || !payload.message) {
        setError("Notice title and message are required.");
        setBusy(false);
        return;
      }
    }
    try {
      await api(dialog.item ? `/${resource}/${dialog.item._id}` : `/${resource}`, {
        method: dialog.item ? "PATCH" : "POST",
        body: JSON.stringify(payload)
      });
      setDialog(null);
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function deleteRecord(item) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    setError("");
    try {
      await api(`/${resource}/${item._id}`, { method: "DELETE" });
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(err.message);
    }
  }
  const examStudents = (relationOptions.student || []).filter((student) =>
    String(student.class?._id || student.class || "") === String(selectedClassId)
  );
  const modalLabel = resource === "timetable" ? "timetable period"
    : resource === "attendance" ? "attendance record"
    : resource === "exams" ? "exam"
    : resource === "fees" ? "fee record"
    : resource === "notices" ? "notice" : "record";
  const modalDescription = resource === "timetable" ? "Select existing classes and subjects for this period."
    : resource === "attendance" ? "Select a student, class, date, and attendance status."
    : resource === "exams" ? "Select a class and subject, then optionally add student results."
    : resource === "fees" ? "Select a student and enter the fee amount and due date."
    : resource === "notices" ? "Choose an audience and enter a title and message."
    : "Enter the record details.";
  return <>
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div><h2 className="text-sm font-semibold">{title === "People" ? "People directory" : title}</h2><p className="mt-1 text-xs text-slate-400">Records available to your {role.toLowerCase()} account</p></div>
        <div className="flex flex-wrap items-center gap-2">
          {title === "People" && role === "Admin" && <div role="tablist" aria-label="People categories" className="flex rounded-lg bg-slate-100 p-1">
            {[["students", "Students"], ["teachers", "Teachers"], ["parents", "Parents"]].map(([value, label]) =>
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={peopleType === value}
                onClick={() => setPeopleType(value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${peopleType === value ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >{label}</button>
            )}
          </div>}
          {title === "Classes & subjects" && <select value={academicType} onChange={(event) => setAcademicType(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"><option value="classes">Classes</option><option value="subjects">Subjects</option></select>}
          {editable && <button onClick={() => { setError(""); setDialog({ item: null }); }} className="rounded-lg bg-[#183a43] px-3 py-2 text-xs font-semibold text-white">+ Add {resource === "timetable" ? "period" : resource === "notices" ? "notice" : resource === "exams" ? "exam" : resource === "fees" ? "fee record" : resource === "attendance" ? "attendance record" : resource === "students" || resource === "teachers" || resource === "parents" ? resource.slice(0, -1) : "record"}</button>}
        </div>
      </div>
      {error && !dialog && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs text-rose-700">{error}</p>}
      {error && dialog && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs text-rose-700">{error}</p>}
      {loading ? <p className="p-5 text-sm text-slate-400">Loading records…</p> : items.length ? <div className="divide-y divide-slate-100">{items.map((item) => <article key={item._id} className="flex flex-wrap items-center gap-3 px-5 py-4"><div className="grid h-9 w-9 place-items-center rounded-lg bg-[#eef4e4] text-xs font-semibold text-[#668546]">{initials(item.name || item.title || item.subject?.name || item.student?.name || "SC")}</div><div className="min-w-0 flex-1"><h3 className="truncate text-xs font-semibold">{item.name || item.title || item.subject?.name || item.student?.name || "School record"}</h3><p className="mt-1 truncate text-[11px] text-slate-400">{item.message || item.email || [item.class?.name, item.day, item.date && new Date(item.date).toLocaleDateString()].filter(Boolean).join(" · ") || item.targetRole || ""}</p></div>{item.status || item.paymentStatus ? <span className="rounded-full bg-[#f1f5ea] px-2.5 py-1 text-[10px] font-medium text-[#678248]">{item.status || item.paymentStatus}</span> : null}<button title={`Copy record ID ${item._id}`} onClick={() => navigator.clipboard.writeText(item._id)} className="rounded-md px-2 py-1 font-mono text-[10px] text-slate-400 hover:bg-slate-100">{item._id.slice(-6)}</button>{editable && <><button onClick={() => setDialog({ item })} className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100">Edit</button><button onClick={() => deleteRecord(item)} className="rounded-md px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50">Delete</button></>}</article>)}</div> : <div className="px-5 py-12 text-center text-sm text-slate-400">No records to show yet.</div>}
    </section>
    {dialog && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/35 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}><form onSubmit={saveRecord} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-start justify-between"><div><h2 className="text-lg font-semibold">{dialog.item ? "Edit" : "Add"} {modalLabel}</h2><p className="mt-1 text-xs text-slate-500">{modalDescription}</p></div><button type="button" onClick={() => setDialog(null)} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>{relationsLoading && <p className="mb-4 text-xs text-slate-500">Loading related records…</p>}{resource === "timetable" && !relationsLoading && !relationOptionsReady && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Create a class, subject, and teacher first, then assign the teacher to the class and subject.</p>}{resource === "attendance" && !relationsLoading && !relationOptionsReady && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Create a class and add students to it before recording attendance.</p>}{resource === "exams" && !relationsLoading && !relationOptionsReady && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Create a class and subject before adding an exam.</p>}{resource === "fees" && !relationsLoading && !relationOptionsReady && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Create a student first in People before adding a fee.</p>}<div className="grid gap-4 sm:grid-cols-2">{fields.map(([name, label, type]) => {
      const options = (relationOptions[name] || []).filter((option) =>
        resource !== "attendance" || name !== "student" ||
        String(option.class?._id || option.class || "") === String(selectedClassId)
      );
      const isRelationship = (resource === "students" && ["class", "parent"].includes(name)) ||
        (resource === "timetable" && ["class", "subject", "teacher"].includes(name)) ||
        (resource === "attendance" && ["student", "class"].includes(name)) ||
        (resource === "exams" && ["class", "subject"].includes(name)) ||
        (resource === "fees" && name === "student");
      const requiredRelation = resource === "students" && name === "class" ||
        resource === "timetable" && ["class", "subject", ...(role === "Admin" ? ["teacher"] : [])].includes(name) ||
        resource === "attendance" && ["student", "class"].includes(name) ||
        resource === "exams" && ["class", "subject"].includes(name) ||
        resource === "fees" && name === "student";
      const fieldValue = toFormValues(dialog.item)[name];
      let control;
      if (type === "textarea" || type === "json") {
        control = <textarea name={name} rows={type === "json" ? 5 : 3} maxLength={resource === "notices" && name === "message" ? 5000 : undefined} defaultValue={fieldValue || (name === "results" ? "[]" : "")} className="field mt-1.5 resize-y" required={name === "message"} />;
      } else if (isRelationship) {
        control = <><select name={name} defaultValue={fieldValue} required={requiredRelation} className="field mt-1.5" disabled={relationsLoading} onChange={(resource === "attendance" || resource === "exams") && name === "class" ? (event) => { setSelectedClassId(event.target.value); if (resource === "exams") setExamResults((current) => current.map((result) => ({ ...result, student: "" }))); } : undefined}><option value="">{relationsLoading ? "Loading options…" : `Choose ${label.toLowerCase()}`}</option>{options.map((option) => <option key={option._id} value={option._id}>{name === "class" ? `${option.name} · ${option.section}` : name === "subject" ? `${option.name} · ${option.code}` : name === "student" ? option.name : `${option.name} · ${option.email}`}</option>)}</select>{options.length === 0 && !relationsLoading && <span className="mt-1 block text-[11px] text-amber-700">{resource === "attendance" && name === "student" ? selectedClassId ? "No students found for this class." : "Choose a class to see its students." : resource === "fees" && name === "student" ? "Create a student first in People." : name === "class" ? "Create a class first in Classes & subjects." : name === "parent" ? "No parent accounts found; this field is optional." : name === "subject" ? "Create a subject first in Classes & subjects." : "Create a teacher account first."}</span>}</>;
      } else if (resource === "notices" && name === "targetRole") {
        const targetRoles = role === "Teacher" ? ["All", "Teacher"] : ["All", "Admin", "Teacher", "Student", "Parent"];
        control = <select name={name} defaultValue={fieldValue || "All"} className="field mt-1.5">{targetRoles.map((targetRole) => <option key={targetRole} value={targetRole}>{targetRole}</option>)}</select>;
      } else if (resource === "attendance" && name === "status") {
        control = <select name={name} defaultValue={fieldValue} required className="field mt-1.5"><option value="">Choose status</option><option value="Present">Present</option><option value="Absent">Absent</option><option value="Late">Late</option></select>;
      } else if (resource === "timetable" && name === "day") {
        control = <select name={name} defaultValue={fieldValue} required className="field mt-1.5"><option value="">Choose day</option><option value="Monday">Monday</option><option value="Tuesday">Tuesday</option><option value="Wednesday">Wednesday</option><option value="Thursday">Thursday</option><option value="Friday">Friday</option><option value="Saturday">Saturday</option></select>;
      } else {
        control = <input name={name} type={["startTime", "endTime"].includes(name) ? "time" : type === "array" ? "text" : type || "text"} defaultValue={fieldValue} placeholder={type === "array" ? "ID, ID, ID" : ""} min={name === "maxMarks" ? 1 : type === "number" ? 0 : undefined} maxLength={resource === "notices" && name === "title" ? 150 : undefined} step={type === "number" ? "any" : undefined} required={["name", "email", "password", "section", "code", "class", "subject", "student", "title", "date", "examDate", "maxMarks", "amountDue", "dueDate", "day", "startTime", "endTime"].includes(name) && !(name === "password" && dialog.item)} className="field mt-1.5" />;
      }
      return <label key={name} className={`block text-xs font-medium text-slate-600 ${type === "textarea" || type === "json" ? "sm:col-span-2" : ""}`}>{label}{control}</label>;
    })}{resource === "exams" && <div className="sm:col-span-2 rounded-lg border border-slate-200 p-3"><input type="hidden" name="results" value={JSON.stringify(examResults)} /><div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-slate-600">Student results (optional)</span><button type="button" disabled={relationsLoading || !selectedClassId || !examStudents.length} onClick={() => setExamResults((current) => [...current, { student: "", obtainedMarks: "", remarks: "" }])} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-50">+ Add result</button></div>{examResults.map((result, index) => <div key={index} className="mb-2 grid gap-2 sm:grid-cols-[minmax(0,1.5fr)_minmax(100px,.7fr)_minmax(0,1fr)_auto]"><select aria-label="Result student" value={result.student} required onChange={(event) => setExamResults((current) => current.map((entry, row) => row === index ? { ...entry, student: event.target.value } : entry))} className="field"><option value="">Choose student</option>{examStudents.map((student) => <option key={student._id} value={student._id}>{student.name}</option>)}</select><input aria-label="Obtained marks" type="number" min="0" step="any" required value={result.obtainedMarks} onChange={(event) => setExamResults((current) => current.map((entry, row) => row === index ? { ...entry, obtainedMarks: event.target.value } : entry))} className="field" placeholder="Marks" /><input aria-label="Result remarks" maxLength="500" value={result.remarks} onChange={(event) => setExamResults((current) => current.map((entry, row) => row === index ? { ...entry, remarks: event.target.value } : entry))} className="field" placeholder="Remarks (optional)" /><button type="button" onClick={() => setExamResults((current) => current.filter((_, row) => row !== index))} aria-label="Remove result" className="rounded-md px-2 text-xs text-rose-600 hover:bg-rose-50">Remove</button></div>)}{selectedClassId && !relationsLoading && !examStudents.length && <p className="text-[11px] text-amber-700">No students found for this class; the exam can still be saved without results.</p>}</div>}</div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setDialog(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button><button disabled={busy || relationsLoading || !relationOptionsReady} className="rounded-lg bg-[#183a43] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save record"}</button></div></form></div>}
  </>;
}
