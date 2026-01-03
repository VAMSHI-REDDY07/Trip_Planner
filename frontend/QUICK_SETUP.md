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
   - Authorized JavaScript origins: 
     - `http://localhost`
     - `http://localhost:8000`
   - Click Create
6. **Copy your Client ID** (looks like: `123456789-abc...apps.googleusercontent.com`)
7. **Paste it into `auth.js`** as shown above

## Testing

- Make sure you're running a local server (not opening files directly)
- Use: `python -m http.server 8000` or `npx serve`
- Open: `http://localhost:8000/login.html`


