import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createSessionToken, isSessionConfigured, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth'

type FirebaseAccount = {
  email?: string
  emailVerified?: boolean
  providerUserInfo?: { providerId?: string }[]
}

/** Exchanges a verified Firebase Google identity for the app's admin session. */
export async function POST(request: Request) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim()
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!apiKey || !adminEmail || !isSessionConfigured()) {
    return NextResponse.json({ error: 'Google admin sign-in is not configured yet.' }, { status: 503 })
  }

  const body = await request.json().catch(() => null) as { idToken?: unknown } | null
  const idToken = typeof body?.idToken === 'string' ? body.idToken : ''
  if (!idToken || idToken.length > 10_000) {
    return NextResponse.json({ error: 'A valid Google sign-in token is required.' }, { status: 400 })
  }

  try {
    const verification = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      },
    )
    const result = await verification.json().catch(() => null) as { users?: FirebaseAccount[] } | null
    if (!verification.ok || !result?.users?.[0]) {
      return NextResponse.json({ error: 'Google sign-in could not be verified. Please try again.' }, { status: 401 })
    }

    const user = result.users[0]
    const email = user.email?.trim().toLowerCase()
    const signedInWithGoogle = user.providerUserInfo?.some((provider) => provider.providerId === 'google.com') === true
    if (!email || email !== adminEmail || user.emailVerified !== true || !signedInWithGoogle) {
      return NextResponse.json({ error: 'This Google account is not authorized for admin access.' }, { status: 403 })
    }

    const token = await createSessionToken(adminEmail)
    if (!token) {
      return NextResponse.json({ error: 'Could not start an admin session. Check SESSION_SECRET.' }, { status: 503 })
    }

    const store = await cookies()
    store.set(SESSION_COOKIE, token, sessionCookieOptions)
    return NextResponse.json({ email: adminEmail })
  } catch (error) {
    console.error('[auth] Google sign-in verification failed:', error)
    return NextResponse.json({ error: 'Google sign-in is temporarily unavailable.' }, { status: 503 })
  }
}
