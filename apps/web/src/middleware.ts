import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Define protected routes
  const isProtectedRoute =
    path.startsWith('/dashboard') ||
    path.startsWith('/workouts') ||
    path.startsWith('/classes') ||
    path.startsWith('/profile') ||
    path.startsWith('/settings');

  // Define auth routes
  const isAuthRoute = path === '/login' || path === '/register';

  // For now, we'll just let everything through since we're using localStorage
  // We'll implement proper cookie-based auth later

  // Uncomment this when we implement cookie-based auth:
  /*
  const token = request.cookies.get('baakapp_auth_token')?.value;

  if (isProtectedRoute && !token) {
    const url = new URL('/login', request.url);
    url.searchParams.set('from', path);
    return NextResponse.redirect(url);
  }

  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  */

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};