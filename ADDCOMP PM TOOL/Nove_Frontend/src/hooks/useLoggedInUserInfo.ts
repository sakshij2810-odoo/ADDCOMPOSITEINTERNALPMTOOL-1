import { useAuthContext } from "src/auth/hooks";


export const useLoggedInUserInfo = () => {
  const userInfo = useAuthContext().userInfo.user;
  return userInfo;
};
