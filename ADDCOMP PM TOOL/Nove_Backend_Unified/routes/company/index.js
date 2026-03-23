const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { getDatabaseClient } = require("../../config/database");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");

const router = express.Router();

const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const extension = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + extension);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );

    if (extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images and documents are allowed!"));
    }
  },
});

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Company Information service is running",
    timestamp: new Date().toISOString(),
  });
});

// File Explorer stub — S3 integration not yet configured.
// Returns empty results so the frontend renders a clean empty state
// instead of a console error.
router.post("/file-explorer", (req, res) => {
  res.json({
    success: true,
    data: [],
    count: 0,
    message: "File storage is not configured for this instance."
  });
});

router.get("/get-record-counts", async (req, res) => {
  console.log("📊 [GENERAL] Get record counts request received");
  console.log("📊 [GENERAL] Query params:", req.query);

  try {
    const pool = getPool();
    const { 
      table_name, 
      duration_type = 'ALL_TIMES', 
      from_date, 
      to_date,
      // OpenProject specific filters
      project_uuid,
      project_id,
      search,
      // Work package specific filters
      type_id,
      status_id,
      priority_id,
      assigned_to_uuid,
      // Project specific filters
      status,
      my_projects
    } = req.query;

    if (!table_name) {
      return res.status(400).json({
        success: false,
        message: "table_name is required",
        data: null
      });
    }

    const tableConfig = {
      'task_module_wise': {
        tableName: 'task_module_wise',
        statusColumn: 'task_status',
        dateColumn: 'create_ts'
      },
      'project_fact': {
        tableName: 'project_fact',
        statusColumn: 'status',
        dateColumn: 'create_ts'
      },
      'users': {
        tableName: 'users',
        statusColumn: 'status',
        dateColumn: 'create_ts'
      },
      'op_work_packages': {
        tableName: 'op_work_packages',
        statusColumn: 'status_id',
        dateColumn: 'create_ts'
      },
      'op_projects': {
        tableName: 'op_projects',
        statusColumn: 'status',
        dateColumn: 'create_ts'
      }
    };

    if (!tableConfig[table_name]) {
      return res.status(400).json({
        success: false,
        message: `Invalid table_name. Allowed tables: ${Object.keys(tableConfig).join(', ')}`,
        data: null
      });
    }

    const config = tableConfig[table_name];
    
    let dateFilter = '';
    const params = [];
    
    if (duration_type === 'CUSTOM' && from_date && to_date) {
      dateFilter = `AND ${config.dateColumn} BETWEEN $1 AND $2`;
      params.push(from_date, to_date);
    } else if (duration_type === 'TODAY') {
      dateFilter = `AND DATE(${config.dateColumn}) = CURRENT_DATE`;
    } else if (duration_type === 'THIS_WEEK') {
      dateFilter = `AND ${config.dateColumn} >= DATE_TRUNC('week', CURRENT_DATE)`;
    } else if (duration_type === 'THIS_MONTH') {
      dateFilter = `AND ${config.dateColumn} >= DATE_TRUNC('month', CURRENT_DATE)`;
    } else if (duration_type === 'THIS_YEAR') {
      dateFilter = `AND ${config.dateColumn} >= DATE_TRUNC('year', CURRENT_DATE)`;
    }

    let recordStatusFilter = '';
    if (table_name === 'task_module_wise') {
      recordStatusFilter = `AND status = 'ACTIVE'`;
    } else if (table_name === 'op_work_packages' || table_name === 'op_projects') {
      // OpenProject tables don't use status-based soft delete, no filter needed
      recordStatusFilter = '';
    } else {
      recordStatusFilter = `AND status != 'DELETED'`;
    }

    // Add OpenProject-specific filters
    let additionalFilters = '';
    if (table_name === 'op_work_packages') {
      if (project_uuid) {
        // Filter by project_uuid (need to join with op_projects)
        additionalFilters += ` AND EXISTS (
          SELECT 1 FROM op_projects 
          WHERE op_projects.id = wp.project_id 
          AND op_projects.project_uuid = $${params.length + 1}
        )`;
        params.push(project_uuid);
      } else if (project_id) {
        additionalFilters += ` AND project_id = $${params.length + 1}`;
        params.push(parseInt(project_id));
      }
      if (search) {
        additionalFilters += ` AND subject ILIKE $${params.length + 1}`;
        params.push(`%${search}%`);
      }
      if (type_id) {
        additionalFilters += ` AND type_id = $${params.length + 1}`;
        params.push(parseInt(type_id));
      }
      if (priority_id) {
        additionalFilters += ` AND priority_id = $${params.length + 1}`;
        params.push(parseInt(priority_id));
      }
      if (assigned_to_uuid) {
        additionalFilters += ` AND assigned_to_uuid = $${params.length + 1}`;
        params.push(assigned_to_uuid);
      }
      // Note: status_id filter for work packages is intentionally omitted here
      // because we GROUP BY status_id to get counts per status
      // If status_id filter is needed, it should be handled differently
    } else if (table_name === 'op_projects') {
      if (search) {
        additionalFilters += ` AND (name ILIKE $${params.length + 1} OR identifier ILIKE $${params.length + 1})`;
        params.push(`%${search}%`);
      }
      // Note: status filter for projects is intentionally omitted here
      // because we GROUP BY status to get counts per status
      // my_projects would require user context which isn't available in this endpoint
    }

    // For work packages, JOIN with op_statuses to get status names instead of IDs
    let query;
    if (table_name === 'op_work_packages') {
      query = `
        SELECT 
          s.name as status,
          COUNT(*)::integer as count
        FROM ${config.tableName} wp
        LEFT JOIN op_statuses s ON wp.${config.statusColumn} = s.id
        WHERE 1=1
          ${recordStatusFilter}
          ${dateFilter}
          ${additionalFilters}
        GROUP BY s.name, s.position
        ORDER BY s.position
      `;
    } else {
      query = `
        SELECT 
          ${config.statusColumn} as status,
          COUNT(*)::integer as count
        FROM ${config.tableName}
        WHERE 1=1
          ${recordStatusFilter}
          ${dateFilter}
          ${additionalFilters}
        GROUP BY ${config.statusColumn}
        ORDER BY ${config.statusColumn}
      `;
    }

    console.log("📊 [GENERAL] Executing query:", query);
    console.log("📊 [GENERAL] Query params:", params);

    const result = await pool.query(query, params);

    res.json({
      success: true,
      message: "Total records",
      data: result.rows
    });

  } catch (error) {
    console.error("❌ [GENERAL] Get record counts error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get record counts",
      error: error.message,
      data: null
    });
  }
});

router.post(
  "/upload-files",
  (req, res, next) => {
    upload.single("files")(req, res, (err) => {
      if (err) {
        console.error("❌ Multer error:", err);
        return res.status(400).json({
          success: false,
          data: null,
          error: {
            code: "FILE_UPLOAD_ERROR",
            message: err.message,
          },
        });
      }
      next();
    });
  },
  async (req, res) => {
    console.log("📁 File upload request received");
    console.log("📁 File:", req.file);
    console.log("📁 Body:", req.body);

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          data: null,
          error: {
            code: "VALIDATION_ERROR",
            message: "No file uploaded",
          },
        });
      }

      const { module_name, as_payload } = req.body;

      if (!module_name) {
        return res.status(400).json({
          success: false,
          data: null,
          error: {
            code: "VALIDATION_ERROR",
            message: "module_name is required",
          },
        });
      }

      let payload = {};
      if (as_payload) {
        try {
          payload = JSON.parse(as_payload);
        } catch (error) {
          console.error("Error parsing as_payload:", error);
          payload = {};
        }
      }

      const PORT = process.env.PORT || 3000;
      const fileUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;

      const responseData = {
        file_id: req.file.filename,
        original_name: req.file.originalname,
        file_name: req.file.filename,
        file_size: req.file.size,
        file_type: req.file.mimetype,
        file_url: fileUrl,
        module_name: module_name,
        payload: payload,
        uploaded_at: new Date().toISOString(),
        status: "UPLOADED",
      };

      const response = {
        message: "File uploaded successfully",
        data: responseData,
      };

      console.log(`✅ File uploaded successfully: ${req.file.originalname}`);
      res.json(response);
    } catch (error) {
      console.error("❌ Error uploading file:", error);
      res.status(500).json({
        success: false,
        data: null,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      });
    }
  }
);

router.use("/uploads", express.static(uploadsDir));

router.get("/get-company-information", async (req, res) => {
  console.log("🏢 Company information request received");
  console.log("🏢 Query params:", req.query);

  try {
    const pool = getPool();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM company_information');
    const totalCount = parseInt(countResult.rows[0].count, 10);

    const companyInfoResult = await pool.query(
      'SELECT * FROM company_information ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    const companyInfo = companyInfoResult.rows;

    const transformedData = companyInfo.map((info, index) => ({
      company_information_id: info.id,
      company_information_unique_id: info.id,
      company_uuid: info.company_uuid || info.id,
      company_name: info.company_name,
      company_title: info.company_title,
      company_description: info.company_description,
      address: null,
      unit_or_suite: null,
      city: null,
      province_or_state: null,
      postal_code: null,
      country: null,
      phone: null,
      telephone: null,
      fax: null,
      default_language: "ENGLISH",
      email: null,
      accounts_email: null,
      cl_email: null,
      pl_email: null,
      default_tax_region: null,
      pst_or_gst_or_vat_number: null,
      bahamas_premium_tax: null,
      logo: info.preview_logo,
      fav_icon: info.preview_fav_icon,
      adsense_header_code: info.adsense_header_code,
      about: info.company_description,
      status: "ACTIVE",
      created_by_uuid: null,
      created_by_name: "System",
      modified_by_uuid: null,
      modified_by_name: "System",
      create_ts: info.created_at,
      insert_ts: info.updated_at,
      preview_logo: info.preview_logo,
      preview_fav_icon: info.preview_fav_icon,
    }));

    const response = {
      message: "Company Information: ",
      totalRecords: totalCount,
      currentRecords: transformedData.length,
      data: transformedData,
    };

    console.log(
      `✅ Found ${transformedData.length} company information records`
    );
    res.json(response);
  } catch (error) {
    console.error("❌ Error fetching company information:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.get("/get-public-company-information", async (req, res) => {
  console.log("🏢 Public company information request received");
  try {
    const pool = getPool();
    const result = await pool.query(
      'SELECT * FROM company_information ORDER BY created_at DESC LIMIT 1'
    );
    const companyInfo = result.rows[0] || null;

    console.log("🏢 Company info from database:", companyInfo ? "Found" : "Not found");
    console.log("🏢 Company info data:", companyInfo);

    if (!companyInfo) {
      console.log("📋 No company information in database, returning default data");
      const defaultCompanyInfo = {
        id: 3,
        company_name: "ADDCOMP OY",
        preview_logo: "https://www.addcomposites.com/wp-content/uploads/2023/09/AddComposites-Logo-3.png",
        preview_fav_icon: "https://www.addcomposites.com/wp-content/uploads/2023/09/AddComposites-Logo-3.png",
        company_title: "Advanced Composites Manufacturing",
        company_description: "Innovative automated fiber placement solutions",
        adsense_header_code: null,
        created_at: new Date("2025-09-22T19:40:01.142Z"),
        updated_at: new Date("2025-09-25T14:46:13.544Z")
      };

      return res.json({
        success: true,
        message: "Company information retrieved successfully",
        data: defaultCompanyInfo,
      });
    }

    res.json({
      success: true,
      message: "Company information retrieved successfully",
      data: companyInfo,
    });
  } catch (error) {
    console.error("❌ Error fetching company information:", error);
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

router.post("/upsert-company-information", async (req, res) => {
  console.log("🏢 Upsert company information request received");
  console.log("🏢 Request body:", req.body);

  try {
    const pool = getPool();
    const {
      company_name,
      company_title,
      company_description,
      preview_logo,
      preview_fav_icon,
      adsense_header_code,
    } = req.body;

    if (!company_name) {
      return res.status(400).json({
        success: false,
        data: null,
        error: {
          code: "VALIDATION_ERROR",
          message: "company_name is required",
        },
      });
    }

    const existingResult = await pool.query('SELECT * FROM company_information LIMIT 1');
    let companyInfo = existingResult.rows[0];

    if (companyInfo) {
      const setClauses = ['company_name = $1', 'updated_at = $2'];
      const values = [company_name, new Date()];
      let paramIndex = 3;

      if (company_title !== undefined) {
        setClauses.push(`company_title = $${paramIndex++}`);
        values.push(company_title);
      }
      if (company_description !== undefined) {
        setClauses.push(`company_description = $${paramIndex++}`);
        values.push(company_description);
      }
      if (preview_logo !== undefined) {
        setClauses.push(`preview_logo = $${paramIndex++}`);
        values.push(preview_logo === "" ? null : preview_logo);
      }
      if (preview_fav_icon !== undefined) {
        setClauses.push(`preview_fav_icon = $${paramIndex++}`);
        values.push(preview_fav_icon === "" ? null : preview_fav_icon);
      }
      if (adsense_header_code !== undefined) {
        setClauses.push(`adsense_header_code = $${paramIndex++}`);
        values.push(adsense_header_code);
      }

      values.push(companyInfo.id);
      const updateResult = await pool.query(
        `UPDATE company_information SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );
      companyInfo = updateResult.rows[0];
      console.log(`✅ Updated company information: ${companyInfo.company_name}`);
    } else {
      const columns = ['company_name', 'created_at', 'updated_at'];
      const valuePlaceholders = ['$1', '$2', '$3'];
      const values = [company_name, new Date(), new Date()];
      let paramIndex = 4;

      if (company_title !== undefined) {
        columns.push('company_title');
        valuePlaceholders.push(`$${paramIndex++}`);
        values.push(company_title);
      }
      if (company_description !== undefined) {
        columns.push('company_description');
        valuePlaceholders.push(`$${paramIndex++}`);
        values.push(company_description);
      }
      if (preview_logo !== undefined) {
        columns.push('preview_logo');
        valuePlaceholders.push(`$${paramIndex++}`);
        values.push(preview_logo === "" ? null : preview_logo);
      }
      if (preview_fav_icon !== undefined) {
        columns.push('preview_fav_icon');
        valuePlaceholders.push(`$${paramIndex++}`);
        values.push(preview_fav_icon === "" ? null : preview_fav_icon);
      }
      if (adsense_header_code !== undefined) {
        columns.push('adsense_header_code');
        valuePlaceholders.push(`$${paramIndex++}`);
        values.push(adsense_header_code);
      }

      const createResult = await pool.query(
        `INSERT INTO company_information (${columns.join(', ')}) 
         VALUES (${valuePlaceholders.join(', ')}) RETURNING *`,
        values
      );
      companyInfo = createResult.rows[0];
      console.log(`✅ Created new company information: ${companyInfo.company_name}`);
    }

    const response = {
      message: "Company information upserted successfully",
      data: companyInfo,
    };

    res.json(response);
  } catch (error) {
    console.error("❌ Error upserting company information:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.put("/update-company-information", async (req, res) => {
  console.log("🏢 Update company information request received");
  console.log("🏢 Request body:", req.body);

  try {
    const pool = getPool();
    const {
      company_name,
      company_title,
      company_description,
      preview_logo,
      preview_fav_icon,
      adsense_header_code,
    } = req.body;

    const existingResult = await pool.query('SELECT * FROM company_information LIMIT 1');
    let companyInfo = existingResult.rows[0];

    if (companyInfo) {
      const updateResult = await pool.query(
        `UPDATE company_information 
         SET company_name = $1, company_title = $2, company_description = $3,
             preview_logo = $4, preview_fav_icon = $5, adsense_header_code = $6,
             updated_at = $7
         WHERE id = $8 RETURNING *`,
        [company_name, company_title, company_description, preview_logo, 
         preview_fav_icon, adsense_header_code, new Date(), companyInfo.id]
      );
      companyInfo = updateResult.rows[0];
    } else {
      const createResult = await pool.query(
        `INSERT INTO company_information 
         (company_name, company_title, company_description, preview_logo, 
          preview_fav_icon, adsense_header_code, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [company_name, company_title, company_description, preview_logo,
         preview_fav_icon, adsense_header_code, new Date(), new Date()]
      );
      companyInfo = createResult.rows[0];
    }

    res.json({
      success: true,
      message: "Company information updated successfully",
      data: companyInfo,
    });
  } catch (error) {
    console.error("❌ Error updating company information:", error);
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

router.get("/get-branches", async (req, res) => {
  console.log("🏢 Get branches request received");
  console.log("🏢 Query params:", req.query);

  try {
    const pool = getPool();
    const { status, pageNo = 1, itemPerPage = 10 } = req.query;
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const limit = parseInt(itemPerPage);

    const whereClause = status ? 'WHERE status = $1' : '';
    const params = status ? [status] : [];

    const [branchesResult, countResult] = await Promise.all([
      pool.query(
        `SELECT * FROM branch_offices ${whereClause} ORDER BY create_ts DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*) FROM branch_offices ${whereClause}`,
        params
      ),
    ]);

    const branches = branchesResult.rows;
    const totalCount = parseInt(countResult.rows[0].count, 10);

    res.json({
      success: true,
      message: "Branches retrieved successfully",
      totalRecords: totalCount,
      currentRecords: branches.length,
      data: branches,
    });
  } catch (error) {
    console.error("❌ Error fetching branches:", error);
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

router.post("/create-branch", async (req, res) => {
  console.log("🏢 Create branch request received");
  console.log("🏢 Request body:", req.body);

  try {
    const pool = getPool();
    const {
      branch_name,
      branch_code,
      branch_address,
      city,
      province_or_state,
      postal_code,
      country,
      phone,
      email,
      manager_uuid,
      manager_name,
      status = "ACTIVE",
    } = req.body;

    if (!branch_name || !branch_code) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError(
              "MISSING_REQUIRED_FIELD",
              "Branch name and code are required"
            )
          )
        );
    }

    const created_by_uuid = req.headers["auth-token"]
      ? JSON.parse(
          Buffer.from(
            req.headers["auth-token"].split(".")[1],
            "base64"
          ).toString()
        ).userId
      : null;

    const newBranchResult = await pool.query(
      `INSERT INTO branch_offices 
       (branch_name, branch_code, branch_address, city, province_or_state, postal_code,
        country, phone, email, manager_uuid, manager_name, status, created_by_uuid,
        created_by_name, create_ts, insert_ts)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [branch_name, branch_code, branch_address, city, province_or_state, postal_code,
       country, phone, email, manager_uuid, manager_name, status, created_by_uuid,
       "System", new Date(), new Date()]
    );
    const newBranch = newBranchResult.rows[0];

    res.json({
      success: true,
      message: "Branch created successfully",
      data: newBranch,
    });
  } catch (error) {
    console.error("❌ Error creating branch:", error);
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

router.put("/update-branch/:branchUuid", async (req, res) => {
  console.log("🏢 Update branch request received");
  console.log("🏢 Branch UUID:", req.params.branchUuid);
  console.log("🏢 Request body:", req.body);

  try {
    const pool = getPool();
    const { branchUuid } = req.params;
    const updateData = req.body;

    const modified_by_uuid = req.headers["auth-token"]
      ? JSON.parse(
          Buffer.from(
            req.headers["auth-token"].split(".")[1],
            "base64"
          ).toString()
        ).userId
      : null;

    const allowedFields = [
      'branch_name', 'branch_code', 'branch_address', 'city', 'province_or_state',
      'postal_code', 'country', 'phone', 'email', 'manager_uuid', 'manager_name', 'status'
    ];

    const setClauses = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach((key) => {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = $${paramIndex++}`);
        values.push(updateData[key]);
      }
    });

    setClauses.push(`modified_by_uuid = $${paramIndex++}`);
    values.push(modified_by_uuid);
    setClauses.push(`modified_by_name = $${paramIndex++}`);
    values.push("System");
    setClauses.push(`insert_ts = $${paramIndex++}`);
    values.push(new Date());
    values.push(branchUuid);

    const updatedBranchResult = await pool.query(
      `UPDATE branch_offices SET ${setClauses.join(', ')} 
       WHERE branch_uuid = $${paramIndex} RETURNING *`,
      values
    );
    const updatedBranch = updatedBranchResult.rows[0];

    res.json({
      success: true,
      message: "Branch updated successfully",
      data: updatedBranch,
    });
  } catch (error) {
    console.error("❌ Error updating branch:", error);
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

router.delete("/delete-branch/:branchUuid", async (req, res) => {
  console.log("🏢 Delete branch request received");
  console.log("🏢 Branch UUID:", req.params.branchUuid);

  try {
    const pool = getPool();
    const { branchUuid } = req.params;

    await pool.query(
      'DELETE FROM branch_offices WHERE branch_uuid = $1',
      [branchUuid]
    );

    res.json({
      success: true,
      message: "Branch deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error deleting branch:", error);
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

router.get("/get-users", async (req, res) => {
  console.log("👥 Get users request received");
  console.log("👥 Query params:", req.query);

  try {
    const pool = getPool();
    const {
      status,
      role_value,
      department,
      branch_name,
      pageNo = 1,
      itemPerPage = 10,
    } = req.query;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (role_value) {
      whereClauses.push(`role_value = $${paramIndex++}`);
      params.push(role_value);
    }
    if (department) {
      whereClauses.push(`department = $${paramIndex++}`);
      params.push(department);
    }
    if (branch_name) {
      whereClauses.push(`branch_name = $${paramIndex++}`);
      params.push(branch_name);
    }

    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const limit = parseInt(itemPerPage);

    const [usersResult, countResult] = await Promise.all([
      pool.query(
        `SELECT * FROM users ${whereClause} ORDER BY create_ts DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
        [...params, limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*) FROM users ${whereClause}`,
        params
      ),
    ]);

    const users = usersResult.rows;
    const totalCount = parseInt(countResult.rows[0].count, 10);

    res.json({
      success: true,
      message: "Users retrieved successfully",
      totalRecords: totalCount,
      currentRecords: users.length,
      data: users,
    });
  } catch (error) {
    console.error("❌ Error fetching users:", error);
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

router.get("/get-security-settings", async (req, res) => {
  console.log("🔒 Get security settings request received");
  console.log("🔒 Query params:", req.query);

  try {
    const pool = getPool();
    const { category } = req.query;

    const whereClause = category ? 'WHERE category = $1' : '';
    const params = category ? [category] : [];

    const settingsResult = await pool.query(
      `SELECT * FROM security_settings ${whereClause} ORDER BY category ASC`,
      params
    );
    const settings = settingsResult.rows;

    res.json({
      success: true,
      message: "Security settings retrieved successfully",
      data: settings,
    });
  } catch (error) {
    console.error("❌ Error fetching security settings:", error);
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

router.put("/update-security-settings", async (req, res) => {
  console.log("🔒 Update security settings request received");
  console.log("🔒 Request body:", req.body);

  try {
    const pool = getPool();
    const { settings } = req.body;

    const modified_by_uuid = req.headers["auth-token"]
      ? JSON.parse(
          Buffer.from(
            req.headers["auth-token"].split(".")[1],
            "base64"
          ).toString()
        ).userId
      : null;

    const updatePromises = settings.map(async (setting) => {
      const existingResult = await pool.query(
        'SELECT setting_id FROM security_settings WHERE setting_name = $1',
        [setting.setting_name]
      );

      if (existingResult.rows.length > 0) {
        return pool.query(
          `UPDATE security_settings 
           SET setting_value = $1, modified_by_uuid = $2, modified_by_name = $3, insert_ts = $4
           WHERE setting_name = $5`,
          [setting.setting_value, modified_by_uuid, "System", new Date(), setting.setting_name]
        );
      } else {
        return pool.query(
          `INSERT INTO security_settings 
           (setting_name, setting_value, setting_type, category, description, is_encrypted,
            status, created_by_uuid, created_by_name, create_ts, insert_ts)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [setting.setting_name, setting.setting_value, setting.setting_type || "TEXT",
           setting.category || "AUTHENTICATION", setting.description, setting.is_encrypted || true,
           "ACTIVE", modified_by_uuid, "System", new Date(), new Date()]
        );
      }
    });

    await Promise.all(updatePromises);

    res.json({
      success: true,
      message: "Security settings updated successfully",
    });
  } catch (error) {
    console.error("❌ Error updating security settings:", error);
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

router.get("/get-role-module-content-access-permission", async (req, res) => {
  console.log(
    "🔒 Get role module content access permission request received"
  );
  console.log("🔒 Query params:", req.query);

  try {
    const pool = getPool();
    const { role_uuid } = req.query;

    if (!role_uuid) {
      return res.status(400).json({
        success: false,
        data: null,
        error: {
          code: "VALIDATION_ERROR",
          message: "role_uuid is required",
        },
      });
    }

    const roleResult = await pool.query(
      `SELECT role_name, role_group, status FROM user_roles 
       WHERE role_uuid = $1 AND status = $2`,
      [role_uuid, 'ACTIVE']
    );
    const role = roleResult.rows[0];

    if (!role) {
      return res.status(404).json({
        success: false,
        data: null,
        error: {
          code: "NOT_FOUND",
          message: "Role not found",
        },
      });
    }

    const roleModulesResult = await pool.query(
      `SELECT role_module_uuid, module_uuid, module_name, submodule_name, table_name,
              map_column_user_uuid, column_relation_options, role_uuid, show_module,
              view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call,
              filter_values, status
       FROM module_security
       WHERE role_uuid = $1 AND status = $2
       ORDER BY module_name ASC`,
      [role_uuid, 'ACTIVE']
    );
    const roleModules = roleModulesResult.rows;

    const response = {
      message: "Record Access Permission",
      data: {
        role_name: role.role_name,
        role_group: role.role_group,
        status: role.status,
        data: roleModules,
      },
    };

    console.log(
      `✅ Found ${roleModules.length} role module permissions for role ${role_uuid}`
    );
    res.json(response);
  } catch (error) {
    console.error("❌ Error fetching role module permissions:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.get("/get-roles", async (req, res) => {
  console.log("🔒 Get roles request received");
  console.log("🔒 Query params:", req.query);

  try {
    const pool = getPool();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM user_roles WHERE status = $1`,
      ['ACTIVE']
    );
    const totalCount = parseInt(countResult.rows[0].count, 10);

    const rolesResult = await pool.query(
      `SELECT role_id, role_uuid, role_name, role_value, role_group, status,
              created_by_uuid, created_by_name, modified_by_uuid, modified_by_name,
              create_ts, insert_ts
       FROM user_roles
       WHERE status = $1
       ORDER BY role_name ASC
       LIMIT $2 OFFSET $3`,
      ['ACTIVE', limit, offset]
    );
    const roles = rolesResult.rows;

    const response = {
      message: "Role ",
      totalRecords: totalCount,
      currentRecords: roles.length,
      data: roles,
    };

    console.log(`✅ Found ${roles.length} roles`);
    res.json(response);
  } catch (error) {
    console.error("❌ Error fetching roles:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.get("/get-role-group", async (req, res) => {
  console.log("🔒 Get role groups request received");
  console.log("🔒 Query params:", req.query);

  try {
    const pool = getPool();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM latest_role_group WHERE status = $1`,
      ['ACTIVE']
    );
    const totalCount = parseInt(countResult.rows[0].count, 10);

    const roleGroupsResult = await pool.query(
      `SELECT role_group_id, role_group_unique_id, role_group_uuid, role_group, status,
              created_by_uuid, create_ts, insert_ts
       FROM latest_role_group
       WHERE status = $1
       ORDER BY role_group ASC
       LIMIT $2 OFFSET $3`,
      ['ACTIVE', limit, offset]
    );
    const roleGroups = roleGroupsResult.rows;

    const response = {
      message: "Role Groups ",
      totalRecords: totalCount,
      currentRecords: roleGroups.length,
      data: roleGroups,
    };

    console.log(`✅ Found ${roleGroups.length} role groups`);
    res.json(response);
  } catch (error) {
    console.error("❌ Error fetching role groups:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.post("/upsert-role-group", async (req, res) => {
  console.log("🔒 Upsert role group request received");
  console.log("🔒 Request body:", req.body);

  try {
    const pool = getPool();
    const { role_group_uuid, role_group, status = "ACTIVE" } = req.body;

    if (!role_group) {
      return res.status(400).json({
        success: false,
        data: null,
        error: {
          code: "VALIDATION_ERROR",
          message: "role_group is required",
        },
      });
    }

    let roleGroupResult;
    let isUpdate = false;

    if (role_group_uuid) {
      const existingResult = await pool.query(
        'SELECT * FROM latest_role_group WHERE role_group_uuid = $1',
        [role_group_uuid]
      );

      if (existingResult.rows.length > 0) {
        const updateResult = await pool.query(
          `UPDATE latest_role_group 
           SET role_group = $1, status = $2, insert_ts = $3
           WHERE role_group_uuid = $4 RETURNING *`,
          [role_group, status, new Date(), role_group_uuid]
        );
        roleGroupResult = updateResult.rows[0];
        isUpdate = true;
        console.log(`✅ Updated role group: ${role_group_uuid}`);
      } else {
        const maxIdResult = await pool.query(
          'SELECT MAX(role_group_unique_id) as max_id FROM latest_role_group'
        );
        const nextUniqueId = (maxIdResult.rows[0].max_id || 0) + 1;

        const createResult = await pool.query(
          `INSERT INTO latest_role_group 
           (role_group_uuid, role_group, status, role_group_unique_id, created_by_uuid, create_ts, insert_ts)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
          [role_group_uuid, role_group, status, nextUniqueId, req.body.created_by_uuid || null, new Date(), new Date()]
        );
        roleGroupResult = createResult.rows[0];
        console.log(`✅ Created new role group with UUID: ${role_group_uuid}`);
      }
    } else {
      const maxIdResult = await pool.query(
        'SELECT MAX(role_group_unique_id) as max_id FROM latest_role_group'
      );
      const nextUniqueId = (maxIdResult.rows[0].max_id || 0) + 1;

      const createResult = await pool.query(
        `INSERT INTO latest_role_group 
         (role_group, status, role_group_unique_id, created_by_uuid, create_ts, insert_ts)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [role_group, status, nextUniqueId, req.body.created_by_uuid || null, new Date(), new Date()]
      );
      roleGroupResult = createResult.rows[0];
      console.log(
        `✅ Created new role group with generated UUID: ${roleGroupResult.role_group_uuid}`
      );
    }

    const response = {
      message: isUpdate
        ? "Role group updated successfully"
        : "Role group created successfully",
      data: {
        role_group_id: roleGroupResult.role_group_id,
        role_group_unique_id: roleGroupResult.role_group_unique_id,
        role_group_uuid: roleGroupResult.role_group_uuid,
        role_group: roleGroupResult.role_group,
        status: roleGroupResult.status,
        created_by_uuid: roleGroupResult.created_by_uuid,
        create_ts: roleGroupResult.create_ts,
        insert_ts: roleGroupResult.insert_ts,
      },
    };

    console.log(
      `✅ Role group ${isUpdate ? "updated" : "created"} successfully`
    );
    res.json(response);
  } catch (error) {
    console.error("❌ Error upserting role group:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.get("/departments/get-count", async (req, res) => {
  try {
    console.log("📊 Getting departments count");
    
    const pool = getPool();
    const count = await pool.query(
      `SELECT COUNT(*) as total FROM departments WHERE status = 'ACTIVE'`
    );
    
    const totalCount = parseInt(count.rows[0].total, 10);
    
    res.json({
      success: true,
      data: {
        total: totalCount
      }
    });
  } catch (error) {
    console.error("❌ Error getting departments count:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Error fetching departments count"
      }
    });
  }
});

router.get("/departments/get-departments", async (req, res) => {
  try {
    console.log("📊 Getting all departments with user counts");
    
    const pool = getPool();
    const departments = await pool.query(`
      SELECT 
        d.department_id,
        d.department_name,
        d.status,
        d.create_ts,
        COALESCE(COUNT(u.user_fact_id), 0)::int as user_count
      FROM departments d
      LEFT JOIN users u ON u.department = d.department_name AND u.status = 'ACTIVE'
      WHERE d.status = 'ACTIVE'
      GROUP BY d.department_id, d.department_name, d.status, d.create_ts
      ORDER BY d.department_name ASC
    `);
    
    console.log("📊 Departments with counts:", departments.rows);
    
    res.json({
      success: true,
      data: departments.rows
    });
  } catch (error) {
    console.error("❌ Error getting departments:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Error fetching departments"
      }
    });
  }
});

router.get("/roles/get-count", async (req, res) => {
  try {
    console.log("📊 Getting user roles count");
    
    const pool = getPool();
    const count = await pool.query(`
      SELECT COUNT(DISTINCT role_group) as total
      FROM latest_role_group
      WHERE status = 'ACTIVE'
    `);
    
    const totalCount = parseInt(count.rows[0].total, 10);
    
    res.json({
      success: true,
      data: {
        total: totalCount
      }
    });
  } catch (error) {
    console.error("❌ Error getting roles count:", error);
    res.status(500).json({
      success: false,
      data: null,
      error: {
        code: "INTERNAL_ERROR",
        message: "Error fetching roles count"
      }
    });
  }
});

module.exports = router;
