# 🧪 Admin SDK Testing Guide

## ✅ Setup Complete!

You've successfully completed the Google Workspace Admin Console setup. Now let's test if it's working!

---

## 📋 What We've Implemented

1. ✅ **Admin Directory Service** - New service that uses domain-wide delegation to look up users
2. ✅ **Updated Message Fetching** - Google Chat messages now use Admin SDK to get real names and emails
3. ✅ **Test Endpoint** - Special endpoint to verify the setup is working
4. ✅ **Caching** - 1-hour cache to avoid repeated API calls

---

## 🧪 TEST 1: Test Endpoint (Simplest)

This is a dedicated endpoint to verify your Admin SDK setup is working correctly.

### **How to Test:**

**1. Get a Google User ID to test with:**
   - From your screenshot, I can see you're using Google ID: `100304500134320069758` (from Client ID)
   - OR use Sakshi's Google ID: `100304500134320069758` (we know from previous logs)
   - OR use the other user's ID: `111338576220444689263`

**2. Open your browser and go to:**
```
https://[your-replit-url]/api/v1/user-google-chat/test-admin-sdk?google_id=100304500134320069758
```

**Replace:**
- `[your-replit-url]` with your actual Replit URL
- `100304500134320069758` with any Google ID you want to test

### **Expected Success Response:**

```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Admin SDK is working correctly!",
    "userInfo": {
      "googleId": "100304500134320069758",
      "email": "sakshi.jadhav@addcomposites.com",
      "displayName": "Sakshi Jadhav",
      "firstName": "Sakshi",
      "lastName": "Jadhav",
      "photoUrl": "https://lh3.googleusercontent.com/...",
      "isAdmin": true,
      "suspended": false,
      "orgPath": "/",
      "lastLogin": "2025-11-07T16:41:00.000Z"
    },
    "cacheSize": 1
  }
}
```

### **Expected Error Responses:**

**If domain-wide delegation is not set up correctly:**
```json
{
  "success": false,
  "error": {
    "code": "ADMIN_SDK_ERROR",
    "message": "Permission denied - Check domain-wide delegation setup in Google Admin Console",
    "details": {
      "requiredScope": "https://www.googleapis.com/auth/admin.directory.user.readonly",
      "clientId": "Should match service account Client ID",
      "adminEmail": "sakshi.jadhav@addcomposites.com"
    }
  }
}
```

**If service account credentials are wrong:**
```json
{
  "success": false,
  "error": {
    "code": "ADMIN_SDK_ERROR",
    "message": "Authentication failed - Check service account credentials",
    "details": {
      "serviceAccountEmail": "Verify GOOGLE_SERVICE_ACCOUNT_EMAIL is set",
      "privateKey": "Verify GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY is set"
    }
  }
}
```

---

## 🧪 TEST 2: Check Backend Logs

Look at your backend logs while testing to see detailed information:

### **What to Look For:**

**Success:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🧪 [TEST ADMIN SDK] Starting test...
📋 Google ID: 100304500134320069758
👤 Impersonating: sakshi.jadhav@addcomposites.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 [ADMIN DIRECTORY] Fetching user info for Google ID: 100304500134320069758
✅ [ADMIN DIRECTORY] Found user: Sakshi Jadhav (sakshi.jadhav@addcomposites.com)
✅ [TEST ADMIN SDK] Successfully fetched user info:
   Name: Sakshi Jadhav
   Email: sakshi.jadhav@addcomposites.com
   Photo: https://lh3.googleusercontent.com/...
   Admin: true
   Suspended: false
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Failure (Permission Denied):**
```
❌ [ADMIN DIRECTORY] Error fetching user 100304500134320069758: Request had insufficient authentication scopes.
❌ [ADMIN DIRECTORY] Permission denied - check domain-wide delegation setup
```

**Failure (Authentication):**
```
❌ [ADMIN DIRECTORY] Error creating auth client: Service account credentials not configured
```

---

## 🧪 TEST 3: Test with Google Chat Messages (Real Use Case)

This is the real test - viewing Google Chat messages with real names and emails.

### **Before Testing:**

**CRITICAL:** You must sign out and sign in again to populate your `google_user_id` in the database.

1. **Sign out** of NOVE
2. **Sign in** using "Sign in with Google"
3. **Go to Chat module**
4. **Open a Google Chat conversation**

### **What to Look For:**

**Backend Logs:**
```
📋 [USER GOOGLE CHAT] Fetching messages for space: spaces/5jRb0CAAAAE
📋 [USER GOOGLE CHAT] Current user context: { 
  email: 'sakshi.jadhav@addcomposites.com', 
  googleId: '100304500134320069758'  // ← Should NOT be null anymore
}
✅ [USER GOOGLE CHAT] Retrieved 25 messages
🔍 [USER GOOGLE CHAT] Fetching user info via Admin SDK for 2 unique senders
🔍 [ADMIN DIRECTORY] Fetching user info for Google ID: 111338576220444689263
✅ [ADMIN DIRECTORY] Found user: John Doe (john.doe@addcomposites.com)
🔍 [ADMIN DIRECTORY] Fetching user info for Google ID: 100304500134320069758
📦 [ADMIN DIRECTORY] Cache hit for Google ID: 100304500134320069758
✅ [ADMIN SDK] Successfully fetched 2/2 users with email addresses
📨 [MESSAGE] Sender: John Doe (john.doe@addcomposites.com), isSelf: false
📨 [MESSAGE] Sender: Sakshi Jadhav (sakshi.jadhav@addcomposites.com), isSelf: true
```

**Frontend (Chat Interface):**
- ✅ **Sender names** should show real names: "Sakshi Jadhav" instead of "users/100304500134320069758"
- ✅ **Sender emails** should show: "sakshi.jadhav@addcomposites.com"
- ✅ **Your messages** should align RIGHT (blue background)
- ✅ **Other people's messages** should align LEFT (gray background)
- ✅ **Profile pictures** should appear if users have them

---

## 🔍 TROUBLESHOOTING

### **Issue 1: Permission Denied (403)**

**Symptoms:**
```
❌ [ADMIN DIRECTORY] Permission denied - check domain-wide delegation setup
```

**Solutions:**

1. **Check Client ID matches:**
   - Go to Google Admin Console → Domain-Wide Delegation
   - Verify Client ID is: `109071424545868704214`
   - This should match the service account's Client ID

2. **Check scopes are correct:**
   ```
   https://www.googleapis.com/auth/admin.directory.user.readonly,https://www.googleapis.com/auth/chat.messages,https://www.googleapis.com/auth/chat.spaces
   ```
   - No spaces between scopes
   - Exact URLs (case-sensitive)

3. **Wait for propagation:**
   - Changes can take 5-10 minutes to take effect
   - Try again in 10 minutes

4. **Verify in Admin Console:**
   - The entry should show "Addcomposites Platform" or your service account name
   - Click "Edit" to verify scopes

---

### **Issue 2: Authentication Failed (401)**

**Symptoms:**
```
❌ [ADMIN DIRECTORY] Authentication failed - check service account credentials
```

**Solutions:**

1. **Check environment secrets:**
   - Verify `GOOGLE_SERVICE_ACCOUNT_EMAIL` is set
   - Verify `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` is set

2. **Verify service account email format:**
   - Should look like: `service-account-name@project-id.iam.gserviceaccount.com`

3. **Check private key format:**
   - Should start with `-----BEGIN PRIVATE KEY-----`
   - Should end with `-----END PRIVATE KEY-----`
   - Contains `\n` characters (literal backslash-n, not newlines)

---

### **Issue 3: User Not Found (404)**

**Symptoms:**
```
❌ [ADMIN DIRECTORY] User 111338576220444689263 not found in directory
```

**Possible Causes:**

1. **User is not in your Google Workspace domain**
   - External users (gmail.com, other companies) won't be found
   - Only @addcomposites.com users will work

2. **Google ID is incorrect**
   - Verify you're using the correct Google ID
   - IDs are numeric, like `100304500134320069758`

3. **User was deleted**
   - Check if user still exists in Google Workspace Admin

---

### **Issue 4: Still Seeing Numeric IDs Instead of Names**

**Symptoms:**
- Messages show "User 111338576220444689263" instead of real names

**Solutions:**

1. **Check backend logs for Admin SDK calls:**
   - Should see: `🔍 [ADMIN DIRECTORY] Fetching user info...`
   - If not appearing, Admin SDK is not being called

2. **Verify google_user_id is populated:**
   - Sign out and sign in again
   - Check database: `SELECT email, google_user_id FROM users WHERE email = 'your-email';`

3. **Clear cache and test again:**
   - Restart backend to clear user cache
   - Try fetching messages again

---

## 📊 SUCCESS CRITERIA

Your Admin SDK setup is working correctly if:

✅ **Test endpoint returns user information** with email and display name  
✅ **Backend logs show** `✅ [ADMIN DIRECTORY] Found user: [Name] ([Email])`  
✅ **Chat messages display** real names instead of numeric IDs  
✅ **Emails appear** in sender information  
✅ **Message alignment works** (your messages on right, others on left)  
✅ **Cache is working** (see `📦 [ADMIN DIRECTORY] Cache hit` in logs)

---

## 🎯 QUICK TEST CHECKLIST

Use this checklist to verify everything:

- [ ] **Test Endpoint**: Visit `/api/v1/user-google-chat/test-admin-sdk?google_id=100304500134320069758`
- [ ] **Check Response**: JSON shows user's name and email
- [ ] **Check Backend Logs**: See "Found user" messages
- [ ] **Sign Out/In**: Re-authenticate to populate google_user_id
- [ ] **Open Chat**: Navigate to Chat module
- [ ] **Select Conversation**: Open a Google Chat conversation
- [ ] **Verify Names**: See real names instead of numeric IDs
- [ ] **Verify Emails**: Emails appear in messages
- [ ] **Verify Alignment**: Your messages on right (blue), others on left (gray)
- [ ] **Check Performance**: Second load is faster (cache working)

---

## 📞 NEXT STEPS AFTER SUCCESSFUL TEST

Once everything is working:

1. **Monitor Performance:**
   - Check backend logs for cache hit rate
   - Verify response times are acceptable

2. **Consider Adjustments:**
   - Cache expiry (currently 1 hour)
   - Which admin email to impersonate (currently Sakshi)

3. **Optional Enhancements:**
   - Store user info in NOVE database for offline access
   - Add batch prefetching for better performance
   - Implement background sync for user directory

---

## 🆘 STILL HAVING ISSUES?

If tests are failing:

1. **Share the backend logs** with me
2. **Share the test endpoint response** (JSON)
3. **Confirm:**
   - Client ID in Admin Console: `109071424545868704214`
   - Scopes are exactly as shown above
   - Service account credentials are set in environment secrets
   - You waited 10+ minutes after setting up delegation

I'll help you troubleshoot!

---

**Created:** November 10, 2025  
**Backend Restarted:** ✅  
**Status:** Ready for testing  
**Test Endpoint:** `/api/v1/user-google-chat/test-admin-sdk?google_id=YOUR_GOOGLE_ID`
