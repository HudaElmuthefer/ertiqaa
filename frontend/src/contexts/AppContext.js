import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [lang,  setLang]  = useState(() => localStorage.getItem('ertiqaa_lang')  || 'ar');
  const [theme, setTheme] = useState(() => localStorage.getItem('ertiqaa_theme') || 'dark');
  const [user,  setUser]  = useState(() => { try { return JSON.parse(localStorage.getItem('ertiqaa_user') || 'null'); } catch { return null; } });
  const [token, setToken] = useState(() => localStorage.getItem('ertiqaa_token') || null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.dir  = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('ertiqaa_lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ertiqaa_theme', theme);
  }, [theme]);

  const login = (userData, tokenData) => {
    setUser(userData); setToken(tokenData);
    localStorage.setItem('ertiqaa_user', JSON.stringify(userData));
    localStorage.setItem('ertiqaa_token', tokenData);
  };

  const logout = () => {
    setUser(null); setToken(null);
    localStorage.removeItem('ertiqaa_user');
    localStorage.removeItem('ertiqaa_token');
  };

  const addToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <AppContext.Provider value={{
      lang, setLang, toggleLang: () => setLang(l => l === 'ar' ? 'en' : 'ar'),
      theme, setTheme, toggleTheme: () => setTheme(t => t === 'dark' ? 'light' : 'dark'),
      user, setUser, token, login, logout, addToast,
      isAdmin:      ['super_admin','admin'].includes(user?.role),
      isInstructor: ['super_admin','admin','instructor'].includes(user?.role),
      isStudent:    user?.role === 'student',
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export default AppContext;

// Keep backend alive on Render free tier (ping every 10 minutes)
if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
  const BACKEND = process.env.REACT_APP_BACKEND_URL || 'https://ertiqaa-backend.onrender.com';
  setInterval(() => {
    fetch(`${BACKEND}/api/health`).catch(() => {});
  }, 10 * 60 * 1000); // every 10 minutes
}
