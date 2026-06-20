import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { authAPI } from '../api';

export default function LoginPage() {
  const { login, addToast, lang } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.data.user, res.data.token);
      addToast(ar ? `مرحباً ${res.data.user.name}!` : `Welcome ${res.data.user.name}!`);
      const role = res.data.user.role;
      if (['super_admin','admin'].includes(role)) nav('/admin');
      else if (role === 'instructor') nav('/instructor');
      else nav('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || (ar ? 'خطأ في تسجيل الدخول' : 'Login failed'));
    } finally { setLoading(false); }
  };

  const demos = [
    ['👑 Admin', 'admin@ertiqaa.iq', 'password'],
    ['🎓 ' + (ar ? 'مدرب' : 'Instructor'), 'instructor@ertiqaa.iq', 'password'],
    ['📚 ' + (ar ? 'طالب' : 'Student'), 'student@ertiqaa.iq', 'password'],
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 60, height: 60, background: 'linear-gradient(135deg,var(--primary),#f97316)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 12px' }}>🎓</div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>{ar ? 'أكاديمية ارتقاء' : 'Ertiqaa Academy'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{ar ? 'سجّل دخولك للمتابعة' : 'Login to continue'}</p>
        </div>

        <div className="card">
          <div className="card-body">
            {error && (
              <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid var(--danger)', borderRadius: 8, padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 16 }}>
                ❌ {error}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t('emailLabel')}</label>
                <input className="form-control" type="email" placeholder="your@email.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('passwordLabel')}</label>
                <input className="form-control" type="password" placeholder="••••••••"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 13, fontSize: 15 }} disabled={loading}>
                {loading ? t('loggingIn') : t('loginBtn')}
              </button>
            </form>

            {/* Demo accounts */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textAlign: 'center', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{t('demoAccounts')}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(demos||[]).map(([label, email, pass]) => (
                  <button key={email} type="button" className="btn btn-outline btn-sm"
                    style={{ justifyContent: 'center', fontSize: 12 }}
                    onClick={() => setForm({ email, password: pass })}>
                    {label} – {email}
                  </button>
                ))}
              </div>
            </div>

            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginTop: 16 }}>
              {t('noAccount')} <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>{ar ? 'أنشئ حساباً' : 'Register'}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
