import { useAuthContext } from './use-auth-context';

export function useLoggedInUserInfo() {
  const { userInfo } = useAuthContext();
  return userInfo;
}
