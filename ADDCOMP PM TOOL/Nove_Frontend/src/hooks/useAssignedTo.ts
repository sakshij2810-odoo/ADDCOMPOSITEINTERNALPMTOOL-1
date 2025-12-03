import { useAuthContext } from "../auth/hooks";

export const useCurrentUserId = () => {
  const { user } = useAuthContext();
  return user?.user_uuid || '';
};
