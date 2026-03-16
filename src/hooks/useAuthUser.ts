import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "services/authStorage";

export const useAuthUser = (): AuthUser | null => {
  const [user, setUser] = useState<AuthUser | null>(() => getAuthUser());

  useEffect(() => {
    const refresh = () => setUser(getAuthUser());

    window.addEventListener("auth:changed", refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener("auth:changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return user;
};

