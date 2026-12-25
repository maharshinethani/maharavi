import { type ReactNode, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';import {
  LayoutDashboard, Globe, FolderKanban, Layers, Image as ImageIcon, Star, HelpCircle,
  Newspaper, Inbox, Mail, Search as SearchIcon, BarChart3, Settings as SettingsIcon,
  Users, LogOut, Menu, ExternalLink,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/authContext';
import { Logo } from '@/components/layout/Navbar';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/services', label: 'Services', icon: Globe },
  { to: '/admin/portfolio', label: 'Portfolio', icon: FolderKanban },
  { to: '/admin/case-studies', label: 'Case Studies', icon: Layers },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { to: '/admin/testimonials', label: 'Testimonials', icon: Star },
  { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/admin/blog', label: 'Blog', icon: Newspaper },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/seo', label: 'SEO Manager', icon: SearchIcon },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
  { to: '/admin/users', label: 'Admin Users', icon: Users },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!loading) setChecked(true);
  }, [loading]);

  // `isAdmin` resolves asynchronously after `loading` clears; treat the
  // role check as still-in-progress while a user exists but the role is
  // not yet known, so a signed-in admin is never bounced to login.
  const roleCheckPending = checked && !!user && !isAdmin;
  const [roleSettled, setRoleSettled] = useState(false);
  useEffect(() => {
    if (!roleCheckPending) setRoleSettled(true);
  }, [roleCheckPending]);

  useEffect(() => {
    if (roleSettled && (!user || !isAdmin)) {
      navigate('/admin/login', { replace: true });
    }
  }, [roleSettled, user, isAdmin, navigate]);

  if (loading || !checked || (user && !roleSettled && !isAdmin)) {
    return (
      <div className="min-h-screen bg-midnight-deep flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-cyan-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) return null;

  return (
    <div className="min-h-screen bg-midnight-deep flex">
      <aside
        className={`fixed lg:sticky top-0 h-screen w-64 shrink-0 border-r border-white/10 bg-midnight z-40 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center px-5 border-b border-white/10">
          <Logo compact />
          <span className="ml-3 text-sm font-semibold text-coolwhite">Admin</span>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin navigation">
          {NAV.map(({ to, label, icon: Icon, ...rest }) => (
            <NavLink
              key={to}
              to={to}
              end={'end' in rest ? rest.end : false}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-surface text-cyan-accent' : 'text-muted-text hover:text-coolwhite hover:bg-white/5'
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm text-muted-text hover:text-coolwhite hover:bg-white/5">
            <ExternalLink size={17} />
            View website
          </Link>
          <button
            onClick={async () => {
              await signOut();
              navigate('/admin/login');
            }}
            className="w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-20 glass h-14 flex items-center px-4">
          <button onClick={() => setSidebarOpen(true)} aria-label="Open admin menu" className="p-2 text-coolwhite">
            <Menu size={20} />
          </button>
          <span className="ml-3 text-sm font-semibold text-coolwhite">Maharavi Admin</span>
        </header>
        <div className="p-5 md:p-8 max-w-7xl">{children}</div>
      </div>
    </div>
  );
}
