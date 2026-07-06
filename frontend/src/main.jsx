import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import {
  Box,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Edit3,
  ImageIcon,
  LogOut,
  PackagePlus,
  Search,
  Trash2,
  Upload,
  Wrench
} from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: API_URL
});

const emptyForm = {
  product_name: '',
  description: '',
  purchased_by: '',
  purchase_date: '',
  purchase_value: '',
  maintenance_date: '',
  disposal_date: '',
  notes: ''
};

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

function imageUrl(path) {
  return path ? `${API_URL}${path}` : '';
}

function money(value) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2
  }).format(Number(value || 0));
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('12345678');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/api/auth/login', { username, password });
      onLogin(data);
    } catch (err) {
      setError(err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="brand-mark">HA</div>
        <h1>Home Asset Management</h1>
        <p>ระบบจัดการอุปกรณ์ภายในบ้าน พร้อมรูปภาพและประวัติการดูแล</p>
        <form onSubmit={submit} className="login-form">
          <label>
            Username / Email
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
      </section>
    </main>
  );
}

function TopBar({ user, onAdd, onOverview, onLogout, view }) {
  return (
    <header className="topbar">
      <button className="app-title" onClick={onOverview} type="button">
        <span className="app-badge">HA</span>
        <span>Home Asset Management</span>
      </button>
      <div className="topbar-actions">
        <button className={view === 'form' ? 'ghost-button active' : 'ghost-button'} onClick={onAdd} type="button">
          <PackagePlus size={18} />
          เพิ่มอุปกรณ์
        </button>
        <span className="user-pill">{user?.displayName || 'Administrator'}</span>
        <button className="icon-button" onClick={onLogout} title="ออกจากระบบ" type="button">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

function Summary({ summary }) {
  const items = [
    { label: 'สินทรัพย์ทั้งหมด', value: summary.total, icon: Box },
    { label: 'ใช้งานอยู่', value: summary.active, icon: CheckCircle2 },
    { label: 'อยู่ระหว่างซ่อม', value: summary.maintenance, icon: Wrench },
    { label: 'มูลค่ารวม', value: money(summary.total_purchase_value), icon: DollarSign }
  ];

  return (
    <section className="summary-grid">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <article className="metric-card" key={item.label}>
            <div>
              <p>{item.label}</p>
              <strong>{item.value}</strong>
            </div>
            <Icon size={26} />
          </article>
        );
      })}
    </section>
  );
}

function AssetTable({ assets, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>รูป</th>
            <th>ผลิตภัณฑ์</th>
            <th>ผู้ซื้อ</th>
            <th>วันที่ซื้อ</th>
            <th>มูลค่าที่ซื้อ</th>
            <th>สถานะ</th>
            <th>ถือครอง</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => (
            <tr key={asset.id}>
              <td>
                <div className="thumb">
                  {asset.image_path ? <img src={imageUrl(asset.image_path)} alt={asset.product_name} /> : <ImageIcon size={22} />}
                </div>
              </td>
              <td>
                <strong>{asset.product_name}</strong>
                <span>{asset.description}</span>
              </td>
              <td>{asset.purchased_by}</td>
              <td>{asset.purchase_date}</td>
              <td>{money(asset.purchase_value)}</td>
              <td>
                <StatusBadge status={asset.status} />
              </td>
              <td>{asset.holding_duration}</td>
              <td>
                <div className="row-actions">
                  <button className="icon-button" onClick={() => onEdit(asset)} title="แก้ไข" type="button">
                    <Edit3 size={17} />
                  </button>
                  <button className="danger-icon" onClick={() => onDelete(asset)} title="ลบ" type="button">
                    <Trash2 size={17} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!assets.length && <div className="empty-state">ไม่พบรายการอุปกรณ์</div>}
    </div>
  );
}

function StatusBadge({ status }) {
  const labels = {
    active: 'ใช้งานอยู่',
    maintenance: 'ซ่อมบำรุง',
    disposed: 'จำหน่ายแล้ว'
  };
  return <span className={`status ${status}`}>{labels[status] || status}</span>;
}

function Overview({ assets, summary, search, setSearch, status, setStatus, loading, onEdit, onDelete }) {
  const filters = [
    ['all', 'ทั้งหมด'],
    ['active', 'ใช้งานอยู่'],
    ['maintenance', 'ซ่อมบำรุง'],
    ['disposed', 'จำหน่ายแล้ว']
  ];

  return (
    <>
      <Summary summary={summary} />
      <section className="content-panel">
        <div className="panel-head">
          <div>
            <h2>ภาพรวมผลิตภัณฑ์</h2>
            <p>ค้นหา ตรวจสอบสถานะ และจัดการข้อมูลอุปกรณ์ในที่เดียว</p>
          </div>
          <div className="search-box">
            <Search size={18} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาชื่อหรือรายละเอียด" />
          </div>
        </div>
        <div className="filter-row">
          {filters.map(([value, label]) => (
            <button className={status === value ? 'filter active' : 'filter'} onClick={() => setStatus(value)} key={value} type="button">
              {label}
            </button>
          ))}
        </div>
        {loading ? <div className="empty-state">กำลังโหลดข้อมูล...</div> : <AssetTable assets={assets} onEdit={onEdit} onDelete={onDelete} />}
      </section>
    </>
  );
}

function AssetForm({ token, asset, onCancel, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (asset) {
      setForm({
        product_name: asset.product_name || '',
        description: asset.description || '',
        purchased_by: asset.purchased_by || '',
        purchase_date: asset.purchase_date || '',
        purchase_value: asset.purchase_value ?? '',
        maintenance_date: asset.maintenance_date || '',
        disposal_date: asset.disposal_date || '',
        notes: asset.notes || ''
      });
      setPreview(imageUrl(asset.image_path));
    } else {
      setForm(emptyForm);
      setPreview('');
    }
    setFile(null);
    setError('');
  }, [asset]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function updateFile(event) {
    const nextFile = event.target.files?.[0] || null;
    setFile(nextFile);
    setPreview(nextFile ? URL.createObjectURL(nextFile) : imageUrl(asset?.image_path));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    if (file) {
      body.append('image', file);
    }

    try {
      if (asset) {
        await api.put(`/api/assets/${asset.id}`, body, { headers: authHeaders(token) });
      } else {
        await api.post('/api/assets', body, { headers: authHeaders(token) });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'บันทึกข้อมูลไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="content-panel form-panel">
      <div className="panel-head">
        <div>
          <h2>{asset ? 'แก้ไขอุปกรณ์' : 'เพิ่มอุปกรณ์'}</h2>
          <p>{asset ? 'อัปเดตข้อมูลและเปลี่ยนรูปภาพได้ตามต้องการ' : 'บันทึกรายละเอียดอุปกรณ์ใหม่พร้อมรูปภาพ'}</p>
        </div>
      </div>

      <form className="asset-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            ชื่อผลิตภัณฑ์ *
            <input name="product_name" value={form.product_name} onChange={updateField} required />
          </label>
          <label>
            ใครซื้อ *
            <input name="purchased_by" value={form.purchased_by} onChange={updateField} required />
          </label>
          <label>
            วันที่ซื้อ *
            <input type="date" name="purchase_date" value={form.purchase_date} onChange={updateField} required />
          </label>
          <label>
            มูลค่าสินค้าที่ซื้อ *
            <input
              type="number"
              name="purchase_value"
              value={form.purchase_value}
              onChange={updateField}
              min="0"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <label>
            วันที่ซ่อม
            <input type="date" name="maintenance_date" value={form.maintenance_date || ''} onChange={updateField} />
          </label>
          <label>
            วันที่จำหน่าย
            <input type="date" name="disposal_date" value={form.disposal_date || ''} onChange={updateField} />
          </label>
        </div>

        <label>
          รายละเอียดอุปกรณ์ *
          <textarea name="description" value={form.description} onChange={updateField} required rows="4" />
        </label>
        <label>
          หมายเหตุ
          <textarea name="notes" value={form.notes || ''} onChange={updateField} rows="3" />
        </label>

        <div className="upload-row">
          <div className="preview-box">
            {preview ? <img src={preview} alt="Preview" /> : <ImageIcon size={36} />}
          </div>
          <label className="upload-label">
            <Upload size={18} />
            เลือกรูปภาพสินค้า
            <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={updateFile} />
          </label>
        </div>

        {error && <div className="alert">{error}</div>}

        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={onCancel}>
            ยกเลิก
          </button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
          </button>
        </div>
      </form>
    </section>
  );
}

function DeleteModal({ asset, onClose, onConfirm, deleting }) {
  if (!asset) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="danger-mark">
          <Trash2 size={24} />
        </div>
        <h3>ยืนยันการลบรายการ</h3>
        <p>ต้องการลบ "{asset.product_name}" ใช่หรือไม่? ระบบจะลบข้อมูลและไฟล์รูปภาพที่เกี่ยวข้องออกจาก storage ด้วย</p>
        <div className="form-actions">
          <button className="secondary-button" onClick={onClose} type="button">
            ยกเลิก
          </button>
          <button className="danger-button" onClick={onConfirm} disabled={deleting} type="button">
            {deleting ? 'กำลังลบ...' : 'ลบรายการ'}
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(() => {
    const raw = localStorage.getItem('homeAssetsSession');
    return raw ? JSON.parse(raw) : null;
  });
  const [assets, setAssets] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, maintenance: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [view, setView] = useState('overview');
  const [editingAsset, setEditingAsset] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const token = session?.token;

  function handleLogin(data) {
    localStorage.setItem('homeAssetsSession', JSON.stringify(data));
    setSession(data);
  }

  function logout() {
    localStorage.removeItem('homeAssetsSession');
    setSession(null);
    setAssets([]);
    setSummary({ total: 0, active: 0, maintenance: 0 });
  }

  async function loadData() {
    if (!token) return;
    setLoading(true);
    try {
      const params = { search, status };
      const [assetResponse, summaryResponse] = await Promise.all([
        api.get('/api/assets', { params, headers: authHeaders(token) }),
        api.get('/api/assets/summary', { headers: authHeaders(token) })
      ]);
      setAssets(assetResponse.data);
      setSummary(summaryResponse.data);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadData, 250);
    return () => clearTimeout(timer);
  }, [token, search, status]);

  function openAdd() {
    setEditingAsset(null);
    setView('form');
  }

  function openEdit(asset) {
    setEditingAsset(asset);
    setView('form');
  }

  function backToOverview() {
    setEditingAsset(null);
    setView('overview');
  }

  async function deleteAsset() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/assets/${deleteTarget.id}`, { headers: authHeaders(token) });
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const mainView = useMemo(() => {
    if (view === 'form') {
      return <AssetForm token={token} asset={editingAsset} onCancel={backToOverview} onSaved={() => { backToOverview(); loadData(); }} />;
    }

    return (
      <Overview
        assets={assets}
        summary={summary}
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        loading={loading}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
      />
    );
  }, [view, token, editingAsset, assets, summary, search, status, loading]);

  if (!session) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <TopBar user={session.user} view={view} onAdd={openAdd} onOverview={backToOverview} onLogout={logout} />
      <main className="page">{mainView}</main>
      <DeleteModal asset={deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={deleteAsset} deleting={deleting} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
