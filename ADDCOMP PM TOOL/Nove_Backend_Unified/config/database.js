// Prisma disabled due to workspace path incompatibility
// Use pgPool.js or queryHelper.js for all database access

module.exports = {
  // Temporary guard - returns warning instead of throwing
  // This prevents hard crashes for unrefactored endpoints
  getDatabaseClient: () => {
    console.warn('⚠️ getDatabaseClient() called - Prisma disabled, endpoint needs pg Pool refactoring');
    return null; // Return null instead of throwing
  },
  closeDatabaseConnection: async () => {
    console.log("⚠️ Prisma not in use - database managed by pg Pool");
  },
};
