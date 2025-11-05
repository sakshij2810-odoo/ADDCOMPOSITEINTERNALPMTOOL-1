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

router.get("/get-record-counts", async (req, res) => {
  console.log("📊 [GENERAL] Get record counts request received");
  console.log("📊 [GENERAL] Query params:", req.query);

  try {
    const pool = getPool();
    const { 
      table_name, 
      duration_type = 'ALL_TIMES', 
      from_date, 
      to_date 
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

    const recordStatusFilter = table_name === 'task_module_wise' 
      ? `AND status = 'ACTIVE'` 
      : `AND status != 'DELETED'`;

    const query = `
      SELECT 
        ${config.statusColumn} as status,
        COUNT(*)::integer as count
      FROM ${config.tableName}
      WHERE 1=1
        ${recordStatusFilter}
        ${dateFilter}
      GROUP BY ${config.statusColumn}
      ORDER BY ${config.statusColumn}
    `;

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
    const prisma = getDatabaseClient();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const totalCount = await prisma.companyInformation.count();

    const companyInfo = await prisma.companyInformation.findMany({
      orderBy: { created_at: "desc" },
      skip: offset,
      take: limit,
    });

    const transformedData = companyInfo.map((info, index) => ({
      company_information_id: info.id,
      company_information_unique_id: info.id,
      company_uuid: `company-${info.id}-${Date.now()}`,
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
    const prisma = getDatabaseClient();
    const companyInfo = await prisma.companyInformation.findFirst({
      orderBy: { created_at: "desc" },
    });

    console.log("🏢 Company info from database:", companyInfo ? "Found" : "Not found");
    console.log("🏢 Company info data:", companyInfo);

    if (!companyInfo) {
      console.log("📋 No company information in database, returning default data");
      const defaultCompanyInfo = {
        id: 3,
        company_name: "Nova World Immigration Services Incorporated",
        preview_logo: "https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png",
        preview_fav_icon: "https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png",
        company_title: "Leading Immigration Services",
        company_description: "Professional immigration consulting services",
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
    const prisma = getDatabaseClient();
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

    let companyInfo = await prisma.companyInformation.findFirst();

    if (companyInfo) {
      const updateData = {
        company_name,
        updated_at: new Date(),
      };

      if (company_title !== undefined)
        updateData.company_title = company_title;
      if (company_description !== undefined)
        updateData.company_description = company_description;
      if (preview_logo !== undefined)
        updateData.preview_logo = preview_logo === "" ? null : preview_logo;
      if (preview_fav_icon !== undefined)
        updateData.preview_fav_icon =
          preview_fav_icon === "" ? null : preview_fav_icon;
      if (adsense_header_code !== undefined)
        updateData.adsense_header_code = adsense_header_code;

      companyInfo = await prisma.companyInformation.update({
        where: { id: companyInfo.id },
        data: updateData,
      });
      console.log(
        `✅ Updated company information: ${companyInfo.company_name}`
      );
    } else {
      const createData = {
        company_name,
        created_at: new Date(),
        updated_at: new Date(),
      };

      if (company_title !== undefined)
        createData.company_title = company_title;
      if (company_description !== undefined)
        createData.company_description = company_description;
      if (preview_logo !== undefined)
        createData.preview_logo = preview_logo === "" ? null : preview_logo;
      if (preview_fav_icon !== undefined)
        createData.preview_fav_icon =
          preview_fav_icon === "" ? null : preview_fav_icon;
      if (adsense_header_code !== undefined)
        createData.adsense_header_code = adsense_header_code;

      companyInfo = await prisma.companyInformation.create({
        data: createData,
      });
      console.log(
        `✅ Created new company information: ${companyInfo.company_name}`
      );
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
    const prisma = getDatabaseClient();
    const {
      company_name,
      company_title,
      company_description,
      preview_logo,
      preview_fav_icon,
      adsense_header_code,
    } = req.body;

    let companyInfo = await prisma.companyInformation.findFirst();

    if (companyInfo) {
      companyInfo = await prisma.companyInformation.update({
        where: { id: companyInfo.id },
        data: {
          company_name,
          company_title,
          company_description,
          preview_logo,
          preview_fav_icon,
          adsense_header_code,
          updated_at: new Date(),
        },
      });
    } else {
      companyInfo = await prisma.companyInformation.create({
        data: {
          company_name,
          company_title,
          company_description,
          preview_logo,
          preview_fav_icon,
          adsense_header_code,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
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
    const prisma = getDatabaseClient();
    const { status, pageNo = 1, itemPerPage = 10 } = req.query;

    const whereClause = status ? { status } : {};

    const [branches, totalCount] = await Promise.all([
      prisma.branchOffices.findMany({
        where: whereClause,
        skip: (parseInt(pageNo) - 1) * parseInt(itemPerPage),
        take: parseInt(itemPerPage),
        orderBy: { create_ts: "desc" },
      }),
      prisma.branchOffices.count({ where: whereClause }),
    ]);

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
    const prisma = getDatabaseClient();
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

    const newBranch = await prisma.branchOffices.create({
      data: {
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
        status,
        created_by_uuid: req.headers["auth-token"]
          ? JSON.parse(
              Buffer.from(
                req.headers["auth-token"].split(".")[1],
                "base64"
              ).toString()
            ).userId
          : null,
        created_by_name: "System",
        create_ts: new Date(),
        insert_ts: new Date(),
      },
    });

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
    const prisma = getDatabaseClient();
    const { branchUuid } = req.params;
    const updateData = req.body;

    const updatedBranch = await prisma.branchOffices.update({
      where: { branch_uuid: branchUuid },
      data: {
        ...updateData,
        modified_by_uuid: req.headers["auth-token"]
          ? JSON.parse(
              Buffer.from(
                req.headers["auth-token"].split(".")[1],
                "base64"
              ).toString()
            ).userId
          : null,
        modified_by_name: "System",
        insert_ts: new Date(),
      },
    });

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
    const prisma = getDatabaseClient();
    const { branchUuid } = req.params;

    await prisma.branchOffices.delete({
      where: { branch_uuid: branchUuid },
    });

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
    const prisma = getDatabaseClient();
    const {
      status,
      role_value,
      department,
      branch_name,
      pageNo = 1,
      itemPerPage = 10,
    } = req.query;

    const whereClause = {};
    if (status) whereClause.status = status;
    if (role_value) whereClause.role_value = role_value;
    if (department) whereClause.department = department;
    if (branch_name) whereClause.branch_name = branch_name;

    const [users, totalCount] = await Promise.all([
      prisma.users.findMany({
        where: whereClause,
        skip: (parseInt(pageNo) - 1) * parseInt(itemPerPage),
        take: parseInt(itemPerPage),
        orderBy: { create_ts: "desc" },
      }),
      prisma.users.count({ where: whereClause }),
    ]);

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
    const prisma = getDatabaseClient();
    const { category } = req.query;

    const whereClause = category ? { category } : {};

    const settings = await prisma.securitySettings.findMany({
      where: whereClause,
      orderBy: { category: "asc" },
    });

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
    const prisma = getDatabaseClient();
    const { settings } = req.body;

    const updatePromises = settings.map(async (setting) => {
      return prisma.securitySettings.upsert({
        where: { setting_name: setting.setting_name },
        update: {
          setting_value: setting.setting_value,
          modified_by_uuid: req.headers["auth-token"]
            ? JSON.parse(
                Buffer.from(
                  req.headers["auth-token"].split(".")[1],
                  "base64"
                ).toString()
              ).userId
            : null,
          modified_by_name: "System",
          insert_ts: new Date(),
        },
        create: {
          setting_name: setting.setting_name,
          setting_value: setting.setting_value,
          setting_type: setting.setting_type || "TEXT",
          category: setting.category || "AUTHENTICATION",
          description: setting.description,
          is_encrypted: setting.is_encrypted || true,
          status: "ACTIVE",
          created_by_uuid: req.headers["auth-token"]
            ? JSON.parse(
                Buffer.from(
                  req.headers["auth-token"].split(".")[1],
                  "base64"
                ).toString()
              ).userId
            : null,
          created_by_name: "System",
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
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
    const prisma = getDatabaseClient();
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

    const role = await prisma.roles.findUnique({
      where: {
        role_uuid: role_uuid,
        status: "ACTIVE",
      },
      select: {
        role_name: true,
        role_group: true,
        status: true,
      },
    });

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

    const roleModules = await prisma.roleModule.findMany({
      where: {
        role_uuid: role_uuid,
        status: "ACTIVE",
      },
      select: {
        role_module_uuid: true,
        module_uuid: true,
        module_name: true,
        submodule_name: true,
        table_name: true,
        map_column_user_uuid: true,
        column_relation_options: true,
        role_uuid: true,
        show_module: true,
        view_access: true,
        edit_access: true,
        send_sms: true,
        send_mail: true,
        send_whatsapp: true,
        send_call: true,
        filter_values: true,
        status: true,
      },
      orderBy: { module_name: "asc" },
    });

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
    const prisma = getDatabaseClient();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const totalCount = await prisma.roles.count({
      where: { status: "ACTIVE" },
    });

    const roles = await prisma.roles.findMany({
      where: { status: "ACTIVE" },
      orderBy: { role_name: "asc" },
      skip: offset,
      take: limit,
      select: {
        role_id: true,
        role_uuid: true,
        role_name: true,
        role_value: true,
        role_group: true,
        status: true,
        created_by_uuid: true,
        created_by_name: true,
        modified_by_uuid: true,
        modified_by_name: true,
        create_ts: true,
        insert_ts: true,
      },
    });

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
    const prisma = getDatabaseClient();
    const { pageNo = 1, itemPerPage = 10 } = req.query;
    const page = parseInt(pageNo, 10);
    const limit = parseInt(itemPerPage, 10);
    const offset = (page - 1) * limit;

    const totalCount = await prisma.roleGroups.count({
      where: { status: "ACTIVE" },
    });

    const roleGroups = await prisma.roleGroups.findMany({
      where: { status: "ACTIVE" },
      orderBy: { role_group: "asc" },
      skip: offset,
      take: limit,
      select: {
        role_group_id: true,
        role_group_unique_id: true,
        role_group_uuid: true,
        role_group: true,
        status: true,
        created_by_uuid: true,
        create_ts: true,
        insert_ts: true,
      },
    });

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
    const prisma = getDatabaseClient();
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
      const existingRoleGroup = await prisma.roleGroups.findUnique({
        where: { role_group_uuid: role_group_uuid },
      });

      if (existingRoleGroup) {
        roleGroupResult = await prisma.roleGroups.update({
          where: { role_group_uuid: role_group_uuid },
          data: {
            role_group: role_group,
            status: status,
            insert_ts: new Date(),
          },
        });
        isUpdate = true;
        console.log(`✅ Updated role group: ${role_group_uuid}`);
      } else {
        const maxUniqueId = await prisma.roleGroups.findFirst({
          orderBy: { role_group_unique_id: "desc" },
          select: { role_group_unique_id: true },
        });
        const nextUniqueId = (maxUniqueId?.role_group_unique_id || 0) + 1;

        roleGroupResult = await prisma.roleGroups.create({
          data: {
            role_group_uuid: role_group_uuid,
            role_group: role_group,
            status: status,
            role_group_unique_id: nextUniqueId,
            created_by_uuid: req.body.created_by_uuid || null,
            create_ts: new Date(),
            insert_ts: new Date(),
          },
        });
        console.log(`✅ Created new role group with UUID: ${role_group_uuid}`);
      }
    } else {
      const maxUniqueId = await prisma.roleGroups.findFirst({
        orderBy: { role_group_unique_id: "desc" },
        select: { role_group_unique_id: true },
      });
      const nextUniqueId = (maxUniqueId?.role_group_unique_id || 0) + 1;

      roleGroupResult = await prisma.roleGroups.create({
        data: {
          role_group: role_group,
          status: status,
          role_group_unique_id: nextUniqueId,
          created_by_uuid: req.body.created_by_uuid || null,
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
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
    
    const prisma = getDatabaseClient();
    const count = await prisma.$queryRaw`
      SELECT COUNT(*) as total
      FROM departments
      WHERE status = 'ACTIVE'
    `;
    
    const totalCount = parseInt(count[0].total);
    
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
    
    const prisma = getDatabaseClient();
    const departments = await prisma.$queryRaw`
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
    `;
    
    console.log("📊 Departments with counts:", departments);
    
    res.json({
      success: true,
      data: departments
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
    
    const prisma = getDatabaseClient();
    const count = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT role_group) as total
      FROM latest_role_group
      WHERE status = 'ACTIVE'
    `;
    
    const totalCount = parseInt(count[0].total);
    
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
