import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAuthStore from '../../store/authStore';
import api from '../../api/axios';
import Badge from '../ui/Badge';

export default function Navbar() {
  const { user, accessToken, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Proceed even if logout API fails
    }
    clearAuth();
    navigate('/');
  };

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-40 border-b border-white/[0.06] bg-navy/80 backdrop-blur-xl"
    >
      <div className="max-w-[1100px] mx-auto px-6 h-16 flex items-center justify-between">
        {/* Wordmark */}
        <Link to={accessToken ? '/dashboard' : '/'} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <span className="text-xl font-bold text-white tracking-tight">TrustWork</span>
        </Link>

        {/* Right side */}
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-3">
              <span className="text-sm text-white font-medium">{user.name}</span>
              <Badge status={user.role === 'client' ? 'ACTIVE' : 'ESCROWED'} className="!text-[10px]" />
            </div>
            <button
              onClick={handleLogout}
              className="text-sm text-muted hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm text-muted hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold text-white bg-indigo hover:bg-indigo-dark px-4 py-2 rounded-lg transition-colors"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </motion.nav>
  );
}
