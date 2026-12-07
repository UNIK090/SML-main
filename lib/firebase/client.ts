'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'

let auth: Auth | null = null

export function getFirebaseAuth(): Auth {
  if (auth) return auth

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  if (!apiKey?.trim() || !authDomain?.trim() || !projectId?.trim() || !appId?.trim()) {
    throw new Error('Google sign-in needs the Firebase web app settings in the environment.')
  }

  const app = getApps().length > 0 ? getApp() : initializeApp({ apiKey, authDomain, projectId, appId })
  auth = getAuth(app)
  return auth
}
