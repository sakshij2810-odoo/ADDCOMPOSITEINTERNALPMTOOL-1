export const connectRedis = async () => {
  console.log("⚠️ Redis connection not configured - skipping");
  return Promise.resolve();
};
