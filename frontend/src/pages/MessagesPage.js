import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner } from '../components/index';
import { messagesAPI, usersAPI } from '../api';

export default function MessagesPage() {
  const { uid } = useParams();
  const { user, lang, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [conversations, setConvs] = useState([]);
  const [messages, setMessages]   = useState([]);
  const [activeUser, setActive]   = useState(null);
  const [text, setText]           = useState('');
  const [loading, setLoading]     = useState(true);
  const [sending, setSending]     = useState(false);
  const [search, setSearch]       = useState('');
  const [allUsers, setAllUsers]   = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const endRef = useRef(null);
  const pollRef = useRef(null);

  const loadConvs = async () => {
    try {
      const r = await messagesAPI.conversations();
      setConvs(r.data.conversations);
    } catch {}
  };

  const loadPotentialContacts = async () => {
    try {
      // Get instructors for students, get all users for admins
      const r = await import('../api').then(m => m.instructorsAPI.getAll());
      setAllUsers(r.data.instructors || []);
    } catch {}
  };

  const loadMessages = async (toUid) => {
    try {
      const r = await messagesAPI.getWith(toUid);
      setMessages(r.data.messages);
    } catch {}
  };

  useEffect(() => {
    if (!user) { nav('/login'); return; }
    loadConvs().then(() => loadPotentialContacts()).finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (uid && uid !== activeUser?.userId) {
      const conv = conversations.find(c => c.userId === uid);
      if (conv) { setActive(conv); loadMessages(uid); }
      else {
        // Load user info directly
        setActive({ userId: uid, name: '...', avatar: '?', color: '#3B82F6' });
        loadMessages(uid);
      }
    }
  }, [uid, conversations]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll for new messages every 5 seconds
  useEffect(() => {
    if (!activeUser) return;
    pollRef.current = setInterval(() => { loadMessages(activeUser.userId); }, 5000);
    return () => clearInterval(pollRef.current);
  }, [activeUser]);

  const selectConv = (conv) => {
    setActive(conv);
    loadMessages(conv.userId);
    nav(`/messages/${conv.userId}`);
  };

  const startNew = (u) => {
    const conv = { userId: u.id, name: u.name, avatar: u.avatar, color: u.color, role: u.role };
    setActive(conv);
    setMessages([]);
    setShowPicker(false);
    nav(`/messages/${u.id}`);
  };

  const send = async () => {
    if (!text.trim() || !activeUser || sending) return;
    setSending(true);
    const t2 = text.trim(); setText('');
    try {
      await messagesAPI.send(activeUser.userId, t2);
      await loadMessages(activeUser.userId);
      await loadConvs();
    } catch { addToast(ar?'فشل الإرسال':'Send failed','error'); setText(t2); }
    setSending(false);
  };

  const roleLabel = (role) => ({ instructor: ar?'مدرب':'Instructor', student: ar?'طالب':'Student', super_admin:'Admin', admin:'Admin' }[role] || role);
  const roleBadge = (role) => ({ instructor:'#F5C842', student:'#14B8A6', super_admin:'#EF4444', admin:'#EF4444' }[role] || '#64748b');

  const filteredUsers = allUsers.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <Spinner />;

  return (
    <div style={{ height:'calc(100vh - 64px)', display:'flex', overflow:'hidden' }}>
      {/* Sidebar */}
      <div style={{ width:300, borderInlineEnd:'1px solid var(--border)', display:'flex', flexDirection:'column', background:'var(--bg-secondary)' }}>
        <div style={{ padding:'16px', borderBottom:'1px solid var(--border)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <h3 style={{ fontWeight:800, fontSize:16 }}>💬 {ar?'الرسائل':'Messages'}</h3>
            <button className="btn btn-primary btn-sm" onClick={()=>setShowPicker(!showPicker)}>+ {ar?'جديد':'New'}</button>
          </div>
          {/* User picker */}
          {showPicker && (
            <div style={{ background:'var(--bg-primary)', borderRadius:8, border:'1px solid var(--border)', maxHeight:200, overflowY:'auto' }}>
              <input className="form-control" placeholder={ar?'ابحث عن مستخدم...':'Search user...'} value={search} onChange={e=>setSearch(e.target.value)}
                style={{ border:'none', borderBottom:'1px solid var(--border)', borderRadius:'8px 8px 0 0' }} />
              {(filteredUsers||[]).slice(0,8).map(u => (
                <div key={u.id} onClick={()=>startNew(u)}
                  style={{ padding:'10px 12px', cursor:'pointer', display:'flex', gap:10, alignItems:'center', borderBottom:'1px solid var(--border)' }}
                  onMouseEnter={e=>e.currentTarget.style.background='var(--bg-card)'}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <div className="avatar" style={{ background:u.color||'#3B82F6', width:32, height:32, fontSize:13 }}>{u.avatar||u.name?.charAt(0)}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600 }}>{u.name}</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>{roleLabel(u.role)}</div>
                  </div>
                </div>
              ))}
              {!filteredUsers.length && <div style={{ padding:12, fontSize:12, color:'var(--text-muted)', textAlign:'center' }}>{ar?'لا توجد نتائج':'No results'}</div>}
            </div>
          )}
        </div>
        {/* Conversations list */}
        <div style={{ flex:1, overflowY:'auto' }}>
          {(conversations||[]).length === 0 ? (
            <div style={{ padding:20, textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>
              {ar?'لا توجد محادثات بعد.\nاضغط + جديد للبدء':'No conversations yet.\nClick + New to start'}
            </div>
          ) : (conversations||[]).map(conv => (
            <div key={conv.userId} onClick={()=>selectConv(conv)}
              style={{ padding:'14px 16px', cursor:'pointer', display:'flex', gap:10, alignItems:'center', background: activeUser?.userId===conv.userId?'rgba(245,200,66,.08)':'transparent', borderBottom:'1px solid var(--border)', borderInlineStart: activeUser?.userId===conv.userId?'3px solid var(--primary)':'3px solid transparent' }}
              onMouseEnter={e=>{ if(activeUser?.userId!==conv.userId) e.currentTarget.style.background='var(--bg-primary)'; }}
              onMouseLeave={e=>{ if(activeUser?.userId!==conv.userId) e.currentTarget.style.background='transparent'; }}>
              <div style={{ position:'relative', flexShrink:0 }}>
                <div className="avatar" style={{ background:conv.color||'#3B82F6', width:40, height:40, fontSize:15 }}>{conv.avatar||conv.name?.charAt(0)}</div>
                {conv.unread > 0 && <div style={{ position:'absolute', top:-2, insetInlineEnd:-2, width:16, height:16, background:'var(--danger)', borderRadius:'50%', fontSize:9, fontWeight:700, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' }}>{conv.unread}</div>}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:2 }}>
                  <span style={{ fontWeight:conv.unread>0?800:600, fontSize:13 }}>{conv.name}</span>
                  <span style={{ fontSize:10, color:'var(--text-muted)' }}>{new Date(conv.lastAt).toLocaleTimeString(ar?'ar-IQ':'en-US',{hour:'2-digit',minute:'2-digit'})}</span>
                </div>
                <div style={{ fontSize:12, color:'var(--text-muted)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{conv.lastMessage}</div>
                <div style={{ display:'inline-block', padding:'1px 6px', borderRadius:100, fontSize:9, fontWeight:700, color:'#fff', background:roleBadge(conv.role), marginTop:2 }}>{roleLabel(conv.role)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      {!activeUser ? (
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'var(--text-muted)' }}>
          <div style={{ fontSize:'4rem', marginBottom:16, opacity:.3 }}>💬</div>
          <h3 style={{ fontSize:16, marginBottom:8 }}>{ar?'اختر محادثة':'Select a conversation'}</h3>
          <p style={{ fontSize:13 }}>{ar?'أو ابدأ محادثة جديدة بالضغط على + جديد':'Or start a new one by clicking + New'}</p>
        </div>
      ) : (
        <div style={{ flex:1, display:'flex', flexDirection:'column' }}>
          {/* Chat header */}
          <div style={{ padding:'12px 20px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:12, background:'var(--bg-secondary)' }}>
            <div className="avatar" style={{ background:activeUser.color||'#3B82F6', width:40, height:40, fontSize:15 }}>{activeUser.avatar||activeUser.name?.charAt(0)}</div>
            <div>
              <div style={{ fontWeight:700, fontSize:15 }}>{activeUser.name}</div>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>{roleLabel(activeUser.role)}</div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:20, display:'flex', flexDirection:'column', gap:10 }}>
            {(messages||[]).length === 0 ? (
              <div style={{ textAlign:'center', color:'var(--text-muted)', marginTop:40 }}>
                <div style={{ fontSize:'2.5rem', marginBottom:8 }}>👋</div>
                <p style={{ fontSize:13 }}>{ar?'ابدأ المحادثة مع':'Start a conversation with'} {activeUser.name}</p>
              </div>
            ) : (messages||[]).map(msg => {
              const isMe = msg.from === user.id;
              return (
                <div key={msg.id} style={{ display:'flex', justifyContent:isMe?'flex-end':'flex-start', gap:8 }}>
                  {!isMe && <div className="avatar" style={{ background:activeUser.color||'#3B82F6', width:30, height:30, fontSize:12, flexShrink:0, alignSelf:'flex-end' }}>{activeUser.avatar||activeUser.name?.charAt(0)}</div>}
                  <div style={{ maxWidth:'68%', padding:'10px 14px', borderRadius:isMe?'14px 14px 4px 14px':'4px 14px 14px 14px', background:isMe?'var(--primary)':'var(--bg-primary)', color:isMe?'#000':'var(--text-primary)', fontSize:14, lineHeight:1.6 }}>
                    <div>{msg.text}</div>
                    <div style={{ fontSize:10, opacity:.6, marginTop:4, textAlign:isMe?'left':'right' }}>{new Date(msg.createdAt).toLocaleTimeString(ar?'ar-IQ':'en-US',{hour:'2-digit',minute:'2-digit'})}</div>
                  </div>
                  {isMe && <div className="avatar" style={{ background:user.color||'#3B82F6', width:30, height:30, fontSize:12, flexShrink:0, alignSelf:'flex-end' }}>{user.avatar||user.name?.charAt(0)}</div>}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div style={{ padding:'12px 20px', borderTop:'1px solid var(--border)', display:'flex', gap:10, background:'var(--bg-secondary)' }}>
            <input className="form-control" placeholder={ar?'اكتب رسالتك...':'Type your message...'} value={text}
              onChange={e=>setText(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&send()}
              style={{ flex:1 }} />
            <button className="btn btn-primary" onClick={send} disabled={sending||!text.trim()}>
              {sending ? '⏳' : (ar?'إرسال':'Send')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
