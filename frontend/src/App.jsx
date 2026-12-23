import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, Link, useNavigate } from "react-router-dom";
import { api } from "./api.js";

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // In-memory token; intentionally not persisted in localStorage.
  const value = useMemo(() => ({
    session,
    async authenticate(mode, fields) {
      const result = await api(`/auth/${mode}`, { method: "POST", body: JSON.stringify(fields) });
      setSession({ token: result.token, user: result.user });
      return result;
    },
    signOut() { setSession(null); }
  }), [session]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function ProtectedRoute({ children }) {
  const { session } = useAuth();
  return session ? children : <Navigate to="/login" replace />;
}

function AuthPage({ mode }) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const signup = mode === "signup";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authenticate(mode, form);
      navigate("/", { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="brand-mark">T</div>
      <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
      <h1>{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="muted">{signup ? "A calmer way to organize what matters." : "Sign in to continue to your tasks."}</p>
      {error && <div className="notice error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        {signup && <label>Full name<input required maxLength="60" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input required type="password" minLength="8" autoComplete={signup ? "new-password" : "current-password"} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /><small>Use at least 8 characters.</small></label>
        <button className="primary full" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
      </form>
      <p className="switch-auth">{signup ? "Already have an account?" : "New to TaskNest?"} <Link to={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link></p>
    </section>
  </main>;
}

function Skeletons() {
  return <div className="task-grid" aria-label="Loading tasks">{[1,2,3].map(n => <div className="skeleton" key={n}><i /><i /><i /></div>)}</div>;
}

function Dashboard() {
  const { session, signOut } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const empty = { title: "", description: "", dueDate: "" };
  const [form, setForm] = useState(empty);
  const completed = tasks.filter(t => t.isCompleted).length;
  const visible = tasks.filter(t => filter === "all" || (filter === "active" ? !t.isCompleted : t.isCompleted));

  async function loadTasks() {
    setLoading(true);
    try { const data = await api("/tasks", { token: session.token }); setTasks(data.tasks); }
    catch (err) { setNotice(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadTasks(); }, []);

  async function saveTask(e) {
    e.preventDefault(); setNotice(""); setBusy(true);
    try {
      const payload = { ...form, dueDate: form.dueDate || null };
      if (editing) {
        const data = await api(`/tasks/${editing}`, { token: session.token, method: "PATCH", body: JSON.stringify(payload) });
        setTasks(prev => prev.map(t => t._id === editing ? data.task : t));
      } else {
        const data = await api("/tasks", { token: session.token, method: "POST", body: JSON.stringify(payload) });
        setTasks(prev => [data.task, ...prev]);
      }
      setForm(empty); setEditing(null);
      setNotice(editing ? "Task updated." : "Task created.");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  function beginEdit(task) {
    setEditing(task._id);
    setForm({ title: task.title, description: task.description || "", dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0,10) : "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleTask(task) {
    try {
      const data = await api(`/tasks/${task._id}`, { token: session.token, method: "PATCH", body: JSON.stringify({ isCompleted: !task.isCompleted }) });
      setTasks(prev => prev.map(t => t._id === task._id ? data.task : t));
    } catch (err) { setNotice(err.message); }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api(`/tasks/${task._id}`, { token: session.token, method: "DELETE" });
      setTasks(prev => prev.filter(t => t._id !== task._id));
      setNotice("Task deleted.");
    } catch (err) { setNotice(err.message); }
  }

  return <div className="app-shell">
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark small">T</span> TaskNest</Link><div className="user-area"><span>Hi, {session.user.name}</span><button className="ghost" onClick={signOut}>Sign out</button></div></header>
    <main className="dashboard">
      <div className="welcome-row"><div><p className="eyebrow">YOUR SPACE</p><h1>My tasks</h1><p className="muted">A clear plan makes room for great work.</p></div><div className="progress-card"><strong>{completed} / {tasks.length}</strong><span>tasks completed</span><div className="progress"><i style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div></div></div>
      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notification">×</button></div>}
      <section className="create-card">
        <div className="section-heading"><div><p className="eyebrow">{editing ? "UPDATE TASK" : "GET STARTED"}</p><h2>{editing ? "Edit task" : "Add a new task"}</h2></div></div>
        <form className="task-form" onSubmit={saveTask}>
          <label>Task title<input required maxLength="100" placeholder="e.g. Finish project report" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          <label>Description<textarea maxLength="1000" rows="2" placeholder="Add a few helpful details…" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label>Due date<input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></label>
          <div className="form-actions"><button className="primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add task"}</button>{editing && <button type="button" className="ghost" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</button>}</div>
        </form>
      </section>
      <section className="tasks-section">
        <div className="section-heading"><div><p className="eyebrow">YOUR LIST / ALL TASKS {tasks.length}</p><h2>Keep moving forward</h2></div><div className="filters">{["all","active","completed"].map(f => <button key={f} className={filter === f ? "filter active" : "filter"} onClick={() => setFilter(f)}>{f[0].toUpperCase()+f.slice(1)}</button>)}</div></div>
        {loading ? <Skeletons /> : visible.length === 0 ? <div className="empty-state"><div className="empty-icon">✓</div><h3>{tasks.length ? "Nothing in this view" : "Your list is clear"}</h3><p className="muted">{tasks.length ? "Try another filter to see your tasks." : "Add a task above to get started."}</p></div> :
          <div className="task-grid">{visible.map(task => <article className={`task-card ${task.isCompleted ? "done" : ""}`} key={task._id}>
            <div className="task-card-top"><label className="check-wrap"><input type="checkbox" checked={task.isCompleted} onChange={() => toggleTask(task)} /><span /></label><span className={task.isCompleted ? "status done-status" : "status"}>{task.isCompleted ? "Completed" : "In progress"}</span></div>
            <h3>{task.title}</h3><p>{task.description || "No description added."}</p><div className="task-meta"><span>Due date</span><strong>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Not set"}</strong></div>
            <div className="task-actions"><button className="ghost" onClick={() => beginEdit(task)}>Edit</button><button className="danger" onClick={() => deleteTask(task)}>Delete</button></div>
          </article>)}</div>}
      </section>
      <footer>TaskNest · Stay focused on what matters.</footer>
    </main>
  </div>;
}

export default function App() {
  return <AuthProvider><Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthProvider>;
}
