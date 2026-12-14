// Adds the selected classes straight to Google Calendar, without a file.
// This stays hidden until a Google OAuth client ID is entered here. The README
// explains how to create one. A client ID is public; never put a client secret here.
const GOOGLE_CLIENT_ID = "";

// This permission only covers calendars created by this app, not existing ones.
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";
const GOOGLE_API = "https://www.googleapis.com/calendar/v3/calendars";

let googleScript = null;

// Google's sign-in script is loaded only after the user opens the Google dialog.
function loadGoogleSignIn() {
  googleScript ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = resolve;
    script.onerror = () => {
      googleScript = null;
      reject(new Error("Google sign-in did not load"));
    };
    document.head.append(script);
  });
  return googleScript;
}

function requestGoogleToken() {
  return new Promise((resolve, reject) => {
    google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPE,
      callback: (response) => (response.access_token ? resolve(response.access_token) : reject(new Error(response.error || "No access"))),
      error_callback: (error) => reject(new Error(error.type)),
    }).requestAccessToken();
  });
}

async function googleRequest(token, path, method, body, attempt = 0) {
  const response = await fetch(`${GOOGLE_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if ((response.status === 429 || response.status === 403 || response.status >= 500) && attempt < 4) {
    await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
    return googleRequest(token, path, method, body, attempt + 1);
  }
  if (!response.ok) throw new Error(`Google Calendar answered ${response.status}`);
  return response.status === 204 ? null : response.json();
}

// Either the whole timetable arrives or nothing does: a half-filled calendar is removed.
async function sendToGoogle(token, name, events, onProgress) {
  const calendar = await googleRequest(token, "", "POST", { summary: name, timeZone: "Europe/Berlin" });
  const path = `/${encodeURIComponent(calendar.id)}`;
  try {
    for (const [index, event] of events.entries()) {
      await googleRequest(token, `${path}/events`, "POST", event);
      onProgress(index + 1, events.length);
    }
  } catch (error) {
    await googleRequest(token, path, "DELETE").catch(() => {});
    throw error;
  }
  return calendar.id;
}
