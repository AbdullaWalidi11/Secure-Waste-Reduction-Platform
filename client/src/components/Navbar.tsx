import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, Trophy, ShieldCheck, LogOut, LayoutDashboard, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = (path: string) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-emerald-100 text-emerald-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-emerald-700">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <span>YeşilAdım</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user && (
            <Link to="/" className={navLinkClass('/')}>
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Panelim</span>
            </Link>
          )}

          <Link to="/leaderboard" className={navLinkClass('/leaderboard')}>
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Liderlik Tablosu</span>
          </Link>

          {user?.role === 'ADMIN' && (
            <Link to="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Yönetici</span>
            </Link>
          )}

          {user ? (
            <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-800">@{user.username}</p>
                <p className="text-xs font-medium text-emerald-600">{user.points} puan</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-700 hover:border-red-200"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Çıkış</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="ml-2 flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Giriş Yap</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}