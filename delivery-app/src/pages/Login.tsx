import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Truck, Mail, Lock, User, Phone, MapPin, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const { login, signup } = useAuth();
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignup) {
        await signup({ name, email, password, phone: phone || undefined, location: location || undefined });
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      const code = err.response?.data?.code;
      let msg = err.response?.data?.message || err.message || 'Something went wrong';
      
      // Provide clearer error messages for common cases
      if (code === 'EMAIL_EXISTS') {
        msg = 'This email is already registered. Switch to Sign In below.';
      } else if (code === 'WRONG_PASSWORD') {
        msg = 'Incorrect password. Please check and try again.';
      } else if (code === 'USER_NOT_FOUND') {
        msg = 'No account found with this email. Please Register first.';
      } else if (!err.response) {
        msg = 'Cannot connect to server. Please make sure the backend is running on port 5000.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0f9ff 100%)' }}>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 32 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 72, height: 72, borderRadius: 20, background: 'linear-gradient(135deg, #16a34a, #15803d)',
            boxShadow: '0 8px 25px rgba(22, 163, 74, 0.3)', marginBottom: 16,
          }}>
            <Truck size={36} color="#fff" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#15803d' }}>FarmPulse</h1>
          <p style={{ color: '#6b7280', fontSize: 15, marginTop: 4 }}>Delivery Partner</p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            {isSignup ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24 }}>
            {isSignup ? 'Register as a delivery partner' : 'Sign in to your delivery account'}
          </p>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 12, marginBottom: 16, color: '#dc2626', fontSize: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {isSignup && (
              <>
                <div>
                  <label className="label"><User size={14} style={{ display: 'inline', marginRight: 6 }} />Full Name</label>
                  <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" required />
                </div>
                <div>
                  <label className="label"><Phone size={14} style={{ display: 'inline', marginRight: 6 }} />Phone</label>
                  <input className="input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 9876543210" />
                </div>
                <div>
                  <label className="label"><MapPin size={14} style={{ display: 'inline', marginRight: 6 }} />City / Area</label>
                  <input className="input" value={location} onChange={e => setLocation(e.target.value)} placeholder="Chennai, Tamil Nadu" />
                </div>
              </>
            )}
            <div>
              <label className="label"><Mail size={14} style={{ display: 'inline', marginRight: 6 }} />Email</label>
              <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
            </div>
            <div>
              <label className="label"><Lock size={14} style={{ display: 'inline', marginRight: 6 }} />Password</label>
              <div style={{ position: 'relative' }}>
                <input className="input" type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} style={{ paddingRight: 44 }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                : <><ArrowRight size={18} />{isSignup ? 'Create Account' : 'Sign In'}</>}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#6b7280' }}>
            {isSignup ? 'Already have an account?' : "Don't have an account?"}
            <button
              onClick={() => { setIsSignup(!isSignup); setError(''); }}
              style={{ background: 'none', border: 'none', color: '#16a34a', fontWeight: 600, cursor: 'pointer', marginLeft: 4 }}
            >
              {isSignup ? 'Sign In' : 'Register'}
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: 12, marginTop: 24 }}>
          This app is exclusively for FarmPulse delivery partners
        </p>
      </div>
    </div>
  );
}
