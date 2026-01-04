# Google OAuth Setup Instructions

This guide will help you configure Google Sign-In for AgentVoyager.

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top
3. Click "New Project"
4. Enter a project name (e.g., "AgentVoyager")
5. Click "Create"

## Step 2: Configure OAuth Consent Screen

1. In the Google Cloud Console, navigate to **APIs & Services** > **OAuth consent screen**
2. Select **External** (unless you have a Google Workspace)
3. Fill in the required information:
   - App name: `AgentVoyager`
   - User support email: Your email
   - Developer contact information: Your email
4. Click "Save and Continue"
5. On the Scopes page, click "Save and Continue" (no need to add scopes)
6. On the Test users page, you can add test users if needed, then click "Save and Continue"
7. Review and click "Back to Dashboard"

## Step 3: Create OAuth 2.0 Credentials

1. Navigate to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **OAuth client ID**
3. Select **Web application** as the application type
4. Give it a name (e.g., "AgentVoyager Web Client")
5. Under **Authorized JavaScript origins**, add:
   - `http://localhost` (for local development)
   - `http://localhost:8000` (if using a local server on port 8000)
   - `http://localhost:3000` (if using a different port)
   - `http://127.0.0.1:8000` (alternative localhost with port)
   - Your production domain when ready (e.g., `https://yourdomain.com`)
   
   **IMPORTANT**: The exact origin must match what you see in your browser's address bar. 
   - If you're using `http://localhost:8000`, add exactly that
   - If you're using `http://127.0.0.1:8000`, add exactly that
   - Include the protocol (`http://` or `https://`)
   - Include the port number if you're using one
   
6. Under **Authorized redirect URIs**, you can leave this empty for Google Identity Services (it doesn't use redirect URIs)
7. Click **Create**
8. Copy your **Client ID** (it will look like: `123456789-abcdefghijklmnop.apps.googleusercontent.com`)

## Step 4: Add Client ID to Your Code

1. Open `frontend/js/auth.js`
2. Find this line:
   ```javascript
   const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com';
   ```
3. Replace `YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com` with your actual Client ID
4. Save the file

## Step 5: Test the Integration

1. Open `login.html` or `signup.html` in your browser
2. You should see a "Sign in with Google" button
3. Click the button and you'll be prompted to sign in with your Google account
4. After signing in, check the browser console for the user data

## Important Notes

- **For Local Development**: Make sure you're accessing the files via a local server (not `file://`). You can use:
  - Python: `python -m http.server 8000`
  - Node.js: `npx serve`
  - VS Code Live Server extension
- **Security**: In production, always verify the Google credential token on your backend server. The token should never be trusted on the client side alone.
- **Domain Restrictions**: Google will only allow authentication from domains you've added to "Authorized JavaScript origins"

## Troubleshooting

### Button doesn't appear
- Check the browser console for errors
- Verify the Client ID is correctly set in `auth.js`
- Ensure you're accessing via HTTP (not `file://`)

### "Error 400: redirect_uri_mismatch"
- This shouldn't happen with Google Identity Services, but if it does, check your authorized origins in Google Cloud Console

### "Error 403: access_denied"
- Make sure your OAuth consent screen is properly configured
- If the app is in testing mode, add your email as a test user

## Next Steps

After authentication succeeds, you'll receive a credential token. In a production application:

1. Send the credential token to your backend server
2. Verify the token on the backend using Google's token verification API
3. Create or authenticate the user session
4. Return a session token to the client

For more information, see: [Google Identity Services Documentation](https://developers.google.com/identity/gsi/web)

