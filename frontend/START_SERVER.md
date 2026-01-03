# How to Run a Local Server

Google OAuth **requires** HTTP/HTTPS protocol and won't work with `file://` protocol.

## Quick Options:

### Option 1: Python (Easiest - if you have Python installed)

1. Open terminal/command prompt
2. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
3. Run:
   ```bash
   python -m http.server 8000
   ```
   Or if you have Python 2:
   ```bash
   python -m SimpleHTTPServer 8000
   ```
4. Open browser and go to: `http://localhost:8000/login.html`

### Option 2: Node.js (if you have Node.js installed)

1. Open terminal/command prompt
2. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
3. Run:
   ```bash
   npx serve
   ```
   Or install globally first:
   ```bash
   npm install -g serve
   serve
   ```
4. Open the URL shown in the terminal (usually `http://localhost:3000`)

### Option 3: VS Code Live Server Extension

1. Install "Live Server" extension in VS Code
2. Right-click on `login.html` or `signup.html`
3. Select "Open with Live Server"
4. Browser opens automatically

### Option 4: PHP (if you have PHP installed)

1. Open terminal/command prompt
2. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
3. Run:
   ```bash
   php -S localhost:8000
   ```
4. Open browser and go to: `http://localhost:8000/login.html`

### Option 5: PowerShell (Windows)

1. Open PowerShell
2. Navigate to the `frontend` folder:
   ```powershell
   cd frontend
   ```
3. Run:
   ```powershell
   python -m http.server 8000
   ```

## Important:

- Keep the server running while testing
- Use `http://localhost:8000` (or the port shown) in your browser
- Don't close the terminal window while testing
- To stop the server, press `Ctrl+C` in the terminal

## Testing:

After starting the server, open:
- Login: `http://localhost:8000/login.html`
- Signup: `http://localhost:8000/signup.html`

