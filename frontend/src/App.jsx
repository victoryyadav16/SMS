import { useEffect, useState } from "react";
import { api } from "./api.js";
import Login from "./components/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("school-token")) {
      setLoading(false);
      return;
    }
    api("/auth/me").then(({ user: current }) => setUser(current))
      .catch(() => localStorage.removeItem("school-token"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="grid min-h-screen place-items-center text-slate-500">Loading your campus…</div>;
  if (!user) return <Login onLogin={setUser} />;
  return <Dashboard user={user} onLogout={() => { localStorage.removeItem("school-token"); setUser(null); }} />;
}
