import { Navigate, useLocation } from "react-router-dom";
import RootLayout from "layouts/RootLayout";
import { isAuthenticated } from "services/authStorage";
import { useAuthUser } from "hooks/useAuthUser";

const ProtectedRootLayout = () => {
  const location = useLocation();
  // Subscribe to auth changes so this layout re-renders on login/logout/401.
  useAuthUser();

  if (!isAuthenticated()) {
    return (
      <Navigate to="/auth/sign-in" replace state={{ from: location }} />
    );
  }

  return <RootLayout />;
};

export default ProtectedRootLayout;
