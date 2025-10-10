-- Employee Import Relationship Validation Query
-- Run this after importing employees to verify manager/coach relationships are correct
-- All rows should show "✅ CORRECT" in the relationship_status column

-- Validate Manager Relationships
SELECT 
  e.full_name AS employee,
  e.manager_name,
  e.manager_uuid AS employee_manager_uuid,
  m.user_uuid AS actual_manager_uuid,
  CASE 
    WHEN e.manager_uuid = m.user_uuid THEN '✅ CORRECT'
    WHEN e.manager_uuid IS NULL THEN '⚪ NO MANAGER'
    ELSE '❌ BROKEN'
  END AS relationship_status
FROM users e
LEFT JOIN users m ON e.manager_name = m.full_name
WHERE e.company = 'Addcomposites Oy' 
ORDER BY e.full_name;

-- Validate Coach Relationships
SELECT 
  e.full_name AS employee,
  e.coach_name,
  e.coach_uuid AS employee_coach_uuid,
  c.user_uuid AS actual_coach_uuid,
  CASE 
    WHEN e.coach_uuid = c.user_uuid THEN '✅ CORRECT'
    WHEN e.coach_uuid IS NULL THEN '⚪ NO COACH'
    ELSE '❌ BROKEN'
  END AS relationship_status
FROM users e
LEFT JOIN users c ON e.coach_name = c.full_name
WHERE e.company = 'Addcomposites Oy' 
ORDER BY e.full_name;

-- Summary Statistics
SELECT 
  COUNT(*) as total_employees,
  COUNT(manager_uuid) as employees_with_manager,
  COUNT(coach_uuid) as employees_with_coach
FROM users
WHERE company = 'Addcomposites Oy';
