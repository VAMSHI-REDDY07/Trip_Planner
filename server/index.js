/* Minimal Express server for Google OAuth 2.0 authorization code flow */
const express = require('express');
const fetch = require('node-fetch');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

dotenv.config();

const PORT = process.env.PORT || 8000;
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
// If FRONTEND_URL is not set, assume frontend is served from the same host/port as this server.
const FRONTEND_URL = process.env.FRONTEND_URL || `http://localhost:${PORT}`;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.warn('Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment. See .env.example');
}

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve the frontend static files so frontend and backend can run on the same port (e.g. 8000)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Start OAuth flow - redirect to Google's consent screen
app.get('/auth/google', (req, res) => {
  const redirectUri = `${req.protocol}://${req.get('host')}/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'consent'
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.redirect(authUrl);
});

// Callback: exchange code for tokens, fetch userinfo, then redirect back to frontend
app.get('/auth/google/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send('Missing code');

  try {
    const redirectUri = `${req.protocol}://${req.get('host')}/auth/google/callback`;

    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const tokenJson = await tokenResp.json();
    if (tokenJson.error) {
      console.error('Token exchange error:', tokenJson);
      return res.status(500).json(tokenJson);
    }

    const accessToken = tokenJson.access_token;
    const userResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const userJson = await userResp.json();

    const payload = { tokens: tokenJson, user: userJson };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64');

    const redirectTo = `${FRONTEND_URL.replace(/\/$/, '')}/login.html?auth=${encodeURIComponent(encoded)}`;
    res.redirect(redirectTo);
  } catch (err) {
    console.error('OAuth callback error', err);
    res.status(500).send('Internal Server Error');
  }
});

app.get('/', (req, res) => {
  res.send('AgentVoyager OAuth server is running.');
});

app.get('/api/v1/session', (req, res) => {
  // This demo backend does not persist sessions server-side.
  // Frontend uses localStorage auth and can optionally send x-av-auth.
  try {
    const header = req.get('x-av-auth');
    if (header) {
      const decoded = Buffer.from(header, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded);
      return res.json({ user: parsed.user || null, authenticated: !!parsed.user });
    }
  } catch (err) {
    return res.status(400).json({ error: 'Invalid x-av-auth header' });
  }

  return res.status(401).json({ user: null, authenticated: false });
});

// Orchestration endpoint: accepts planner inputs and invokes Python orchestrator
app.post('/api/v1/generate', async (req, res) => {
  try {
    const payload = req.body || {};
    console.log('[/api/v1/generate] Received payload:', JSON.stringify(payload, null, 2));

    const scriptPath = path.join(__dirname, '..', 'Trip_Agent', 'agents', 'Orchestration', 'orchestration_agent.py');

    // Prefer project's venv python if available, otherwise use system python
    const venvPythonExe = path.join(__dirname, '..', 'Trip_Agent', '.venv', 'Scripts', 'python.exe');
    const venvPython = path.join(__dirname, '..', 'Trip_Agent', '.venv', 'Scripts', 'python');
    let pythonExec = 'python';
    if (fs.existsSync(venvPythonExe)) pythonExec = venvPythonExe;
    else if (fs.existsSync(venvPython)) pythonExec = venvPython;

    console.log('[orchestration] using python executable:', pythonExec);

    const pythonEnv = { ...process.env, PYTHONPATH: path.join(__dirname, '..', 'Trip_Agent') };
    const py = spawn(pythonExec, [scriptPath], { env: pythonEnv });

    let stdout = '';
    let stderr = '';
    let responseAlreadySent = false;

    py.stdout.on('data', (data) => {
      const s = data.toString();
      stdout += s;
      process.stdout.write(`[orchestrator stdout] ${s}`);
    });

    py.stderr.on('data', (data) => {
      const s = data.toString();
      stderr += s;
      process.stderr.write(`[orchestrator stderr] ${s}`);
    });

    py.on('error', (err) => {
      console.error('[orchestrator] spawn error:', err);
      if (!responseAlreadySent) {
        responseAlreadySent = true;
        res.status(500).json({ error: 'Failed to spawn Python process', details: err.message });
      }
    });

    py.on('close', (code) => {
      console.log(`[orchestrator] process exited with code ${code}`);
      if (responseAlreadySent) return;
      responseAlreadySent = true;

      if (code === 0) {
        try {
          const lines = stdout.split('\n').filter((line) => line.trim());
          let obj = null;

          for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i].trim();
            if (line.startsWith('{')) {
              try {
                obj = JSON.parse(line);
                console.log('[orchestrator] Successfully parsed JSON from line', i);
                break;
              } catch (_) {
                // continue searching
              }
            }
          }

          if (!obj) {
            console.error('[orchestrator] No valid JSON found in stdout');
            return res.status(500).json({
              error: 'No JSON output from orchestrator',
              raw: stdout.substring(0, 1000),
              stderr
            });
          }

          return res.json(obj);
        } catch (e) {
          return res.status(500).json({ error: 'Invalid JSON from orchestrator', raw: stdout, stderr });
        }
      }

      return res.status(500).json({ error: 'Orchestrator failed', code, stderr, stdout });
    });

    const jsonPayload = `${JSON.stringify(payload)}\n`;
    py.stdin.write(jsonPayload, (err) => {
      if (err && !responseAlreadySent) {
        responseAlreadySent = true;
        res.status(500).json({ error: 'Failed to send data to Python process', details: err.message });
      }
    });
    py.stdin.end();
  } catch (err) {
    console.error('Orchestration error', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`OAuth server listening on port ${PORT}`);
});
