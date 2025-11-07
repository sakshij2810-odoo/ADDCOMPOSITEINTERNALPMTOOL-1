# 📋 GOOGLE CHAT IMPLEMENTATION - COMPLETE FILE LIST & TECHNICAL OVERVIEW

## 🔴 ROOT CAUSE IDENTIFIED

**Problem**: `google_user_id` is **NULL** in the database for user `sakshi.jadhav@addcomposites.com`

**Evidence from logs**:
```
📋 [USER GOOGLE CHAT] Current user context: { email: 'sakshi.jadhav@addcomposites.com', googleId: null }
📨 [MESSAGE] Sender: users/100304500134320069758, isSelf: false, senderGoogleId: 100304500134320069758, currentGoogleId: null
```

**Why it breaks**:
- Backend extracts sender Google ID: `100304500134320069758`
- Backend fetches current user's `google_user_id`: **NULL**
- Comparison fails: `100304500134320069758 === null` → `false`
- **All messages show `isSelf: false`** → all align LEFT
- Email comparison also fails because Google Chat API doesn't return emails

**Solution**: Store `google_user_id` during OAuth login

---

## 📁 COMPLETE FILE LIST - ALL GOOGLE CHAT IMPLEMENTATION FILES

### **Backend Files** (Node.js/Express)

#### **1. Authentication & OAuth**
- `routes/google/index.js` - OAuth exchange-code endpoint
- `utils/google-auth.js` - Google OAuth token exchange utilities

#### **2. Google Chat Service Layer**
- `services/userGoogleChatService.js` - User Google Chat operations (personal token)
- `services/googleChatService.js` - Bot Google Chat operations (service account)

#### **3. API Routes**
- `routes/userGoogleChat/index.js` - User Google Chat endpoints:
  - `GET /my-spaces` - Fetch user's Google Chat spaces
  - `GET /space/:spaceName/messages` - Fetch messages from a space
  - `POST /space/:spaceName/send-message` - Send message to space
  - `GET /space/:spaceName/members` - List space members
- `routes/googleChat/index.js` - Bot Google Chat operations (not used in frontend)
- `routes/conversations/index.js` - Legacy NOVE conversations (deprecated for Google Chat clone)

#### **4. Database**
- **Table**: `users`
- **Critical columns**: 
  - `google_user_id` (VARCHAR) - **CURRENTLY NULL** ❌
  - `google_access_token` (TEXT) - ✅ Working
  - `google_refresh_token` (TEXT) - ✅ Working
  - `google_token_expiry` (BIGINT) - ✅ Working

---

### **Frontend Files** (React/TypeScript)

#### **1. Authentication**
- `auth/view/jwt/jwt-sign-in-view.tsx` - Login page with Google OAuth button & scope generation
- `views/application/google-callback/GoogleOAuthCallback.tsx` - OAuth callback handler (saves tokens to DB)
- `services/google-integration-api.ts` - API client for Google OAuth

#### **2. Chat UI Components**
- `views/application/chats/ChatsMainView.tsx` - Main chat container
- `views/application/chats/components/chat-nav.tsx` - Chat sidebar navigation
- `views/application/chats/components/chat-nav-item.tsx` - Individual chat list items
- `views/application/chats/components/chat-room.tsx` - Chat room container
- `views/application/chats/components/chat-room-single.tsx` - Single chat view
- `views/application/chats/components/chat-message-list.tsx` - Message list component
- `views/application/chats/components/chat-message-item.tsx` - Individual message bubble
- `views/application/chats/components/chat-message-input.tsx` - Message input box

#### **3. Custom Hooks**
- `views/application/chats/components/hooks/use-google-chat.ts` - **CRITICAL HOOK**
  - Fetches Google Chat spaces from `/api/v1/user-google-chat/my-spaces`
  - Converts spaces to `IChatParticipant` format
  - Handles DM/Group/Space differentiation
- `views/application/chats/components/hooks/use-chat.ts` - Original NOVE chat hook (now deprecated)

#### **4. Type Definitions**
- `views/application/chats/components/types/IChatTypes.ts` - Extended with:
  - `IGoogleChatSpace` - Google Chat space model
  - `google_chat_metadata` field on `IChatParticipant`
- `types/chat.ts` - Base chat types

#### **5. Utilities**
- `views/application/chats/components/utils/get-message.ts` - Message fetching logic
- `providers/socket-provider/SocketProvider.hooks.ts` - Socket.IO integration
- `utils/axios-base-api.ts` - Axios base configuration

---

## 🔧 TECHNICAL IMPLEMENTATION DETAILS

### **OAuth Flow**

1. **User clicks "Sign in with Google"**
   - Frontend (`jwt-sign-in-view.tsx`) generates OAuth URL with scopes:
     ```typescript
     const scopes = [
       'openid',
       'https://www.googleapis.com/auth/userinfo.email',
       'https://www.googleapis.com/auth/userinfo.profile',
       'https://www.googleapis.com/auth/drive',
       'https://www.googleapis.com/auth/drive.file',
       'https://www.googleapis.com/auth/calendar',
       'https://www.googleapis.com/auth/chat.spaces',
       'https://www.googleapis.com/auth/chat.messages',
       'https://www.googleapis.com/auth/chat.memberships.readonly',
       'https://www.googleapis.com/auth/contacts.readonly'
     ];
     ```

2. **Google redirects back with code**
   - Frontend (`GoogleOAuthCallback.tsx`) receives code
   - Calls `/api/v1/google/oauth2/exchange-code`

3. **Backend exchanges code for tokens**
   - `routes/google/index.js` calls `getTokensFromCode()`
   - Calls `getUserInfo()` to get user profile including **`id`** (Google user ID)
   - Returns:
     ```javascript
     {
       access_token,
       refresh_token,
       expiry_date,
       userInfo: {
         email: 'sakshi.jadhav@addcomposites.com',
         name: 'Sakshi Jadhav',
         id: '100304500134320069758' // ← THIS IS THE GOOGLE USER ID
       }
     }
     ```

4. **Frontend saves to database** ❌ **BUG HERE**
   - `GoogleOAuthCallback.tsx` currently saves:
     - `google_access_token` ✅
     - `google_refresh_token` ✅
     - `google_token_expiry` ✅
     - `google_user_id` **❌ NOT SAVED - THIS IS THE BUG!**

---

### **Google Chat Space Fetching**

1. **Frontend hook** (`use-google-chat.ts`):
   ```typescript
   const { data } = await axiosBaseApi.get(
     `/api/v1/user-google-chat/my-spaces?user_uuid=${user_uuid}`
   );
   ```

2. **Backend route** (`routes/userGoogleChat/index.js`):
   - Fetches user's Google tokens from database
   - Creates OAuth2 client with user's tokens
   - Calls `chat.spaces.list()` from Google Chat API
   - Returns array of spaces

3. **Frontend processes spaces**:
   - Converts to `IChatParticipant` format
   - Adds `google_chat_metadata` field
   - Shows DM/Group/Space badges

---

### **Message Fetching & Alignment**

1. **Frontend requests messages**:
   ```typescript
   GET /api/v1/user-google-chat/space/spaces%2F5jRb0CAAAAE/messages?user_uuid=XXX
   ```

2. **Backend** (`routes/userGoogleChat/index.js`):
   - Fetches user's `google_user_id` from database → **CURRENTLY NULL** ❌
   - Calls `chat.spaces.messages.list()`
   - For each message:
     - Extracts sender Google ID from `msg.sender.name` (e.g., `users/100304500134320069758`)
     - Compares with current user's `google_user_id`
     - Sets `isSelf: true` if match, `false` otherwise
   - Returns messages with `isSelf` flag

3. **Frontend renders** (`chat-message-item.tsx`):
   - If `isSelf === true` → align RIGHT, blue background
   - If `isSelf === false` → align LEFT, gray background

**Current state**: `google_user_id` is NULL → ALL messages have `isSelf: false` → ALL align LEFT

---

### **Why Email Fetching Fails**

**Google Chat API Limitation**:
- The endpoint `chat.spaces.members.get()` requires **Admin SDK** with **domain-wide delegation**
- Standard user OAuth scopes (`chat.memberships.readonly`, `contacts.readonly`) are **intentionally restricted**
- Google's privacy/security policy: user OAuth tokens cannot access other users' email addresses

**Current implementation** (`userGoogleChatService.js`):
```javascript
const membership = await chat.spaces.members.get({
  name: `spaces/${spaceName}/members/${userId}`
});
// Returns: { member: { name, displayName, state }, BUT email is ALWAYS null }
```

**Result from logs**:
```
✅ [USER GOOGLE CHAT] Found member info for users/111338576220444689263: { 
  email: null,  // ← Always null with user OAuth
  displayName: 'users/111338576220444689263' 
}
```

---

## 🚨 BLOCKING ISSUES

### **Issue #1: `isSelf` Alignment Not Working**

**Root Cause**: `google_user_id` is NULL in database

**Impact**: All messages align LEFT (appear as from others)

**Fix Required**: Update `GoogleOAuthCallback.tsx` to save `google_user_id` when storing OAuth tokens

---

### **Issue #2: Emails Not Fetching**

**Root Cause**: Google Chat API restriction - user OAuth cannot access other users' emails

**Impact**: Sender names show as `users/111338576220444689263` instead of real names

**Possible Solutions**:
1. **Accept limitation**: Use numeric IDs for display (not user-friendly)
2. **Implement Admin SDK** (requires domain admin setup):
   - Create service account with domain-wide delegation
   - Use Admin Directory API to lookup users by Google ID
   - Store email/name mappings in NOVE database
3. **Cross-reference NOVE database**: Match Google IDs with NOVE users table
   - Requires all NOVE users to have `google_user_id` populated
   - Won't work for external users outside organization

---

## 📊 CURRENT STATE SUMMARY

### ✅ **What's Working**
- OAuth login with Google
- Token storage and auto-refresh
- Fetching user's Google Chat spaces
- Sending messages to Google Chat
- Extracting sender Google IDs from message metadata

### ❌ **What's Broken**
1. **`google_user_id` not saved to database** → isSelf matching fails
2. **Email addresses always null** → sender names show as numeric IDs
3. **Display names not resolved** → shows `users/XXXXXXX` instead of real names

### 🔧 **What Needs Fixing**
1. **Immediate fix**: Save `google_user_id` during OAuth (1 file change)
2. **Email resolution**: Either accept limitation or implement Admin SDK (major effort)

---

## 🎯 NEXT STEPS

### **Step 1: Fix `google_user_id` Storage** (CRITICAL)
- File: `GoogleOAuthCallback.tsx`
- Add `google_user_id` to database update
- This will fix message alignment immediately

### **Step 2: Decide on Email Resolution Strategy**
- Option A: Show numeric IDs (quick, works now)
- Option B: Implement Admin SDK (complex, needs domain admin)
- Option C: Cross-reference NOVE database (partial solution)

---

## 💡 KEY LEARNINGS

1. **Google Chat API is intentionally restricted** for privacy
2. **User OAuth tokens cannot access directory data** (emails, full names)
3. **Admin SDK requires domain-wide delegation** (not available with standard OAuth)
4. **Google user IDs are reliable and consistent** across all APIs
5. **Email-based matching doesn't work** because emails aren't returned

---

**Generated**: November 7, 2025  
**Status**: Root cause identified, fix in progress
