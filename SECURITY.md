# Security Policy

CVUS stores student applications, personal details and uploaded documents, so we take security reports seriously.

## Supported version

| Version | Supported |
| --- | --- |
| `main` branch / the live site at [cvus-project.vercel.app](https://cvus-project.vercel.app) | ✅ |
| Older commits | ❌ |

## Reporting a vulnerability

**Please don't open a public issue for a security problem.**

Report it privately through GitHub instead:

1. Open the repository's **[Security tab](https://github.com/Stablhr/Enrollment-System/security)**.
2. Click **Report a vulnerability**.
3. Include:
   - what the problem is and what someone could do with it
   - steps to reproduce it (which page or API endpoint, and which account type: student or faculty)
   - any idea for a fix, if you have one

Only the maintainers can see the report. We'll reply as soon as we can, and credit you once it's fixed unless you'd rather stay anonymous.

## What's already protected

**Accounts and sign-in**
- Passwords are hashed with **bcrypt**; new passwords must meet a strength checklist.
- Sign-in uses **JWT** access and refresh tokens in **HTTP-only cookies**. Refresh tokens rotate on every use, and reusing an old one signs out that whole session family.
- **CSRF tokens** protect every request that changes data.
- **Rate limits:** 10 wrong passwords per email per 15 minutes; sign-up, verification and reset codes have their own limit.
- Faculty accounts can only be created by someone with server access (`npm run seed:admin`); there is no public faculty sign-up.

**Data and documents**
- Every request body is validated with **Zod**, and `$`-prefixed keys are stripped to prevent NoSQL injection.
- Students can only see and download **their own** application and files; faculty actions are checked on the server for every request.
- Uploads are limited to JPG, PNG or PDF, 1 MB each, and served with the stored file type plus `nosniff`.
- Faculty remarks and names are escaped before they go into emails.

**Hosting**
- **Helmet** security headers, CORS limited to the site's own address, HTTPS redirect in production.
- Secrets live only in Vercel's project settings; `.env` files are never committed or uploaded (both apps have a `.vercelignore`).

## Rules for testing

- Only test against your own accounts and data. Never read, change or delete another student's information.
- Don't run denial-of-service attacks or automated floods against the live site.
- Give us reasonable time to fix a problem before talking about it publicly.

## Out of scope

- Problems in third-party packages (please report those to the package itself; we track them with `npm audit`)
- Attacks that need physical access to someone's device, or social engineering
- The in-memory rate-limit counts resetting when the server restarts (a known, documented limit)

Thank you for helping keep CVUS and its students safe.
