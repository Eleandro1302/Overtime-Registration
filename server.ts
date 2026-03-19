import express from "express";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import cookieSession from "cookie-session";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Validate environment variables
const requiredEnv = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SESSION_SECRET"];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
  console.warn(`⚠️ Missing environment variables: ${missingEnv.join(", ")}`);
  console.warn("Google Drive integration will not work until these are configured.");
} else {
  console.log("✅ Google OAuth environment variables detected.");
  console.log(`Client ID starts with: ${process.env.GOOGLE_CLIENT_ID?.substring(0, 10)}...`);
  console.log(`Client Secret length: ${process.env.GOOGLE_CLIENT_SECRET?.length} characters`);
}

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(
  cookieSession({
    name: "session",
    keys: [process.env.SESSION_SECRET || "overtime-secret"],
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    secure: true,
    sameSite: "none",
  })
);

const SCOPES = [
  "https://www.googleapis.com/auth/drive.appdata",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

// Helper to get redirect URI
const getRedirectUri = (req: express.Request) => {
  // Prefer APP_URL if set
  if (process.env.APP_URL) {
    return `${process.env.APP_URL.replace(/\/$/, "")}/auth/google/callback`;
  }

  // Fallback to request headers
  const protocol = req.headers["x-forwarded-proto"] || (req.secure ? "https" : "http");
  const host = req.headers.host;
  
  // In many cloud environments, the app is behind an HTTPS proxy even if the internal server is HTTP
  // If the host contains '.run.app', it's almost certainly HTTPS
  const finalProtocol = host?.includes(".run.app") ? "https" : protocol;
  
  const uri = `${finalProtocol}://${host}/auth/google/callback`;
  console.log(`[OAuth] Calculated Redirect URI: ${uri}`);
  return uri;
};

// Helper to get OAuth2 client
const getOAuth2Client = (req: express.Request) => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    getRedirectUri(req)
  );
};

// Diagnostic endpoint
app.get("/api/auth/diagnostic", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  const sessionSecret = process.env.SESSION_SECRET || "";
  const appUrl = process.env.APP_URL || "";

  res.json({
    clientId: {
      exists: clientId.length > 0,
      length: clientId.length,
      formatValid: clientId.endsWith(".apps.googleusercontent.com"),
      preview: clientId.substring(0, 10) + "..."
    },
    clientSecret: {
      exists: clientSecret.length > 0,
      length: clientSecret.length,
      preview: clientSecret.substring(0, 5) + "..."
    },
    sessionSecret: {
      exists: sessionSecret.length > 0,
      length: sessionSecret.length
    },
    appUrl: {
      exists: appUrl.length > 0,
      value: appUrl
    },
    redirectUri: getRedirectUri(req)
  });
});

// Config endpoint to save keys
app.post("/api/auth/config", express.json(), (req, res) => {
  const { clientId, clientSecret, sessionSecret } = req.body;
  
  if (!clientId || !clientSecret) {
    return res.status(400).json({ error: "Client ID and Client Secret are required" });
  }

  // Update current process
  process.env.GOOGLE_CLIENT_ID = clientId;
  process.env.GOOGLE_CLIENT_SECRET = clientSecret;
  if (sessionSecret) process.env.SESSION_SECRET = sessionSecret;

  // Persist to .env file
  const envPath = path.join(__dirname, ".env");
  const envContent = [
    `GOOGLE_CLIENT_ID=${clientId}`,
    `GOOGLE_CLIENT_SECRET=${clientSecret}`,
    `SESSION_SECRET=${sessionSecret || process.env.SESSION_SECRET || "default_secret_123"}`,
    `APP_URL=${process.env.APP_URL || ""}`
  ].join("\n");

  try {
    fs.writeFileSync(envPath, envContent);
    console.log("[Config] Saved new OAuth credentials to .env");
    res.json({ success: true, message: "Configuration saved and applied!" });
  } catch (error) {
    console.error("[Config] Error saving to .env:", error);
    res.status(500).json({ error: "Failed to save configuration to disk" });
  }
});

// Auth URL
app.get("/api/auth/google/url", (req, res) => {
  console.log("[OAuth] Generating Auth URL...");
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.error("[OAuth] Missing credentials in process.env");
    return res.status(500).json({ 
      error: "Google OAuth credentials are not configured." 
    });
  }
  
  try {
    const oauth2 = getOAuth2Client(req);
    const url = oauth2.generateAuthUrl({
      access_type: "offline",
      scope: SCOPES,
      prompt: "consent",
    });
    console.log("[OAuth] Auth URL generated successfully");
    res.json({ url });
  } catch (error) {
    console.error("[OAuth] Error generating Auth URL:", error);
    res.status(500).json({ error: "Failed to generate Auth URL" });
  }
});

// Callback
app.get("/auth/google/callback", async (req, res) => {
  const { code, error } = req.query;
  
  if (error) {
    console.error(`[OAuth] Google returned error: ${error}`);
    return res.status(400).send(`Authentication failed: ${error}`);
  }

  if (!code) {
    console.error("[OAuth] No code received in callback");
    return res.status(400).send("No authorization code received");
  }

  console.log("[OAuth] Received code, exchanging for tokens...");
  const oauth2 = getOAuth2Client(req);

  try {
    const { tokens } = await oauth2.getToken(code as string);
    console.log("[OAuth] Tokens received successfully");
    req.session!.tokens = tokens;
    console.log("[OAuth] Session tokens set. Session keys:", Object.keys(req.session || {}));

    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              console.log("[OAuth] Sending OAUTH_AUTH_SUCCESS to opener");
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
              window.close();
            } else {
              console.log("[OAuth] No opener, redirecting to /");
              window.location.href = '/';
            }
          </script>
          <p>Authentication successful. This window should close automatically.</p>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error("[OAuth] Error exchanging code for tokens:", error.message || error);
    if (error.response) {
      console.error("[OAuth] Error response data:", error.response.data);
    }
    res.status(500).send(`Authentication failed: ${error.message || "Unknown error"}`);
  }
});

// Check Auth Status & Get User Info
app.get("/api/auth/status", async (req, res) => {
  console.log("[Auth] Checking status. Session tokens exists:", !!req.session?.tokens);
  if (!req.session?.tokens) {
    return res.json({ isAuthenticated: false });
  }

  try {
    const auth = getOAuth2Client(req);
    auth.setCredentials(req.session.tokens);

    const oauth2 = google.oauth2({ version: "v2", auth });
    const userInfo = await oauth2.userinfo.get();
    
    console.log("[Auth] User info fetched successfully for:", userInfo.data.email);

    res.json({
      isAuthenticated: true,
      user: {
        email: userInfo.data.email,
        name: userInfo.data.name,
        picture: userInfo.data.picture,
      },
    });
  } catch (error) {
    console.error("Failed to fetch user info:", error);
    // If token is invalid/expired
    req.session = null;
    res.json({ isAuthenticated: false });
  }
});

// Logout
app.post("/api/auth/logout", (req, res) => {
  req.session = null;
  res.json({ success: true });
});

// Drive API: Save Data
app.post("/api/drive/save", async (req, res) => {
  if (!req.session?.tokens) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const auth = getOAuth2Client(req);
  auth.setCredentials(req.session.tokens);

  const drive = google.drive({ version: "v3", auth });
  const data = req.body;

  try {
    // Check if file exists in appDataFolder
    const list = await drive.files.list({
      spaces: "appDataFolder",
      q: "name = 'overtime_data.json'",
      fields: "files(id, name)",
    });

    const fileId = list.data.files?.[0]?.id;
    const media = {
      mimeType: "application/json",
      body: JSON.stringify(data),
    };

    if (fileId) {
      // Update
      await drive.files.update({
        fileId: fileId,
        media: media,
      });
    } else {
      // Create
      await drive.files.create({
        requestBody: {
          name: "overtime_data.json",
          parents: ["appDataFolder"],
        },
        media: media,
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Drive save error:", error);
    res.status(500).json({ error: "Failed to save to Drive" });
  }
});

// Drive API: Load Data
app.get("/api/drive/load", async (req, res) => {
  if (!req.session?.tokens) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const auth = getOAuth2Client(req);
  auth.setCredentials(req.session.tokens);

  const drive = google.drive({ version: "v3", auth });

  try {
    const list = await drive.files.list({
      spaces: "appDataFolder",
      q: "name = 'overtime_data.json'",
      fields: "files(id, name)",
    });

    const fileId = list.data.files?.[0]?.id;

    if (!fileId) {
      return res.json({ data: null });
    }

    const response = await drive.files.get({
      fileId: fileId,
      alt: "media",
    });

    res.json({ data: response.data });
  } catch (error) {
    console.error("Drive load error:", error);
    res.status(500).json({ error: "Failed to load from Drive" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
