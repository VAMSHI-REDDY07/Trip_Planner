# Troubleshooting Google Sign-In Issues

## Common Errors and Solutions

### ❌ "The given origin is not allowed for the given client ID"

**This is the most common error!**

**Problem**: Your browser's current URL origin doesn't match what's configured in Google Cloud Console.

**Solution**:
1. **Check your browser's address bar** - Note the exact URL:
   - Example: `http://localhost:8000/login.html`
   - The origin is: `http://localhost:8000` (protocol + host + port)

2. **Go to Google Cloud Console**:
   - Navigate to: https://console.cloud.google.com/apis/credentials
   - Click on your OAuth 2.0 Client ID

3. **Add the exact origin**:
   - Under "Authorized JavaScript origins", click "ADD URI"
   - Enter the EXACT origin from step 1:
     - ✅ `http://localhost:8000` (if using port 8000)
     - ✅ `http://localhost:3000` (if using port 3000)
     - ✅ `http://127.0.0.1:8000` (alternative)
   - **Important**: 
     - Must include `http://` or `https://`
     - Must include port number if you're using one
     - No trailing slash
     - No path (just protocol + host + port)

4. **Save and wait**:
   - Click "SAVE"
   - Wait 2-3 minutes for changes to propagate
   - Refresh your browser page

**Example Origins to Add**:
```
http://localhost
http://localhost:8000
http://localhost:3000
http://127.0.0.1:8000
https://yourdomain.com (for production)
```

### ❌ "Provided button width is invalid: 100%"

**Status**: ✅ **FIXED** - The code now automatically calculates the width in pixels.

If you still see this error:
- Clear your browser cache (Ctrl+Shift+Delete)
- Hard refresh the page (Ctrl+F5 or Ctrl+Shift+R)
- The button width is now calculated dynamically in pixels

### ❌ "FedCM get() rejects with AbortError"

This is usually a side effect of the origin mismatch error. Once you fix the origin configuration, this should resolve.

### ❌ Button doesn't appear

**Checklist**:
1. ✅ Is your Client ID set in `auth.js`? (Not the placeholder)
2. ✅ Are you accessing via HTTP server? (Not `file://`)
3. ✅ Is the origin added to Google Cloud Console?
4. ✅ Check browser console for other errors
5. ✅ Wait a few minutes after updating Google Cloud Console settings

### ❌ "Error 403: access_denied"

**Solution**:
1. Go to Google Cloud Console > OAuth consent screen
2. Make sure the consent screen is configured
3. If app is in "Testing" mode:
   - Add your email as a test user
   - Or publish the app (if ready for production)

## Quick Fix Checklist

- [ ] Client ID is set in `frontend/js/auth.js` (not placeholder)
- [ ] Origin is added to Google Cloud Console (exact match with protocol and port)
- [ ] Using HTTP server (not opening files directly)
- [ ] Waited 2-3 minutes after updating Google Cloud Console
- [ ] Cleared browser cache and refreshed
- [ ] Checked browser console for specific errors

## Still Having Issues?

1. **Check browser console** (F12) for the exact error message
2. **Verify your origin** matches exactly in Google Cloud Console
3. **Try a different port** (e.g., 3000 instead of 8000) and add that origin too
4. **Check your Client ID** is correct and active in Google Cloud Console

