const { google } = require('googleapis');
const { OAuth2Client } = require('google-auth-library');
const config = require('../config/environment');

const SCOPES = [
  // Google Chat scopes
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/chat.memberships.readonly',
  'https://www.googleapis.com/auth/chat.delete', // Required for deleting spaces and messages
  // Google Calendar scopes
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
  // Google Tasks scopes (for bidirectional task sync)
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
  // Google Drive scopes
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  // User info scopes
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/contacts.readonly'
];

function getOAuth2Client(redirectUri = null) {
  return new OAuth2Client(
    config.google.oauthClientId,
    config.google.oauthClientSecret,
    redirectUri
  );
}

function generateAuthUrl(state = null, redirectUri = null) {
  const oauth2Client = getOAuth2Client(redirectUri);
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state: state ? JSON.stringify(state) : undefined
  });
}

async function getTokensFromCode(code, redirectUri = null) {
  const oauth2Client = getOAuth2Client(redirectUri);
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

function createOAuth2ClientWithTokens(tokens) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

async function refreshAccessToken(refreshToken) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  
  const { credentials } = await oauth2Client.refreshAccessToken();
  return credentials;
}

function getServiceAccountAuth() {
  if (!config.google.serviceAccountPrivateKey || !config.google.serviceAccountEmail) {
    throw new Error('Service account credentials not configured');
  }

  const privateKey = config.google.serviceAccountPrivateKey.replace(/\\n/g, '\n');

  return new google.auth.JWT({
    email: config.google.serviceAccountEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/chat.bot']
  });
}

async function getUserInfo(accessToken) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });
  
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();
  
  return data;
}

module.exports = {
  getOAuth2Client,
  generateAuthUrl,
  getTokensFromCode,
  createOAuth2ClientWithTokens,
  refreshAccessToken,
  getServiceAccountAuth,
  getUserInfo,
  SCOPES
};
