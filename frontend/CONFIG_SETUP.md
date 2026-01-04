# Configuration Setup

## About config.js

Since this is a **frontend-only application** using vanilla JavaScript, we use a `config.js` file for configuration instead of `.env` files (which require a build tool or backend).

## Setup Steps

1. **Copy the example file**:
   ```bash
   cp frontend/js/config.example.js frontend/js/config.js
   ```

2. **Edit `frontend/js/config.js`**:
   - Replace `YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com` with your actual Google Client ID
   - Save the file

3. **The config.js file is already loaded** in `login.html` and `signup.html`

## Important Notes

### Google OAuth Client IDs are Public
- ✅ Google OAuth Client IDs are **designed to be public**
- ✅ They're safe to include in frontend JavaScript code
- ✅ They're visible to anyone who views your page source
- ✅ This is expected behavior and secure by design

### Why not .env files?
- ❌ Browsers cannot read `.env` files directly
- ❌ `.env` files work with build tools (Vite, Webpack, etc.) or Node.js backends
- ✅ For vanilla JavaScript frontend apps, use `config.js` instead

### Security Best Practices
1. **Client IDs**: Safe to expose (they're public anyway)
2. **Client Secrets**: NEVER put these in frontend code (they belong in backend only)
3. **API Keys**: Depends on the service - Google OAuth Client IDs are safe to expose

## Alternative: Keep it in auth.js

If you prefer, you can keep the Client ID directly in `auth.js` (it was working that way before). The `config.js` approach just helps organize configuration if you have multiple values to manage.

To revert to the old approach:
1. Remove `<script src="js/config.js"></script>` from login.html and signup.html
2. Add the Client ID constant back to auth.js (see the commented code)

## File Structure

```
frontend/js/
  ├── config.js          ← Your actual config (add your values here)
  ├── config.example.js  ← Example template (safe to commit to git)
  ├── auth-session.js    ← Session management
  ├── auth.js            ← Authentication logic (uses config.js)
  └── planner.js         ← Planner page logic
```

## Git Configuration

The `config.js` file is NOT in `.gitignore` by default, so your Client ID will be committed to git. This is fine since Client IDs are public.

If you want to keep `config.js` local only (not commit it):
1. Add `frontend/js/config.js` to `.gitignore`
2. Make sure `config.example.js` is committed (as a template)

