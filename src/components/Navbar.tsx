import { Link, useLocation } from 'react-router-dom';
import { User as FirebaseUser } from 'firebase/auth';
import { Shield, CalendarPlus } from 'lucide-react';
import { cn, asset } from '../lib/utils';
import { Button } from './ui';
import { showCaseStudy } from '../data/content';

interface NavbarProps {
  user: FirebaseUser | null;
}

export default function Navbar({ user }: NavbarProps) {
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Our Physios', path: '/physios' },
    ...(showCaseStudy ? [{ name: 'Case Study', path: '/case-study' }] : []),
    { name: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) =>
    location.pathname === path || (path === '/case-study' && location.pathname.startsWith('/work/'));
  const isAdminPath = location.pathname.startsWith('/admin');

  return (
    <header className="bg-paper/90 backdrop-blur-md border-b border-ink-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-18 py-3">
          <Link to="/" className="flex items-center shrink-0">
            <img
              src={asset('logo-horizontal.png')}
              alt="Rewake Physio & Rehab"
              className="h-8 sm:h-10 w-auto"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  'px-4 py-2 rounded-full text-sm font-semibold transition-colors',
                  isActive(link.path)
                    ? 'bg-primary-50 text-primary-800'
                    : 'text-ink-600 hover:text-ink-900 hover:bg-ink-50'
                )}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Hidden on the booking page itself — the patient is already booking */}
            {location.pathname !== '/book' && (
              <Button to="/book" size="sm" icon={CalendarPlus} className="py-2.5 shadow-sm">
                Book Now
              </Button>
            )}
            <Link
              to={user ? '/admin' : '/admin/login'}
              title="Admin portal"
              aria-label="Admin portal"
              className={cn(
                'p-2.5 rounded-full transition-colors',
                isAdminPath
                  ? 'bg-primary-100 text-primary-800'
                  : 'text-ink-400 hover:text-ink-700 hover:bg-ink-50'
              )}
            >
              <Shield className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
