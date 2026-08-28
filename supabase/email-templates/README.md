# Email Setup Guide

## 1. Resend SMTP (fixes email deliverability)

### Create Resend account
1. Sign up at [resend.com](https://resend.com) (free: 100 emails/day, 3,000/month)

### Verify your domain
1. Resend Dashboard → **Domains** → **Add Domain** → enter `mail.tabishbot.com` (subdomain — keeps sending reputation separate from root domain)
2. Resend shows DNS records (DKIM TXT, 2 sending CNAMEs, optional DMARC TXT)
3. Add these records in **BigRock DNS management** for `tabishbot.com`
4. Back in Resend, click **Verify** (DNS can take minutes to hours) — DONE, verified Aug 28

> Note: You do NOT need a real inbox for the sender address. Sending from
> `noreply@mail.tabishbot.com` works because the subdomain is verified in Resend.
> A Reply-To of `support@tabishbot.com` (your real BigRock inbox) can be set so
> replies reach you.

### Get SMTP credentials
- Host: `smtp.resend.com`
- Port: `465`
- Username: `resend`
- Password: your Resend API key (starts with `re_`)

### Configure Supabase
1. Supabase Dashboard → **Authentication → Emails → SMTP Settings**
2. Enable **Custom SMTP**
3. Fill in:
   - Sender email: `noreply@mail.tabishbot.com`
   - Sender name: `AI Research Agent`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: `re_...` (your Resend API key)
4. Save

## 2. Custom email templates

1. Supabase Dashboard → **Authentication → Emails → Templates**
2. For each template, paste the matching HTML file:
   - **Confirm signup** → `confirm-signup.html`
   - **Reset Password** → `reset-password.html`
   - **Magic Link** → `magic-link.html`
   - **Password changed** (Security section) → `password-changed.html`
3. Save each one

### Security notifications (toggles)
- **Password changed** → ON (fires when a user resets their password)
- **Email address changed** → OFF (the app has no email-change UI, so it never fires)
- Phone / MFA notifications → OFF (those features aren't enabled)

## 3. Enable password reset

Password reset is enabled by default in Supabase. The app now has:
- `/forgot-password` — request a reset link
- `/reset-password` — set a new password after clicking the link

No extra Supabase config needed beyond the SMTP setup above.

## 4. Redirect URLs (required)

Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs**, add:
```
https://research-agent.tabishbot.com/api/auth/callback
https://research-agent.tabishbot.com/**
```
