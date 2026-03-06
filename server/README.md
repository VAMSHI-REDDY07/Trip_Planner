
# AgentVoyager - OAuth backend (development)

This minimal Express server implements the Google OAuth 2.0 Authorization Code flow and exchanges the authorization code for tokens, then fetches the user's profile. It's intended as a development/demo backend to integrate "real" Google sign-in for the frontend.

Steps to set up locally (Windows/cmd):

1. Create Google OAuth credentials
   - Go to https://console.cloud.google.com/apis/credentials
   - Create a new OAuth 2.0 Client ID (Application type: Web application)
   - Add an authorized redirect URI: `http://localhost:3000/auth/google/callback`
   - Copy the Client ID and Client Secret

2. Configure environment
   - Copy `.env.example` to `.env` in this folder and fill values:

```
PORT=3000
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=...
FRONTEND_URL=http://localhost:5500
```

FRONTEND_URL should be the root URL where your frontend files are served from (for example, if you use a static server on port 5500).

3. Install dependencies and start server

```
cd server
npm install
npm start
```

4. Test flow
   - Open your frontend `login.html` (served from your static server). Click "Continue with Google" — you should be redirected to Google's consent screen and then back to the frontend.

Security notes
- This demo returns the user's info and tokens encoded in a URL parameter for simplicity; in production, do not expose tokens via URL, use secure server-side sessions or a secure cookie and CSRF protections.
