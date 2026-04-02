# MailMind — AI Email Assistant
### Production-ready · IMAP/SMTP · Freemium · Play Store Ready

---

## Complete File Structure

```
mailmind/
├── schema.sql                          ← Run in Supabase SQL Editor
├── render.yaml                         ← Free Render.com deployment
├── backend/
│   ├── main.py                         ← FastAPI entry point
│   ├── config.py                       ← Settings
│   ├── requirements.txt
│   ├── .env.example
│   ├── db/client.py                    ← Supabase client (HTTP/1.1 fix)
│   ├── middleware/auth.py              ← JWT validation
│   ├── models/schemas.py               ← All Pydantic models
│   ├── services/
│   │   ├── imap_service.py             ← IMAP fetch + SMTP send
│   │   └── ai_service.py              ← OpenAI integration
│   └── routers/
│       ├── auth.py                     ← POST /auth/signup, /signin, /refresh
│       ├── accounts.py                 ← CRUD + sync connected accounts
│       ├── emails.py                   ← List, filter, star, archive, delete
│       ├── ai.py                       ← POST /ai/generate-reply + credits
│       ├── drafts.py                   ← List, approve, discard drafts
│       └── profile.py                  ← Get/update profile, upgrade plan
└── mobile/
    ├── app.json                        ← Expo config
    ├── package.json
    ├── babel.config.js
    ├── .env.example
    ├── services/
    │   ├── api.js                      ← Full API client + token refresh
    │   └── theme.js                    ← Design tokens
    ├── store/useStore.js               ← Zustand global state
    ├── components/ui/index.js          ← Button, Input, Card, Avatar, etc.
    └── app/
        ├── _layout.js                  ← Root layout + auth gate
        ├── onboarding.js               ← Connect first email account
        ├── (auth)/
        │   ├── signin.js
        │   └── signup.js
        ├── (tabs)/
        │   ├── inbox.js                ← Email list + filters + search
        │   ├── drafts.js               ← Pending / sent / discarded drafts
        │   └── settings.js             ← Accounts, credits, upgrade, signout
        ├── email/[id].js               ← Email detail + AI reply generation
        └── draft/[id].js               ← Review, edit, send draft
```

---

## 1. Supabase Setup

1. Create project at [supabase.com](https://supabase.com) (free tier)
2. **SQL Editor → New Query → paste `schema.sql` → Run**
3. **Settings → API**, copy:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` key → `SUPABASE_KEY`
   - `JWT Secret` → `SUPABASE_JWT_SECRET`
4. **Auth → Email** → disable "Confirm email" for development

---

## 2. Backend Local Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Fill in .env with your keys

uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**API docs:** http://localhost:8000/docs

### All API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | ✗ | Create account |
| POST | `/auth/signin` | ✗ | Get JWT tokens |
| POST | `/auth/refresh` | ✗ | Refresh access token |
| GET | `/accounts` | ✓ | List connected accounts |
| POST | `/accounts` | ✓ | Connect IMAP/SMTP account |
| POST | `/accounts/{id}/sync` | ✓ | Fetch new emails |
| DELETE | `/accounts/{id}` | ✓ | Remove account |
| GET | `/emails` | ✓ | List emails (filterable) |
| GET | `/emails/stats` | ✓ | Unread/urgent counts |
| GET | `/emails/{id}` | ✓ | Email detail |
| PATCH | `/emails/{id}/star` | ✓ | Toggle star |
| PATCH | `/emails/{id}/archive` | ✓ | Archive |
| PATCH | `/emails/{id}/read` | ✓ | Mark read/unread |
| DELETE | `/emails/{id}` | ✓ | Delete |
| POST | `/ai/generate-reply` | ✓ | Generate AI draft |
| GET | `/ai/credits` | ✓ | Check credit usage |
| GET | `/drafts` | ✓ | List drafts |
| GET | `/drafts/{id}` | ✓ | Draft detail |
| POST | `/drafts/approve` | ✓ | Send draft via SMTP |
| DELETE | `/drafts/{id}` | ✓ | Discard draft |
| GET | `/profile` | ✓ | Get profile |
| PATCH | `/profile` | ✓ | Update profile |
| POST | `/profile/upgrade` | ✓ | Upgrade to Pro |

---

## 3. Mobile App Setup

```bash
cd mobile
npm install
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to your backend IP

npx expo start
```

**On physical device:** phone and PC must be on same Wi-Fi.
Use your PC's LAN IP, e.g. `http://192.168.1.10:8000`

**On emulator:**
- Press `a` for Android (requires Android Studio + emulator running)
- Press `i` for iOS (Mac + Xcode only)

### Gmail App Password Setup
1. [myaccount.google.com/security](https://myaccount.google.com/security)
2. Enable 2-Step Verification
3. Search "App passwords" → Create one for Mail
4. Use the 16-char password in the app (not your Google password)

### Common IMAP Settings
| Provider | IMAP Host | IMAP Port | SMTP Host | SMTP Port |
|----------|-----------|-----------|-----------|-----------|
| Gmail | imap.gmail.com | 993 | smtp.gmail.com | 587 |
| Outlook | outlook.office365.com | 993 | smtp.office365.com | 587 |
| Yahoo | imap.mail.yahoo.com | 993 | smtp.mail.yahoo.com | 465 |
| iCloud | imap.mail.me.com | 993 | smtp.mail.me.com | 587 |

---

## 4. Deploy to Render (Free)

1. Push project to GitHub
2. [render.com](https://render.com) → New → Web Service → connect repo
3. Render detects `render.yaml` automatically
4. Add env vars in Render dashboard
5. Deploy → copy your URL (e.g. `https://mailmind-api.onrender.com`)
6. Update `EXPO_PUBLIC_API_URL` in mobile `.env`

**Note:** Free Render tier sleeps after 15min inactivity. First request takes ~30s.

---

## 5. Play Store Submission

### Step 1 — EAS Build (Expo Application Services)
```bash
npm install -g eas-cli
eas login
eas build:configure

# Build AAB for Play Store
eas build --platform android --profile production
```

### Step 2 — `eas.json` config
```json
{
  "build": {
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

### Step 3 — Play Store checklist
- [ ] [play.google.com/console](https://play.google.com/console) → Create app
- [ ] $25 one-time developer registration fee
- [ ] Upload the `.aab` file from EAS build
- [ ] Add store listing: title, description, screenshots
- [ ] Privacy policy URL (required — host a simple HTML page)
- [ ] Set content rating (complete questionnaire)
- [ ] Choose countries for distribution
- [ ] Submit for review (typically 1-7 days)

### Privacy Policy must mention:
- Email credentials stored locally (base64, encourage users to read)
- Email content sent to OpenAI for processing
- No data sold to third parties
- User can delete account and data

---

## 6. Freemium Monetization

### Current setup:
- **Free:** 20 AI replies/month
- **Pro:** 500 AI replies/month ($4.99/month)

### To add real payments (Play Store billing):

**Option A — RevenueCat (recommended):**
```bash
npm install react-native-purchases
```
- Create products in Play Console
- Connect RevenueCat → handles billing, receipts, webhooks
- Call `upgradeToProLocal()` after successful purchase verification

**Option B — Stripe:**
- Add Stripe to backend (`stripe` Python package)
- Create `/payments/checkout` endpoint
- Open Stripe Checkout in WebView → verify webhook → upgrade plan

### Credit reset (monthly):
Create a Supabase Edge Function or cron job:
```sql
-- Run on 1st of each month
UPDATE profiles SET ai_credits_used = 0;
```

---

## 7. Architecture Decisions

| Decision | Why |
|----------|-----|
| IMAP/SMTP only | No OAuth app approval needed. Works with all email providers. |
| Zustand | Minimal, no boilerplate, replaces Redux for this scale |
| Supabase Auth | JWT out of the box, Row Level Security, free tier generous |
| gpt-4o-mini | ~10x cheaper than gpt-4o, fast, good enough for email replies |
| base64 password storage | Simple for MVP; upgrade to Supabase Vault for production |
| HTTP/1.1 forced | Fixes Windows WinError 10035 with supabase-py v2 |
| Per-user credit counter | Freemium gating without a payment wall on every feature |

"extra": {
      "eas": { "projectId": "your-eas-project-id" }
    }