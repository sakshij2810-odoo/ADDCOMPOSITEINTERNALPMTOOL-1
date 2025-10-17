import { useAuthContext } from './use-auth-context';

export function useLoggedInUserInfo() {
  const { user } = useAuthContext();
  return user;
}
