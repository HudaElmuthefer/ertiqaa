import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner } from '../components/index';
import { coursesAPI, paymentsAPI, financeAPI } from '../api';

export default function PaymentPage() {
  const { id } = useParams();
  const { user, lang, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';

  const [course, setCourse]     = useState(null);
  const [loading, setLoading]   = useState(true);
  const [processing, setProc]   = useState(false);
  const [step, setStep]         = useState(1);
  const [method, setMethod]     = useState('visa');
  const [coupon, setCoupon]     = useState('');
  const [discount, setDiscount] = useState(0);
  const [invoice, setInvoice]   = useState(null);

  useEffect(() => {
    if (!user) { nav('/login'); return; }
    coursesAPI.getOne(id)
      .then(r => setCourse(r.data.course))
      .catch(() => nav('/courses'))
      .finally(() => setLoading(false));
  }, [id, user]);

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    try {
      const res = await paymentsAPI.validate(coupon, id);
      setDiscount(res.data.coupon.discountValue);
      addToast(ar ? `✅ كوبون ${res.data.coupon.discountValue}% مطبّق!` : `✅ ${res.data.coupon.discountValue}% off applied!`);
    } catch (err) {
      addToast(err.response?.data?.error || (ar ? 'كوبون غير صالح' : 'Invalid coupon'), 'error');
    }
  };

  const processPayment = async () => {
    setProc(true);
    try {
      if (['visa','mastercard'].includes(method)) {
        await new Promise(r => setTimeout(r, 1500)); // simulate gateway
      }
      const res = await financeAPI.process({ courseId: id, paymentMethod: method, couponCode: coupon || undefined });
      setInvoice(res.data);
      setStep(3);
      addToast(ar ? 'تمت عملية الدفع! 🎉' : 'Payment successful! 🎉');
    } catch (err) {
      addToast(err.response?.data?.error || t('error'), 'error');
    } finally { setProc(false); }
  };

  if (loading) return <Spinner />;
  if (!course) return null;

  const finalPrice = course.price * (1 - discount / 100);
  const formatPrice = (p) => `$${p.toFixed(2)}`;

  const METHODS = [
    { id:'visa',          icon:'💳', label:'Visa',          desc: ar?'بطاقة Visa الائتمانية أو المدينة':'Visa credit or debit card', color:'#1A1F71' },
    { id:'mastercard',    icon:'💳', label:'MasterCard',    desc: ar?'بطاقة MasterCard':'MasterCard', color:'#EB001B' },
    { id:'paypal',        icon:'🅿️', label:'PayPal',        desc: ar?'الدفع عبر حساب PayPal':'Pay via PayPal account', color:'#003087' },
    { id:'zain_cash',     icon:'📱', label:'Zain Cash',     desc: ar?'محفظة زين كاش الإلكترونية':'Zain Cash mobile wallet', color:'#E31E24' },
    { id:'qi_card',       icon:'💳', label:'Qi Card',       desc: ar?'بطاقة كي الإلكترونية':'Qi Card electronic payment', color:'#0066CC' },
    { id:'western_union', icon:'🏦', label:'Western Union', desc: ar?'تحويل يدوي + تأكيد واتساب':'Manual transfer + WhatsApp confirmation', color:'#FFCC00' },
  ];

  const STEPS = ar ? ['تفاصيل الطلب','طريقة الدفع','تأكيد'] : ['Order Details','Payment','Confirmation'];

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg-primary)', padding:'32px 20px' }}>
      <div style={{ maxWidth:920, margin:'0 auto' }}>
        {/* Header with steps */}
        <div style={{ marginBottom:28 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
            <button className="btn btn-outline btn-sm" onClick={()=>step>1?setStep(s=>s-1):nav(`/courses/${id}`)}>
              {ar?'← رجوع':'← Back'}
            </button>
            <h1 style={{ fontSize:20, fontWeight:800 }}>💳 {ar?'إتمام الدفع':'Checkout'}</h1>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:0 }}>
            {STEPS.map((s,i)=>(
              <div key={i} style={{ display:'flex', alignItems:'center' }}>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                  <div style={{ width:28, height:28, borderRadius:'50%', background:step>i?'var(--success)':step===i+1?'var(--primary)':'var(--border)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800, color:step>i||step===i+1?'#000':'var(--text-muted)' }}>
                    {step>i?'✓':i+1}
                  </div>
                  <span style={{ fontSize:11, color:step===i+1?'var(--text-primary)':'var(--text-muted)', fontWeight:step===i+1?700:400, whiteSpace:'nowrap' }}>{s}</span>
                </div>
                {i<2 && <div style={{ width:60, height:2, background:step>i+1?'var(--success)':'var(--border)', margin:'0 8px', marginBottom:18 }}/>}
              </div>
            ))}
          </div>
        </div>

        {/* STEP 1 */}
        {step===1 && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:24, alignItems:'start' }}>
            <div>
              <div className="card" style={{ marginBottom:16 }}>
                <div className="card-header"><span style={{ fontWeight:700 }}>📦 {ar?'ملخص الطلب':'Order Summary'}</span></div>
                <div className="card-body">
                  <div style={{ display:'flex', gap:14, alignItems:'center', paddingBottom:16, marginBottom:16, borderBottom:'1px solid var(--border)' }}>
                    <div style={{ width:68, height:56, background:'linear-gradient(135deg,#1e3a5f,#2d4a6e)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem', flexShrink:0 }}>{course.thumbnail}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:15, marginBottom:4 }}>{ar?course.title:(course.titleEn||course.title)}</div>
                      <div style={{ fontSize:12, color:'var(--text-muted)' }}>👩‍🏫 {course.instructor?.name}</div>
                      <div style={{ fontSize:12, color:'var(--text-muted)' }}>⏱️ {course.duration} · 🎬 {course.lecturesCount} {ar?'محاضرة':'lec'}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:8, fontSize:14 }}>
                    <div style={{ display:'flex', justifyContent:'space-between' }}><span>{ar?'سعر الدورة':'Course Price'}</span><span>${course.price}</span></div>
                    {discount>0 && <div style={{ display:'flex', justifyContent:'space-between', color:'var(--success)' }}><span>{ar?`خصم ${discount}%`:`Discount ${discount}%`}</span><span>-${(course.price*discount/100).toFixed(2)}</span></div>}
                    <div style={{ display:'flex', justifyContent:'space-between', fontWeight:800, fontSize:17, color:'var(--primary)', paddingTop:8, borderTop:'1px solid var(--border)' }}><span>{ar?'الإجمالي':'Total'}</span><span>${finalPrice.toFixed(2)}</span></div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="card-header"><span style={{ fontWeight:700 }}>🎟️ {ar?'كوبون الخصم':'Coupon'}</span></div>
                <div className="card-body">
                  <div style={{ display:'flex', gap:8 }}>
                    <input className="form-control" placeholder={ar?'أدخل كود الكوبون...':'Enter coupon code...'} value={coupon} onChange={e=>setCoupon(e.target.value.toUpperCase())}/>
                    <button className="btn btn-primary" onClick={applyCoupon}>{ar?'تطبيق':'Apply'}</button>
                  </div>
                  {discount>0 && <div style={{ marginTop:8, fontSize:13, color:'var(--success)', fontWeight:600 }}>✅ {ar?`وفّرت $${(course.price*discount/100).toFixed(2)}`:`Saved $${(course.price*discount/100).toFixed(2)}`}</div>}
                  <div style={{ marginTop:8, fontSize:12, color:'var(--text-muted)' }}>💡 {ar?'جرّب: ERTIQAA50 أو WELCOME30':'Try: ERTIQAA50 or WELCOME30'}</div>
                </div>
              </div>
            </div>
            <div style={{ position:'sticky', top:80 }}>
              <div className="card">
                <div className="card-body" style={{ textAlign:'center' }}>
                  <div style={{ fontSize:'2.2rem', fontWeight:900, color:'var(--primary)', marginBottom:4 }}>${finalPrice.toFixed(2)}</div>
                  {discount>0 && <div style={{ fontSize:13, textDecoration:'line-through', color:'var(--text-muted)', marginBottom:12 }}>${course.price}</div>}
                  <button className="btn btn-primary" style={{ width:'100%', padding:14, fontSize:15, justifyContent:'center', marginBottom:12 }} onClick={()=>setStep(2)}>
                    {ar?'متابعة للدفع →':'Continue →'}
                  </button>
                  <div style={{ display:'flex', flexDirection:'column', gap:6, fontSize:12, color:'var(--text-muted)', textAlign:ar?'right':'left' }}>
                    <div>✅ {ar?'ضمان استرداد 30 يوم':'30-Day Money Back'}</div>
                    <div>🔒 {ar?'دفع آمن ومشفّر':'Secure Payment'}</div>
                    <div>📱 {ar?'وصول مدى الحياة':'Lifetime Access'}</div>
                    <div>🏆 {ar?'شهادة عند الإتمام':'Certificate on Completion'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step===2 && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:24, alignItems:'start' }}>
            <div>
              <div className="card">
                <div className="card-header"><span style={{ fontWeight:700 }}>💳 {ar?'اختر طريقة الدفع':'Choose Payment Method'}</span></div>
                <div className="card-body">
                  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                    {METHODS.map(m=>(
                      <div key={m.id} onClick={()=>setMethod(m.id)}
                        style={{ padding:'14px 16px', border:`2px solid ${method===m.id?'var(--primary)':'var(--border)'}`, borderRadius:10, cursor:'pointer', display:'flex', alignItems:'center', gap:14, background:method===m.id?'rgba(245,200,66,.05)':'transparent', transition:'all .15s' }}>
                        <div style={{ width:40, height:40, borderRadius:10, background:`${m.color}18`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.3rem', flexShrink:0 }}>{m.icon}</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:700, fontSize:14 }}>{m.label}</div>
                          <div style={{ fontSize:12, color:'var(--text-muted)' }}>{m.desc}</div>
                        </div>
                        <div style={{ width:20, height:20, borderRadius:'50%', border:`2px solid ${method===m.id?'var(--primary)':'var(--border)'}`, background:method===m.id?'var(--primary)':'transparent', flexShrink:0, transition:'all .15s' }}/>
                      </div>
                    ))}
                  </div>

                  {/* Card fields */}
                  {['visa','mastercard'].includes(method) && (
                    <div style={{ marginTop:16, padding:16, background:'var(--bg-primary)', borderRadius:10, border:'1px solid var(--border)' }}>
                      <div style={{ fontSize:13, fontWeight:700, marginBottom:12 }}>🔒 {ar?'بيانات البطاقة (محاكاة آمنة)':'Card Details (Secure Simulation)'}</div>
                      <div className="form-group"><label className="form-label">{ar?'رقم البطاقة':'Card Number'}</label><input className="form-control" placeholder="4532 •••• •••• ••••" maxLength={19}/></div>
                      <div className="grid-2">
                        <div className="form-group"><label className="form-label">{ar?'تاريخ الانتهاء':'Expiry'}</label><input className="form-control" placeholder="MM/YY"/></div>
                        <div className="form-group"><label className="form-label">CVV</label><input className="form-control" placeholder="•••" maxLength={3}/></div>
                      </div>
                      <div className="form-group"><label className="form-label">{ar?'اسم صاحب البطاقة':'Card Holder'}</label><input className="form-control" placeholder={ar?'الاسم بالإنجليزية':'Name as on card'}/></div>
                    </div>
                  )}
                  {method==='paypal' && (
                    <div style={{ marginTop:12, padding:14, background:'rgba(0,48,135,.06)', border:'1px solid rgba(0,48,135,.2)', borderRadius:10, fontSize:13 }}>
                      🅿️ {ar?'سيتم توجيهك إلى صفحة PayPal لإتمام الدفع بأمان.':'You will be redirected to PayPal to complete payment securely.'}
                    </div>
                  )}
                  {method==='zain_cash' && (
                    <div style={{ marginTop:12, padding:14, background:'rgba(227,30,36,.06)', border:'1px solid rgba(227,30,36,.2)', borderRadius:10, fontSize:13, lineHeight:1.7 }}>
                      📱 <strong>{ar?'خطوات Zain Cash:':'Zain Cash Steps:'}</strong><br/>
                      {ar?'1. افتح تطبيق Zain Cash\n2. أرسل المبلغ إلى: 07714097770\n3. أرسل رقم العملية على واتساب':'1. Open Zain Cash app\n2. Send to: 07714097770\n3. Send transaction ID via WhatsApp'}
                    </div>
                  )}
                  {method==='qi_card' && (
                    <div style={{ marginTop:12, padding:14, background:'rgba(0,102,204,.06)', border:'1px solid rgba(0,102,204,.2)', borderRadius:10, fontSize:13 }}>
                      💳 {ar?'أدخل رقم بطاقة Qi Card لإتمام الدفع.':'Enter your Qi Card number to complete payment.'}
                    </div>
                  )}
                  {method==='western_union' && (
                    <div style={{ marginTop:12, padding:14, background:'rgba(255,204,0,.08)', border:'1px solid rgba(255,204,0,.3)', borderRadius:10, fontSize:13, lineHeight:1.7 }}>
                      🏦 <strong>{ar?'تحويل ويسترن يونيون (يدوي):':'Western Union (Manual):'}</strong><br/>
                      {ar?'المستلم: هدى عبد العظيم، البصرة، العراق':'Receiver: Huda Elmuthefer, Basra, Iraq'}<br/>
                      {ar?'بعد التحويل أرسل رقم العملية على واتساب:':'After transfer, send MTCN to WhatsApp:'}<br/>
                      <strong>+964 771 409 7770</strong>
                    </div>
                  )}
                </div>
              </div>
              <button className="btn btn-primary" style={{ width:'100%', padding:14, fontSize:16, justifyContent:'center', marginTop:16 }} onClick={processPayment} disabled={processing}>
                {processing
                  ? <>{ar?'جاري معالجة الدفع...':'Processing...'} ⏳</>
                  : <>{ar?`💳 دفع $${finalPrice.toFixed(2)}`:`💳 Pay $${finalPrice.toFixed(2)}`}</>
                }
              </button>
              <div style={{ textAlign:'center', marginTop:10, fontSize:11, color:'var(--text-muted)' }}>
                🔒 {ar?'جميع المعاملات مشفّرة — لا نحتفظ ببيانات بطاقتك':'All transactions encrypted — we never store your card data'}
              </div>
            </div>
            <div style={{ position:'sticky', top:80 }}>
              <div className="card">
                <div className="card-body">
                  <div style={{ fontWeight:700, fontSize:13, marginBottom:12 }}>📦 {ar?'الطلب':'Order'}</div>
                  <div style={{ fontSize:13, marginBottom:8, color:'var(--text-secondary)' }}>{ar?course.title:(course.titleEn||course.title)}</div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontWeight:800, fontSize:16, color:'var(--primary)', paddingTop:10, borderTop:'1px solid var(--border)' }}>
                    <span>{ar?'الإجمالي':'Total'}</span><span>${finalPrice.toFixed(2)}</span>
                  </div>
                  {discount>0 && <div style={{ fontSize:11, color:'var(--success)', marginTop:4, fontWeight:600 }}>✅ {ar?`وفّرت $${(course.price*discount/100).toFixed(2)}`:`Saved $${(course.price*discount/100).toFixed(2)}`}</div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — Success */}
        {step===3 && invoice && (
          <div style={{ maxWidth:560, margin:'0 auto' }}>
            <div className="card" style={{ textAlign:'center', padding:'40px 32px', borderTop:'4px solid var(--success)' }}>
              <div style={{ fontSize:'4.5rem', marginBottom:16 }}>🎉</div>
              <h2 style={{ fontSize:22, fontWeight:900, color:'var(--success)', marginBottom:8 }}>{ar?'تمت عملية الدفع بنجاح!':'Payment Successful!'}</h2>
              <p style={{ fontSize:14, color:'var(--text-muted)', marginBottom:28 }}>{ar?'أنت الآن مسجّل في الدورة. يمكنك البدء بالتعلم فوراً!':'You are enrolled. Start learning immediately!'}</p>
              <div style={{ background:'var(--bg-primary)', borderRadius:12, padding:20, marginBottom:28, textAlign:ar?'right':'left' }}>
                <div style={{ fontWeight:800, fontSize:14, marginBottom:14, textAlign:'center', color:'var(--primary)' }}>🧾 {ar?'فاتورة الشراء':'Purchase Invoice'}</div>
                {[
                  [ar?'رقم الفاتورة':'Invoice #', invoice.payment?.invoiceNumber || invoice.invoiceNumber || '–'],
                  [ar?'الدورة':'Course', ar?course.title:(course.titleEn||course.title)],
                  [ar?'طريقة الدفع':'Method', METHODS.find(m=>m.id===method)?.label],
                  [ar?'المبلغ المدفوع':'Amount', `$${(invoice.payment?.amount||finalPrice).toFixed(2)}`],
                  [ar?'التاريخ':'Date', new Date().toLocaleDateString(ar?'ar-IQ':'en-US')],
                ].map(([k,v])=>(
                  <div key={k} style={{ display:'flex', justifyContent:'space-between', fontSize:13, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                    <span style={{ color:'var(--text-muted)' }}>{k}</span>
                    <span style={{ fontWeight:600 }}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:13, fontSize:15 }} onClick={()=>nav('/dashboard')}>
                  🎓 {ar?'ابدأ التعلم الآن':'Start Learning Now'}
                </button>
                <button className="btn btn-outline" style={{ width:'100%', justifyContent:'center' }} onClick={()=>nav('/courses')}>
                  {ar?'استكشف المزيد':'Explore More Courses'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
