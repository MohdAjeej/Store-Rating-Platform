import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BadgeCheck, Lock, LogOut, RefreshCw, Search, Shield, Sparkles, Star, Store, UserPlus, Users } from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const AuthContext = createContext(null);

async function apiRequest(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

function useAuth() {
  return useContext(AuthContext);
}

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));

  const login = (payload) => {
    localStorage.setItem('token', payload.token);
    localStorage.setItem('user', JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ token, user, login, logout }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function TextField({ label, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

function SelectField({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select {...props}>{children}</select>
    </label>
  );
}

function Notice({ error, success }) {
  if (!error && !success) return null;
  return <div className={error ? 'notice error' : 'notice success'}>{error || success}</div>;
}

function AuthScreen() {
  const { login } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' });
  const [error, setError] = useState('');

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/signup';
      const payload = mode === 'login' ? { email: form.email, password: form.password } : form;
      login(await apiRequest(path, { method: 'POST', body: payload }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-hero">
        <div className="auth-badge"><Sparkles size={16} /> Trusted store feedback</div>
        <h1>Rate stores, manage users, and track owner insights in one workspace.</h1>
        <div className="hero-stats">
          <div><strong>1-5</strong><span>Rating scale</span></div>
          <div><strong>3</strong><span>User roles</span></div>
          <div><strong>Live</strong><span>Dashboards</span></div>
        </div>
        <div className="demo-card">
          <p>Demo access</p>
          <span>admin@store.test</span>
          <span>user@store.test</span>
          <span>owner@store.test</span>
          <strong>Password@123</strong>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-heading">
          <div className="logo-mark"><Store size={24} /></div>
          <div>
            <p className="eyebrow">Store Rating Platform</p>
            <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          </div>
        </div>
        <div className="segmented" role="tablist" aria-label="Authentication mode">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
          <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Signup</button>
        </div>
        <form className="stack auth-form" onSubmit={submit}>
          {mode === 'signup' && (
            <>
              <TextField label="Full name" name="name" value={form.name} onChange={update} placeholder="20 to 60 characters" required />
              <TextField label="Address" name="address" value={form.address} onChange={update} placeholder="Max 400 characters" required />
            </>
          )}
          <TextField label="Email address" name="email" type="email" value={form.email} onChange={update} placeholder="name@example.com" required />
          <TextField label="Password" name="password" type="password" value={form.password} onChange={update} placeholder="8-16 chars, uppercase and special char" required />
          <Notice error={error} />
          <button className="primary wide" type="submit">{mode === 'login' ? 'Login to dashboard' : 'Create account'}</button>
        </form>
      </section>
    </main>
  );
}

function AppShell({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><Store size={22} /></span> Store Ratings</div>
        <div className="profile">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <span className="role">{user.role}</span>
        </div>
        <nav className="side-nav" aria-label="Dashboard sections">
          <span><BadgeCheck size={17} /> Dashboard</span>
          <span><Users size={17} /> Management</span>
          <span><Star size={17} /> Ratings</span>
        </nav>
        <button className="ghost" onClick={logout}><LogOut size={18} /> Logout</button>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

function PasswordPanel() {
  const { token } = useAuth();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      await apiRequest('/auth/me/password', { token, method: 'PATCH', body: { password } });
      setPassword('');
      setMessage('Password updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel compact">
      <h2><Lock size={18} /> Update Password</h2>
      <form className="inline-form" onSubmit={submit}>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="New password" required />
        <button className="secondary">Update</button>
      </form>
      <Notice error={error} success={message} />
    </section>
  );
}

function SortButton({ field, sort, setSort, children }) {
  const active = sort.sortBy === field;
  return (
    <button className="table-sort" onClick={() => setSort({ sortBy: field, order: active && sort.order === 'asc' ? 'desc' : 'asc' })}>
      {children} {active ? (sort.order === 'asc' ? 'ASC' : 'DESC') : ''}
    </button>
  );
}

function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userFilters, setUserFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [userSort, setUserSort] = useState({ sortBy: 'name', order: 'asc' });
  const [storeSort, setStoreSort] = useState({ sortBy: 'name', order: 'asc' });

  const loadStats = async () => setStats(await apiRequest('/admin/dashboard', { token }));
  const loadUsers = async () => {
    const params = new URLSearchParams({ ...userFilters, ...userSort });
    setUsers((await apiRequest(`/admin/users?${params}`, { token })).users);
  };
  const loadStores = async () => {
    const params = new URLSearchParams({ ...storeFilters, ...storeSort });
    setStores((await apiRequest(`/admin/stores?${params}`, { token })).stores);
  };
  const viewUser = async (id) => {
    setSelectedUser((await apiRequest(`/admin/users/${id}`, { token })).user);
  };

  useEffect(() => { loadStats(); }, []);
  useEffect(() => { loadUsers(); }, [userSort]);
  useEffect(() => { loadStores(); }, [storeSort]);

  return (
    <AppShell>
      <header className="page-header">
        <div>
          <p className="eyebrow">System Administrator</p>
          <h1>Operations Dashboard</h1>
          <p className="page-subtitle">Manage users, stores, ownership, and submitted ratings.</p>
        </div>
        <button className="secondary" onClick={() => { loadStats(); loadUsers(); loadStores(); }}><RefreshCw size={18} /> Refresh</button>
      </header>
      <section className="metrics">
        <Metric icon={<Users />} label="Users" value={stats?.totalUsers ?? '-'} />
        <Metric icon={<Store />} label="Stores" value={stats?.totalStores ?? '-'} />
        <Metric icon={<Star />} label="Ratings" value={stats?.totalRatings ?? '-'} />
      </section>
      <div className="two-column">
        <CreateUser onCreated={() => { loadStats(); loadUsers(); }} />
        <CreateStore users={users} onCreated={() => { loadStats(); loadStores(); }} />
      </div>
      <section className="panel">
        <h2>Users</h2>
        <FilterBar filters={userFilters} setFilters={setUserFilters} onApply={loadUsers} fields={['name', 'email', 'address', 'role']} />
        <table>
          <thead><tr>
            <th><SortButton field="name" sort={userSort} setSort={setUserSort}>Name</SortButton></th>
            <th><SortButton field="email" sort={userSort} setSort={setUserSort}>Email</SortButton></th>
            <th>Address</th>
            <th><SortButton field="role" sort={userSort} setSort={setUserSort}>Role</SortButton></th>
            <th>Details</th>
          </tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.address}</td>
                <td>{user.role}</td>
                <td><button className="secondary" onClick={() => viewUser(user.id)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {selectedUser && (
        <section className="panel detail-panel">
          <div className="page-header">
            <h2>User Details</h2>
            <button className="secondary" onClick={() => setSelectedUser(null)}>Close</button>
          </div>
          <dl className="details">
            <dt>Name</dt><dd>{selectedUser.name}</dd>
            <dt>Email</dt><dd>{selectedUser.email}</dd>
            <dt>Address</dt><dd>{selectedUser.address}</dd>
            <dt>Role</dt><dd>{selectedUser.role}</dd>
            {selectedUser.role === 'owner' && <><dt>Store Rating</dt><dd>{selectedUser.rating}</dd></>}
          </dl>
        </section>
      )}
      <section className="panel">
        <h2>Stores</h2>
        <FilterBar filters={storeFilters} setFilters={setStoreFilters} onApply={loadStores} fields={['name', 'email', 'address']} />
        <table>
          <thead><tr>
            <th><SortButton field="name" sort={storeSort} setSort={setStoreSort}>Name</SortButton></th>
            <th><SortButton field="email" sort={storeSort} setSort={setStoreSort}>Email</SortButton></th>
            <th>Address</th>
            <th><SortButton field="rating" sort={storeSort} setSort={setStoreSort}>Rating</SortButton></th>
          </tr></thead>
          <tbody>{stores.map((store) => <tr key={store.id}><td>{store.name}</td><td>{store.email}</td><td>{store.address}</td><td>{store.rating}</td></tr>)}</tbody>
        </table>
      </section>
    </AppShell>
  );
}

function Metric({ icon, label, value }) {
  return <div className="metric">{icon}<span>{label}</span><strong>{value}</strong></div>;
}

function FilterBar({ filters, setFilters, fields, onApply }) {
  return (
    <div className="filters">
      {fields.map((field) => (
        <input key={field} value={filters[field]} placeholder={`Filter ${field}`} onChange={(event) => setFilters({ ...filters, [field]: event.target.value })} />
      ))}
      <button className="secondary" onClick={onApply}><Search size={17} /> Apply</button>
    </div>
  );
}

function CreateUser({ onCreated }) {
  const { token } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '', role: 'user' });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/users', { token, method: 'POST', body: form });
      setForm({ name: '', email: '', address: '', password: '', role: 'user' });
      onCreated();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2><UserPlus size={18} /> Add User</h2>
      <form className="stack" onSubmit={submit}>
        <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <TextField label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
        <TextField label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <SelectField label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="user">Normal User</option>
          <option value="admin">System Administrator</option>
          <option value="owner">Store Owner</option>
        </SelectField>
        <Notice error={error} />
        <button className="primary">Create User</button>
      </form>
    </section>
  );
}

function CreateStore({ users, onCreated }) {
  const { token } = useAuth();
  const owners = users.filter((user) => user.role === 'owner');
  const [form, setForm] = useState({ name: '', email: '', address: '', ownerId: '' });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/stores', { token, method: 'POST', body: { ...form, ownerId: form.ownerId || null } });
      setForm({ name: '', email: '', address: '', ownerId: '' });
      onCreated();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2><Shield size={18} /> Add Store</h2>
      <form className="stack" onSubmit={submit}>
        <TextField label="Store Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <TextField label="Store Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <TextField label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
        <SelectField label="Owner" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
          <option value="">Unassigned</option>
          {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name}</option>)}
        </SelectField>
        <Notice error={error} />
        <button className="primary">Create Store</button>
      </form>
    </section>
  );
}

function UserDashboard() {
  const { token } = useAuth();
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ sortBy: 'name', order: 'asc' });

  const loadStores = async () => {
    const params = new URLSearchParams({ search, ...sort });
    setStores((await apiRequest(`/stores?${params}`, { token })).stores);
  };

  useEffect(() => { loadStores(); }, [sort]);

  const rate = async (storeId, rating) => {
    await apiRequest(`/stores/${storeId}/rating`, { token, method: 'PUT', body: { rating: Number(rating) } });
    loadStores();
  };

  return (
    <AppShell>
      <header className="page-header">
        <div>
          <p className="eyebrow">Normal User</p>
          <h1>Registered Stores</h1>
          <p className="page-subtitle">Search stores and keep your ratings up to date.</p>
        </div>
      </header>
      <PasswordPanel />
      <section className="panel">
        <div className="filters">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or address" />
          <button className="secondary" onClick={loadStores}><Search size={17} /> Search</button>
        </div>
        <table>
          <thead><tr>
            <th><SortButton field="name" sort={sort} setSort={setSort}>Store</SortButton></th>
            <th><SortButton field="address" sort={sort} setSort={setSort}>Address</SortButton></th>
            <th><SortButton field="rating" sort={sort} setSort={setSort}>Overall</SortButton></th>
            <th>Your Rating</th>
            <th>Submit</th>
          </tr></thead>
          <tbody>
            {stores.map((store) => <RatingRow key={store.id} store={store} onRate={rate} />)}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}

function RatingRow({ store, onRate }) {
  const [rating, setRating] = useState(store.user_rating || 5);
  useEffect(() => { setRating(store.user_rating || 5); }, [store.user_rating]);

  return (
    <tr>
      <td>{store.name}</td>
      <td>{store.address}</td>
      <td>{store.rating}</td>
      <td>{store.user_rating || 'Not rated'}</td>
      <td>
        <div className="rating-control">
          <select value={rating} onChange={(event) => setRating(event.target.value)}>
            {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <button className="secondary" onClick={() => onRate(store.id, rating)}><Star size={16} /> Save</button>
        </div>
      </td>
    </tr>
  );
}

function OwnerDashboard() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [sort, setSort] = useState({ sortBy: 'user_name', order: 'asc' });

  const load = async () => setData(await apiRequest('/stores/owner/dashboard', { token }));
  useEffect(() => { load(); }, []);
  const sortedRatings = [...(data?.ratings || [])].sort((a, b) => {
    const left = a[sort.sortBy];
    const right = b[sort.sortBy];
    const comparison = String(left).localeCompare(String(right), undefined, { numeric: true });
    return sort.order === 'asc' ? comparison : -comparison;
  });

  return (
    <AppShell>
      <header className="page-header">
        <div>
          <p className="eyebrow">Store Owner</p>
          <h1>{data?.store?.name || 'Owner Dashboard'}</h1>
          <p className="page-subtitle">Track average rating and the users who reviewed your store.</p>
        </div>
        <button className="secondary" onClick={load}><RefreshCw size={18} /> Refresh</button>
      </header>
      <PasswordPanel />
      <section className="metrics">
        <Metric icon={<Star />} label="Average Rating" value={data?.averageRating ?? '-'} />
        <Metric icon={<Users />} label="Submitted Ratings" value={data?.ratings?.length ?? '-'} />
      </section>
      <section className="panel">
        <h2>Users Who Rated Your Store</h2>
        {!data?.store && <p className="muted">No store is assigned to this owner account yet.</p>}
        <table>
          <thead><tr>
            <th><SortButton field="user_name" sort={sort} setSort={setSort}>Name</SortButton></th>
            <th><SortButton field="user_email" sort={sort} setSort={setSort}>Email</SortButton></th>
            <th>Address</th>
            <th><SortButton field="rating" sort={sort} setSort={setSort}>Rating</SortButton></th>
          </tr></thead>
          <tbody>{sortedRatings.map((item) => <tr key={item.id}><td>{item.user_name}</td><td>{item.user_email}</td><td>{item.user_address}</td><td>{item.rating}</td></tr>)}</tbody>
        </table>
      </section>
    </AppShell>
  );
}

function Router() {
  const { user } = useAuth();
  if (!user) return <AuthScreen />;
  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'owner') return <OwnerDashboard />;
  return <UserDashboard />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <Router />
    </AuthProvider>
  </React.StrictMode>
);
