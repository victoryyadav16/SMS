import { useState } from "react";
import { ArrowRight, BookOpenCheck, GraduationCap } from "lucide-react";
import { api } from "../api.js";

export default function Login({ onLogin }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("Student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (isRegistering && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api(isRegistering ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(isRegistering ? { name, email, password, role } : { email, password })
      });
      localStorage.setItem("school-token", result.token);
      onLogin(result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-white">
      <section className="relative hidden w-[52%] overflow-hidden bg-[#102c36] p-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-20 h-[480px] w-[480px] rounded-full border border-white/10" />
        <div className="absolute -right-12 -top-4 h-[340px] w-[340px] rounded-full border border-white/10" />
        <a className="relative flex items-center gap-3 font-semibold" href="#"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#c4ef75] text-[#17343b]"><BookOpenCheck size={21} /></span> Northstar Academy</a>
        <div className="relative max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-[#c4ef75]" /> ONE CAMPUS. EVERY POSSIBILITY.</div>
          <h1 className="text-5xl font-medium leading-[1.13] tracking-tight">A brighter way to<br />run your school.</h1>
          <p className="mt-5 max-w-md text-base leading-7 text-white/65">The people, progress and possibilities of your campus — thoughtfully brought together.</p>
        </div>
        <div className="relative flex items-center justify-between text-xs text-white/45"><span>© 2026 Northstar Academy</span><span>Learning, in good company.</span></div>
        <div className="absolute bottom-28 right-16 hidden h-56 w-48 rotate-3 rounded-[100px_100px_24px_24px] bg-[#bdd98b]/20 xl:block"><div className="absolute -left-7 top-16 h-40 w-40 rounded-full bg-[#d2aa84]/30" /><GraduationCap className="absolute bottom-7 right-7 text-[#d9e8ba]" size={46} /></div>
      </section>
      <section className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[390px]">
          <a className="mb-14 flex items-center gap-2 font-semibold text-slate-800 lg:hidden" href="#"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f4ce]"><BookOpenCheck size={19} /></span> Northstar Academy</a>
          <p className="mb-2 text-sm font-medium text-[#47785d]">{isRegistering ? "JOIN YOUR CAMPUS" : "WELCOME BACK"}</p>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">{isRegistering ? "Create your account" : "Sign in to your campus"}</h2>
          <p className="mt-2 text-sm text-slate-500">{isRegistering ? "Register as a student or parent to get started." : "Enter your school account details to continue."}</p>
          <form onSubmit={submit} className="mt-9 space-y-5">
            {isRegistering && <>
              <label className="block text-sm font-medium text-slate-700">Full name<input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" className="field mt-2" /></label>
              <label className="block text-sm font-medium text-slate-700">Account type<select value={role} onChange={(event) => setRole(event.target.value)} className="field mt-2"><option value="Student">Student</option><option value="Parent">Parent</option></select></label>
            </>}
            <label className="block text-sm font-medium text-slate-700">Email address<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@northstar.edu" className="field mt-2" /></label>
            <label className="block text-sm font-medium text-slate-700">Password<input required minLength={8} type="password" autoComplete={isRegistering ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegistering ? "At least 8 characters" : "Enter your password"} className="field mt-2" /></label>
            {isRegistering && <label className="block text-sm font-medium text-slate-700">Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" className="field mt-2" /></label>}
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#183a43] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#244e56] disabled:opacity-60">{busy ? (isRegistering ? "Creating account…" : "Signing in…") : (isRegistering ? "Create account" : "Sign in")} {!busy && <ArrowRight size={16} />}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">{isRegistering ? "Already have an account?" : "New to Northstar Academy?"} <button type="button" onClick={() => { setIsRegistering(!isRegistering); setError(""); }} className="font-semibold text-[#47785d] hover:underline">{isRegistering ? "Sign in" : "Create an account"}</button></p>
          <p className="mt-3 text-center text-xs text-slate-400">{isRegistering ? "Student and parent accounts are available for self-registration. Contact your school administrator to link your school records." : "Need help signing in? Contact your school administrator."}</p>
        </div>
      </section>
    </main>
  );
}
