import { useAuth } from "../contexts/AuthProvider/AuthProvider";

export const useCurrentUserId = () => {
  const userId = useAuth().userInfo.user.user_uuid;
  return userId;
};
