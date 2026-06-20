import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { authAPI } from '../api';

export default function RegisterPage() {
  const { login, addToast, lang } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    if (form.password.length < 6) { setError(ar ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters'); setLoading(false); return; }
    try {
      const res = await authAPI.register(form);
      login(res.data.user, res.data.token);
      addToast(ar ? 'تم إنشاء الحساب بنجاح! 🎉' : 'Account created! 🎉');
      nav('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || (ar ? 'خطأ في إنشاء الحساب' : 'Registration failed'));
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 60, height: 60, background: 'linear-gradient(135deg,var(--primary),#f97316)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 12px' }}>🎓</div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>{ar ? 'انضم إلى أكاديمية ارتقاء' : 'Join Ertiqaa Academy'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{ar ? 'ابدأ رحلتك التعليمية اليوم مجاناً' : 'Start your learning journey for free'}</p>
        </div>
        <div className="card">
          <div className="card-body">
            {error && (
              <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid var(--danger)', borderRadius: 8, padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 16 }}>❌ {error}</div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t('fullName')}</label>
                <input className="form-control" type="text" placeholder={ar ? 'اسمك الكامل' : 'Your full name'}
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('emailLabel')}</label>
                <input className="form-control" type="email" placeholder="your@email.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('passwordLabel')}</label>
                <input className="form-control" type="password" placeholder={ar ? '6 أحرف على الأقل' : 'At least 6 characters'}
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('joinAs')}</label>
                <select className="form-control" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="student">📚 {t('studentRole')}</option>
                  <option value="instructor">🎓 {t('instructorRole')}</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 13, fontSize: 15 }} disabled={loading}>
                {loading ? t('creatingAccount') : t('createAccount')}
              </button>
            </form>
            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginTop: 16 }}>
              {t('haveAccount')} <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>{t('loginNow')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
