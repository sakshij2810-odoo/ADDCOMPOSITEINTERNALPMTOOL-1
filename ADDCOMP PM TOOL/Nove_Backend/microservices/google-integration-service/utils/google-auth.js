const { google } = require('googleapis');
const { OAuth2Client } = require('google-auth-library');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const SERVICE_ACCOUNT_PRIVATE_KEY = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;

const REDIRECT_URI_PROD = 'https://addcompositeinternalpmtool-1-sakshijadhav26.replit.app/api/v1/auth/google/callback';
const REDIRECT_URI_DEV = 'http://localhost:3000/api/v1/auth/google/callback';

const REDIRECT_URI = process.env.NODE_ENV === 'production' ? REDIRECT_URI_PROD : REDIRECT_URI_DEV;

const SCOPES = [
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email'
];

function getOAuth2Client() {
  return new OAuth2Client(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
}

function generateAuthUrl(state = null, redirectUri = null) {
  let oauth2Client;
  
  if (redirectUri) {
    oauth2Client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, redirectUri);
  } else {
    oauth2Client = getOAuth2Client();
  }
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state: state ? JSON.stringify(state) : undefined
  });
}

async function getTokensFromCode(code, redirectUri = null) {
  let oauth2Client;
  
  if (redirectUri) {
    oauth2Client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, redirectUri);
  } else {
    oauth2Client = getOAuth2Client();
  }
  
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
  if (!SERVICE_ACCOUNT_PRIVATE_KEY || !SERVICE_ACCOUNT_EMAIL) {
    throw new Error('Service account credentials not configured');
  }

  const privateKey = SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n');

  return new google.auth.JWT({
    email: SERVICE_ACCOUNT_EMAIL,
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
  SCOPES,
  REDIRECT_URI
};
