'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Menu, X, Home, Dumbbell, Calendar, BarChart3, User, Settings,
  LogOut, BookOpen, Users, Target, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/utils';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout: authLogout } = useAuth();

  const handleLogout = () => {
    authLogout();
  };

  if (!user) return null;

  const navigation = {
    TRAINER: [
      { name: 'Dashboard', href: '/dashboard/trainer', icon: Home },
      { name: 'Workouts', href: '/workouts', icon: Dumbbell },
      { name: 'Clients', href: '/clients', icon: Users },
      { name: 'Classes', href: '/manage-classes', icon: Calendar },
      { name: 'My Bookings', href: '/my-bookings', icon: Calendar },
      { name: 'Profile', href: '/profile', icon: User },
    ],
    CLIENT: [
      { name: 'Dashboard', href: '/dashboard/client', icon: Home },
      { name: 'My Workouts', href: '/my-workouts', icon: Target },
      { name: 'Progress', href: '/progress', icon: BarChart3 },
      { name: 'Workout Library', href: '/workouts', icon: BookOpen },
      { name: 'Classes', href: '/classes', icon: Calendar },
      { name: 'My Bookings', href: '/my-bookings', icon: Calendar },
      { name: 'Profile', href: '/profile', icon: User },
    ],
    ADMIN: [
      { name: 'Dashboard', href: '/dashboard/admin', icon: Home },
      { name: 'Users', href: '/admin/users', icon: Users },
      { name: 'Workouts', href: '/workouts', icon: Dumbbell },
      { name: 'Classes', href: '/manage-classes', icon: Calendar },
      { name: 'Settings', href: '/settings', icon: Settings },
    ],
  };

  const userNav = navigation[user.role as keyof typeof navigation] || navigation.CLIENT;

  return (
    <nav className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link href="/" className="flex items-center">
              <span className="text-2xl font-bold text-primary">BaakApp</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden sm:ml-8 sm:flex sm:space-x-4">
              {userNav.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href ||
                               (item.href !== '/' && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      'inline-flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                      isActive
                        ? 'text-primary bg-primary/10'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* User Menu */}
          <div className="hidden sm:flex sm:items-center sm:space-x-4">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              <span className="font-medium">{user.firstName} {user.lastName}</span>
              <span className="ml-2 text-xs bg-gray-100 dark:bg-slate-700 px-2 py-1 rounded">
                {user.role}
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center sm:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="sm:hidden">
          <div className="pt-2 pb-3 space-y-1">
            {userNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href ||
                             (item.href !== '/' && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'block pl-3 pr-4 py-2 text-base font-medium border-l-4 transition-colors',
                    isActive
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'border-transparent text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-900 dark:hover:text-white'
                  )}
                >
                  <div className="flex items-center">
                    <Icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </div>
                </Link>
              );
            })}

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 pb-3">
              <div className="px-4 mb-3">
                <div className="text-base font-medium text-gray-800 dark:text-gray-200">
                  {user.firstName} {user.lastName}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="block w-full text-left px-4 py-2 text-base font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white"
              >
                <LogOut className="inline mr-3 h-5 w-5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}