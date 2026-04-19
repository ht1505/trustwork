import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import Button from '../components/ui/Button';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('freelancer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Register
      await api.post('/api/auth/register', { name, email, password, role });
      // Auto-login after registration
      const { data } = await api.post('/api/auth/login', { email, password });
      setAuth(data.data.user, data.data.accessToken);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Create your account</h1>
          <p className="text-muted">Join TrustWork and start transacting safely</p>
        </div>

        <div className="bg-card rounded-2xl border border-white/[0.06] p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-danger/10 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            {/* Role toggle */}
            <div>
              <label className="block text-sm font-medium text-muted mb-3">I am a</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('freelancer')}
                  className={`px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 border ${
                    role === 'freelancer'
                      ? 'bg-indigo/10 border-indigo text-indigo-light'
                      : 'bg-navy border-white/10 text-muted hover:border-white/20'
                  }`}
                >
                  <div className="text-lg mb-1">💻</div>
                  Freelancer
                </button>
                <button
                  type="button"
                  onClick={() => setRole('client')}
                  className={`px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 border ${
                    role === 'client'
                      ? 'bg-indigo/10 border-indigo text-indigo-light'
                      : 'bg-navy border-white/10 text-muted hover:border-white/20'
                  }`}
                >
                  <div className="text-lg mb-1">🏢</div>
                  Client
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="register-name" className="block text-sm font-medium text-muted mb-2">
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
                placeholder="Rahul Sharma"
              />
            </div>

            <div>
              <label htmlFor="register-email" className="block text-sm font-medium text-muted mb-2">
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="register-password" className="block text-sm font-medium text-muted mb-2">
                Password
              </label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
                placeholder="Minimum 6 characters"
              />
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create account
            </Button>
          </form>
        </div>

        <p className="text-center text-muted text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-light hover:text-indigo transition-colors font-medium">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
