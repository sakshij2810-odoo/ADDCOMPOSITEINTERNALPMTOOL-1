const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const config = require("../../config/environment");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json(
    createApiResponse(true, {
      service: "authentication",
      status: "healthy",
    })
  );
});

let googleLoginCallCounter = 0;
let googleLoginCallHistory = [];

router.post("/login", async (req, res) => {
  try {
    const pool = getPool();
    const { email, password } = req.body;

    console.log("Login attempt for:", email);

    if (!email || !password) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("MISSING_CREDENTIALS", "Email and password required")
          )
        );
    }

    const userResult = await pool.query(
      `SELECT user_fact_id, user_uuid, email, password_hash, status, role_value, role_uuid,
              first_name, last_name, full_name, department, mobile, branch_name, referral_code, create_ts
       FROM users WHERE email = $1`,
      [email]
    );
    const user = userResult.rows[0];

    console.log("User found:", user ? "Yes" : "No");

    if (!user) {
      return res
        .status(401)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("INVALID_CREDENTIALS", "Invalid email or password")
          )
        );
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    console.log("Password valid:", isValidPassword);

    if (!isValidPassword) {
      return res
        .status(401)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("INVALID_CREDENTIALS", "Invalid email or password")
          )
        );
    }

    if (user.status !== "ACTIVE") {
      return res
        .status(401)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("ACCOUNT_INACTIVE", "Account is inactive")
          )
        );
    }

    let moduleSecurity = [];
    if (user.role_uuid) {
      try {
        const moduleSecurityResult = await pool.query(
          `SELECT role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid,
                  show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call,
                  filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name,
                  create_ts, insert_ts, module_name, submodule_name, table_name, module_key
           FROM module_security
           WHERE role_uuid = $1 AND status = $2`,
          [user.role_uuid, 'ACTIVE']
        );
        moduleSecurity = moduleSecurityResult.rows;
        console.log(
          `Found ${moduleSecurity.length} module security records for user ${user.email}`
        );
      } catch (error) {
        console.error(
          `Error fetching module security for user ${user.email}:`,
          error
        );
        moduleSecurity = [];
      }
    }

    const token = jwt.sign(
      {
        user_uuid: user.user_uuid,
        email: user.email,
        role_value: user.role_value,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    await pool.query(
      'UPDATE users SET insert_ts = $1 WHERE user_uuid = $2',
      [new Date(), user.user_uuid]
    );

    console.log("Login successful for:", email);

    res.json(
      createApiResponse(true, {
        user: {
          id: user.user_uuid,
          email: user.email,
          name: user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
          role: user.role_value,
          isActive: user.status === "ACTIVE",
          department: user.department,
          branch: user.branch_name,
          module_security: moduleSecurity,
        },
        token,
      })
    );
  } catch (error) {
    console.error("Login error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.post("/google-login", async (req, res) => {
  try {
    const { code, redirectUri } = req.body;
    
    googleLoginCallCounter++;
    const currentCallNumber = googleLoginCallCounter;
    const callTimestamp = new Date().toISOString();
    
    googleLoginCallHistory.push({
      callNumber: currentCallNumber,
      timestamp: callTimestamp,
      code: code ? `${code.substring(0, 20)}...` : 'missing',
      redirectUri: redirectUri
    });

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🔐 [AUTH - GOOGLE LOGIN]");
    console.log(`📊 Call #${currentCallNumber} (Total calls: ${googleLoginCallCounter})`);
    console.log(`⏰ Timestamp: ${callTimestamp}`);
    
    if (googleLoginCallCounter > 1) {
      console.log("⚠️ WARNING: Multiple Google login calls detected!");
    }
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    if (!code) {
      console.log("❌ [AUTH] Missing authorization code");
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("MISSING_CODE", "Authorization code is required")
          )
        );
    }

    let tokenResponse;
    try {
      console.log(`🔄 [AUTH Call #${currentCallNumber}] Calling Google Integration Service...`);
      
      const googleServiceUrl = `http://localhost:${config.port}/api/v1/google/oauth2/exchange-code`;
      tokenResponse = await axios.post(googleServiceUrl, { code, redirectUri });
      
      console.log(`✅ [AUTH Call #${currentCallNumber}] Successfully received token response`);
    } catch (error) {
      console.error(`❌ [AUTH Call #${currentCallNumber}] Error exchanging Google authorization code:`, error.message);
      return res
        .status(401)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("GOOGLE_AUTH_FAILED", "Failed to authenticate with Google")
          )
        );
    }

    const { access_token, refresh_token, expiry_date, userInfo } = tokenResponse.data.data;

    if (!userInfo || !userInfo.email) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("INVALID_GOOGLE_RESPONSE", "Invalid Google user info")
          )
        );
    }

    const pool = getPool();
    
    const userResult = await pool.query(
      `SELECT user_fact_id, user_uuid, email, status, role_value, role_uuid, first_name, last_name, 
              full_name, department, mobile, branch_name, referral_code, create_ts
       FROM users WHERE email = $1`,
      [userInfo.email]
    );
    let user = userResult.rows[0];

    if (user) {
      await pool.query(
        `UPDATE users SET 
          google_access_token = $1,
          google_refresh_token = $2,
          google_token_expiry = $3,
          google_user_id = $4,
          google_email = $5,
          google_picture = $6,
          photo = $7,
          insert_ts = $8
         WHERE user_uuid = $9`,
        [
          access_token,
          refresh_token,
          expiry_date ? new Date(expiry_date) : null,
          userInfo.id,
          userInfo.email,
          userInfo.picture,
          userInfo.picture,
          new Date(),
          user.user_uuid
        ]
      );
      
      console.log(`✅ [AUTH] Google OAuth login successful for: ${userInfo.email}`);
      console.log(`✅ [AUTH] Saved google_user_id: ${userInfo.id}`);

      if (user.status !== "ACTIVE") {
        return res
          .status(401)
          .json(
            createApiResponse(
              false,
              null,
              createApiError("ACCOUNT_INACTIVE", "Account is inactive")
            )
          );
      }
    } else {
      console.log("New user, creating account with Google OAuth");
      
      const newUserUuid = uuidv4();
      const uniqueId = Math.floor(Math.random() * 100000) + 1000;
      const firstName = userInfo.given_name || userInfo.name?.split(' ')[0] || 'User';
      const lastName = userInfo.family_name || userInfo.name?.split(' ').slice(1).join(' ') || '';
      const fullName = userInfo.name || `${firstName} ${lastName}`;

      console.log(`🆔 [AUTH] Generated UUID for new user: ${newUserUuid}`);

      const createResult = await pool.query(
        `INSERT INTO users (
          user_uuid, user_fact_unique_id, email, password_hash, status, role_value,
          first_name, last_name, full_name, branch_name, referral_code,
          created_by_name, google_access_token, google_refresh_token, google_token_expiry,
          google_user_id, google_email, google_picture, photo
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        RETURNING user_fact_id, user_uuid, email, status, role_value, role_uuid, first_name,
                  last_name, full_name, department, mobile, branch_name, referral_code, create_ts`,
        [
          newUserUuid,
          uniqueId,
          userInfo.email,
          await bcrypt.hash(Math.random().toString(36), 12),
          'ACTIVE',
          'EMPLOYEE',
          firstName,
          lastName,
          fullName,
          'Addcomposites oy',
          `NU-${uniqueId}`,
          'Google OAuth',
          access_token,
          refresh_token,
          expiry_date ? new Date(expiry_date) : null,
          userInfo.id,
          userInfo.email,
          userInfo.picture,
          userInfo.picture
        ]
      );
      user = createResult.rows[0];
      console.log(`✅ [AUTH] New user created with UUID: ${user.user_uuid}`);
      console.log(`✅ [AUTH] Saved google_user_id for new user: ${userInfo.id}`);
    }

    let moduleSecurity = [];
    if (user.role_uuid) {
      try {
        const moduleSecurityResult = await pool.query(
          `SELECT role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid,
                  show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call,
                  filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name,
                  create_ts, insert_ts, module_name, submodule_name, table_name, module_key
           FROM module_security
           WHERE role_uuid = $1 AND status = $2`,
          [user.role_uuid, 'ACTIVE']
        );
        moduleSecurity = moduleSecurityResult.rows;
      } catch (error) {
        console.error("Error fetching module security:", error);
        moduleSecurity = [];
      }
    }

    const token = jwt.sign(
      {
        user_uuid: user.user_uuid,
        email: user.email,
        role_value: user.role_value,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    console.log("✅ [AUTH] Google OAuth login successful for:", userInfo.email);

    let completeUserData;
    try {
      const userServiceUrl = `http://localhost:${config.port}/api/v1/user/get-user?user_uuid=${user.user_uuid}`;
      const userServiceResponse = await axios.get(userServiceUrl);
      
      if (userServiceResponse.data && userServiceResponse.data.data && userServiceResponse.data.data.length > 0) {
        completeUserData = userServiceResponse.data.data[0];
        console.log("✅ [AUTH] Retrieved complete user data");
      } else {
        completeUserData = {
          ...user,
          module_security: moduleSecurity,
        };
      }
    } catch (error) {
      console.error("❌ [AUTH] Error fetching complete user data:", error.message);
      completeUserData = {
        ...user,
        module_security: moduleSecurity,
      };
    }

    res.json(
      createApiResponse(true, {
        user: completeUserData,
        token,
      })
    );
  } catch (error) {
    console.error("Google OAuth login error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.post("/signup", async (req, res) => {
  try {
    const pool = getPool();
    const { email, password, firstName, lastName, department, mobile, role } = req.body;

    console.log("Signup attempt for:", email);

    if (!email || !password || !firstName || !lastName) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError(
              "MISSING_FIELDS",
              "Email, password, first name, and last name are required"
            )
          )
        );
    }

    const existingUserResult = await pool.query(
      'SELECT user_uuid FROM users WHERE email = $1',
      [email]
    );

    if (existingUserResult.rows.length > 0) {
      return res
        .status(409)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("USER_EXISTS", "User with this email already exists")
          )
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const uniqueId = Math.floor(Math.random() * 100000) + 1000;

    const createResult = await pool.query(
      `INSERT INTO users (
        user_fact_unique_id, email, password_hash, status, role_value,
        first_name, last_name, full_name, department, mobile,
        branch_name, referral_code, created_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING user_uuid, email, status, role_value, first_name, last_name,
                full_name, department, mobile, branch_name, referral_code`,
      [
        uniqueId,
        email,
        hashedPassword,
        'ACTIVE',
        role || 'EMPLOYEE',
        firstName,
        lastName,
        `${firstName} ${lastName}`,
        department || null,
        mobile || null,
        'NOVA SCOTIA',
        `NU-${uniqueId}`,
        'Self Registration'
      ]
    );
    const user = createResult.rows[0];

    const token = jwt.sign(
      {
        user_uuid: user.user_uuid,
        email: user.email,
        role_value: user.role_value,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    console.log("Signup successful for:", email);

    res.status(201).json(
      createApiResponse(true, {
        user: {
          id: user.user_uuid,
          email: user.email,
          name: user.full_name,
          role: user.role_value,
          isActive: user.status === "ACTIVE",
          department: user.department,
          mobile: user.mobile,
          branch: user.branch_name,
          referralCode: user.referral_code,
        },
        token,
      })
    );
  } catch (error) {
    console.error("Signup error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.get("/refresh-permissions", async (req, res) => {
  try {
    const pool = getPool();
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(
        createApiResponse(false, null, createApiError("UNAUTHORIZED", "No token provided"))
      );
    }
    
    const token = authHeader.split(' ')[1];
    let decoded;
    
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (error) {
      return res.status(401).json(
        createApiResponse(false, null, createApiError("INVALID_TOKEN", "Invalid or expired token"))
      );
    }
    
    const userResult = await pool.query(
      `SELECT user_uuid, email, role_uuid, role_value FROM users WHERE user_uuid = $1`,
      [decoded.user_uuid]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, null, createApiError("USER_NOT_FOUND", "User not found"))
      );
    }
    
    const user = userResult.rows[0];
    let moduleSecurity = [];
    
    if (user.role_uuid) {
      const moduleSecurityResult = await pool.query(
        `SELECT role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid,
                show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call,
                filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name,
                create_ts, insert_ts, module_name, submodule_name, table_name, module_key
         FROM module_security
         WHERE role_uuid = $1 AND status = $2`,
        [user.role_uuid, 'ACTIVE']
      );
      moduleSecurity = moduleSecurityResult.rows;
      console.log(`🔄 [REFRESH] Refreshed ${moduleSecurity.length} module permissions for user ${user.email}`);
    }
    
    res.json(createApiResponse(true, { module_security: moduleSecurity }));
  } catch (error) {
    console.error("Refresh permissions error:", error);
    res.status(500).json(
      createApiResponse(false, null, createApiError("INTERNAL_ERROR", "Internal server error"))
    );
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const pool = getPool();
    const { email } = req.body;

    console.log("Forgot password request for:", email);

    if (!email) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("MISSING_EMAIL", "Email is required")
          )
        );
    }

    const userResult = await pool.query(
      `SELECT user_uuid, email, first_name, last_name, status
       FROM users WHERE email = $1`,
      [email]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res.json(
        createApiResponse(true, {
          message:
            "If an account with this email exists, a password reset link has been sent.",
        })
      );
    }

    if (user.status !== "ACTIVE") {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("ACCOUNT_INACTIVE", "Account is inactive")
          )
        );
    }

    const resetToken = jwt.sign(
      { user_uuid: user.user_uuid, email: user.email, type: "password_reset" },
      config.jwt.secret,
      { expiresIn: "1h" }
    );

    console.log(`Password reset token for ${email}: ${resetToken}`);

    res.json(
      createApiResponse(true, {
        message:
          "If an account with this email exists, a password reset link has been sent.",
        resetToken: resetToken,
      })
    );
  } catch (error) {
    console.error("Forgot password error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const pool = getPool();
    const { token, newPassword } = req.body;

    console.log("Reset password attempt");

    if (!token || !newPassword) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError(
              "MISSING_FIELDS",
              "Token and new password are required"
            )
          )
        );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (error) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("INVALID_TOKEN", "Invalid or expired reset token")
          )
        );
    }

    if (decoded.type !== "password_reset") {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("INVALID_TOKEN", "Invalid reset token")
          )
        );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await pool.query(
      `UPDATE users SET password_hash = $1, insert_ts = $2 WHERE user_uuid = $3`,
      [hashedPassword, new Date(), decoded.userId]
    );

    console.log("Password reset successful for:", decoded.email);

    res.json(
      createApiResponse(true, {
        message: "Password has been reset successfully",
      })
    );
  } catch (error) {
    console.error("Reset password error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.post("/user-verification", async (req, res) => {
  try {
    const pool = getPool();
    const { email, verificationCode } = req.body;

    const userResult = await pool.query(
      `SELECT user_fact_id, user_uuid, email, status, role_value, first_name,
              last_name, full_name, department, mobile, branch_name, referral_code, create_ts
       FROM users WHERE email = $1`,
      [email]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res
        .status(404)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("USER_NOT_FOUND", "User not found")
          )
        );
    }

    if (user.status !== "ACTIVE") {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("ACCOUNT_INACTIVE", "Account is inactive")
          )
        );
    }

    const token = jwt.sign(
      {
        user_uuid: user.user_uuid,
        email: user.email,
        role_value: user.role_value,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    await pool.query(
      'UPDATE users SET insert_ts = $1 WHERE user_uuid = $2',
      [new Date(), user.user_uuid]
    );

    res.json(
      createApiResponse(true, {
        user: {
          id: user.user_uuid,
          email: user.email,
          name: user.full_name || `${user.first_name} ${user.last_name}`,
          role: user.role_value,
          isActive: user.status === "ACTIVE",
          department: user.department,
          branch: user.branch_name,
        },
        token,
      })
    );
  } catch (error) {
    console.error("User verification error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

module.exports = router;
