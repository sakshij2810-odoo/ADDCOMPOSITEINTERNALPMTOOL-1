const express = require("express");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Approval service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/get-approval-count", async (req, res) => {
  try {
    console.log("📋 [APPROVAL SERVICE] Get approval count request received");
    console.log("📋 [APPROVAL SERVICE] Query params:", req.query);

    const pool = getPool();
    const pageNo = parseInt(req.query.pageNo) || 1;
    const itemPerPage = parseInt(req.query.itemPerPage) || 10;
    const offset = (pageNo - 1) * itemPerPage;
    const { approval_count_uuid } = req.query;

    let query, params;

    if (approval_count_uuid) {
      query = `
        SELECT 
          approval_count_id,
          approval_count_uuid,
          table_name,
          link_table,
          link_column,
          approval_hierarchy,
          approval_raise_status,
          previous_status,
          next_status,
          status,
          created_by_uuid,
          created_by_name,
          modified_by_uuid,
          modified_by_name,
          create_ts,
          insert_ts
        FROM approval_count
        WHERE approval_count_uuid = $1
        ORDER BY create_ts DESC
      `;
      params = [approval_count_uuid];
    } else {
      query = `
        SELECT 
          approval_count_id,
          approval_count_uuid,
          table_name,
          link_table,
          link_column,
          approval_hierarchy,
          approval_raise_status,
          previous_status,
          next_status,
          status,
          created_by_uuid,
          created_by_name,
          modified_by_uuid,
          modified_by_name,
          create_ts,
          insert_ts
        FROM approval_count
        ORDER BY create_ts DESC
        LIMIT $1 OFFSET $2
      `;
      params = [itemPerPage, offset];
    }

    const result = await pool.query(query, params);

    let totalRecords = 0;
    if (!approval_count_uuid) {
      const countQuery = "SELECT COUNT(*) as total FROM approval_count";
      const countResult = await pool.query(countQuery);
      totalRecords = parseInt(countResult.rows[0].total);
    } else {
      totalRecords = result.rows.length;
    }

    console.log(
      `📊 [APPROVAL SERVICE] Found ${result.rows.length} approval configurations`
    );

    res.json({
      success: true,
      data: result.rows,
      totalRecords,
      pagination: {
        pageNo,
        itemPerPage,
        totalPages: Math.ceil(totalRecords / itemPerPage),
      },
    });
  } catch (error) {
    console.error("❌ [APPROVAL SERVICE] Error fetching approval count:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/insert-approval-count", async (req, res) => {
  try {
    console.log("📝 [APPROVAL SERVICE] Upsert approval count request received");
    console.log("📝 [APPROVAL SERVICE] Request body:", req.body);

    const pool = getPool();
    const {
      approval_count_uuid,
      table_name,
      link_table,
      link_column,
      approval_hierarchy,
      approval_raise_status,
      previous_status,
      next_status,
      status = "ACTIVE",
      created_by_uuid,
      created_by_name,
      modified_by_uuid,
      modified_by_name,
    } = req.body;

    if (!table_name || !approval_raise_status) {
      return res
        .status(400)
        .json(
          createApiError(
            "BAD_REQUEST",
            "table_name and approval_raise_status are required"
          )
        );
    }

    let result;

    if (approval_count_uuid) {
      const checkQuery =
        "SELECT approval_count_uuid FROM approval_count WHERE approval_count_uuid = $1";
      const checkResult = await pool.query(checkQuery, [approval_count_uuid]);

      if (checkResult.rows.length > 0) {
        const updateQuery = `
          UPDATE approval_count SET
            table_name = $2,
            link_table = $3,
            link_column = $4,
            approval_hierarchy = $5,
            approval_raise_status = $6,
            previous_status = $7,
            next_status = $8,
            status = $9,
            modified_by_uuid = $10,
            modified_by_name = $11,
            insert_ts = NOW()
          WHERE approval_count_uuid = $1
          RETURNING *
        `;
        result = await pool.query(updateQuery, [
          approval_count_uuid,
          table_name,
          link_table,
          link_column,
          approval_hierarchy || [],
          approval_raise_status,
          previous_status,
          next_status,
          status,
          modified_by_uuid,
          modified_by_name,
        ]);
        console.log("✅ [APPROVAL SERVICE] Approval configuration updated successfully");
      } else {
        const insertQuery = `
          INSERT INTO approval_count (
            approval_count_uuid, table_name, link_table, link_column,
            approval_hierarchy, approval_raise_status, previous_status, next_status,
            status, created_by_uuid, created_by_name, create_ts, insert_ts
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
          RETURNING *
        `;
        result = await pool.query(insertQuery, [
          approval_count_uuid,
          table_name,
          link_table,
          link_column,
          approval_hierarchy || [],
          approval_raise_status,
          previous_status,
          next_status,
          status,
          created_by_uuid,
          created_by_name,
        ]);
        console.log("✅ [APPROVAL SERVICE] Approval configuration created successfully");
      }
    } else {
      const insertQuery = `
        INSERT INTO approval_count (
          table_name, link_table, link_column,
          approval_hierarchy, approval_raise_status, previous_status, next_status,
          status, created_by_uuid, created_by_name, create_ts, insert_ts
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        RETURNING *
      `;
      result = await pool.query(insertQuery, [
        table_name,
        link_table,
        link_column,
        approval_hierarchy || [],
        approval_raise_status,
        previous_status,
        next_status,
        status,
        created_by_uuid,
        created_by_name,
      ]);
      console.log("✅ [APPROVAL SERVICE] Approval configuration created successfully");
    }

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [APPROVAL SERVICE] Error upserting approval count:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

module.exports = router;
