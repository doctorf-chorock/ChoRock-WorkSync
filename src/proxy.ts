import { type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/proxy'

export async function middleware(request: NextRequest) {
  const { client, response } = createClient(request)

  // This will refresh the session if it's expired
  const {
    data: { user },
  } = await client.auth.getUser()

  // Protected routes logic
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') || request.nextUrl.pathname.startsWith('/signup')
  
  if (!user && !isAuthPage && request.nextUrl.pathname !== '/') {
    return Response.redirect(new URL('/login', request.url))
  }

  if (user && isAuthPage) {
    return Response.redirect(new URL('/calendar', request.url))
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
