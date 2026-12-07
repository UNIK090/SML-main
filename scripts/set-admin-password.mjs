// Generates the admin credential environment variables.
//
// Usage:
//   node scripts/set-admin-password.mjs                 # prompts, hides what you type
//   node scripts/set-admin-password.mjs --email a@b.com # skip the email prompt
//   node scripts/set-admin-password.mjs --email a@b.com --password 'secret'   # no prompts
//   node scripts/set-admin-password.mjs --email a@b.com --password - < pw.txt # read it from stdin
//
// The password is never written to disk by this script. It prints the three
// lines to paste into .env.local, then exits.

import { createInterface } from 'node:readline'
import { randomBytes, scryptSync } from 'node:crypto'

// The scrypt hash is built here rather than imported from lib/auth.ts.
//
// lib/auth.ts pulls in ./session-edge, which is written for the bundler and uses
// extensionless imports; Node's own TypeScript loader rejects those, so importing
// it made this script fail with "Cannot find module ./session-edge" before it
// ever prompted. The format is fixed (scrypt:<salt-hex>:<key-hex>, 64-byte key)
// and verifyPassword in lib/auth.ts checks exactly this, so inlining the four
// lines is both simpler and the only way the script runs on a plain `node`.
function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)
  return `scrypt:${salt.toString('hex')}:${derived.toString('hex')}`
}

function argument(name) {
  const index = process.argv.indexOf(name)
  return index === -1 ? undefined : process.argv[index + 1]
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const onData = (char) => {
      // Mute the echo while a hidden answer is typed.
      if (hidden && char.toString() !== '\r' && char.toString() !== '\n') {
        process.stdout.write('\x1b[2K\x1b[200D' + question + '*'.repeat(rl.line.length))
      }
    }
    if (hidden) process.stdin.on('data', onData)
    rl.question(question, (answer) => {
      if (hidden) process.stdin.off('data', onData)
      rl.close()
      if (hidden) process.stdout.write('\n')
      resolve(answer)
    })
  })
}

const email = (argument('--email') ?? (await ask('Admin email: '))).trim().toLowerCase()
if (!email) {
  console.error('An admin email is required.')
  process.exit(1)
}

const password = await (async () => {
  const given = argument('--password')
  if (given === '-') {
    // Read the first line of stdin. Handy for CI secrets, and it dodges the
    // hidden-echo prompt, which does not work when stdin is a pipe.
    const chunks = []
    for await (const chunk of process.stdin) chunks.push(chunk)
    return Buffer.concat(chunks).toString('utf8').split(/\r?\n/)[0]
  }
  if (given !== undefined) return given

  const first = await ask('Admin password (min 8 characters): ', { hidden: true })
  const second = await ask('Confirm password: ', { hidden: true })
  if (first !== second) {
    console.error('The two passwords did not match.')
    process.exit(1)
  }
  return first
})()

if (password.length < 8) {
  console.error('Please choose a password of at least 8 characters.')
  process.exit(1)
}

console.log('\nPaste these three lines into .env.local (replace any existing ones):\n')
console.log(`ADMIN_EMAIL=${email}`)
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`)
console.log(`SESSION_SECRET=${randomBytes(32).toString('base64url')}`)
console.log('\nKeep SESSION_SECRET private. Changing it signs every admin out.')
