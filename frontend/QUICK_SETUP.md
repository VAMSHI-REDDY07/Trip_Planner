# Quick Setup: Google Client ID

## If you already have a Client ID:

1. Open `frontend/js/auth.js`
2. Find line 9: `const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com';`
3. Replace `YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com` with your actual Client ID
4. Save the file
5. Refresh your browser

Example:
```javascript
const GOOGLE_CLIENT_ID = '123456789-abcdefghijklmnop.apps.googleusercontent.com';
```

## If you don't have a Client ID yet:

Follow the detailed guide in `GOOGLE_SETUP.md` or:

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create/Select a Project**
3. **Enable Google+ API** (if needed)
4. **Go to Credentials**: APIs & Services > Credentials
5. **Create OAuth 2.0 Client ID**:
   - Application type: Web application
   - Name: AgentVoyager
   - **Authorized JavaScript origins** (IMPORTANT - must match your exact URL):
     - `http://localhost:8000` (if using port 8000)
     - `http://localhost:3000` (if using port 3000)
     - `http://127.0.0.1:8000` (alternative)
     - **Note**: The origin must EXACTLY match your browser URL including protocol and port!
   - Click Create
6. **Copy your Client ID** (looks like: `123456789-abc...apps.googleusercontent.com`)
7. **Paste it into `auth.js`** as shown above

**Troubleshooting "origin not allowed" error:**
- Check your browser's address bar for the exact URL
- Add that EXACT origin (with http:// and port) to Google Cloud Console
- Save and wait 2-3 minutes for changes to propagate

## Testing

- Make sure you're running a local server (not opening files directly)
- Use: `python -m http.server 8000` or `npx serve`
- Open: `http://localhost:8000/login.html`


