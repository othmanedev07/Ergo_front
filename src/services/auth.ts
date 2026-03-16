import api from "./api";
import {
  clearAuthSession,
  setAuthSession,
  type LoginResponse,
} from "./authStorage";

type MessageResponse = { message?: string };

export const login = async (params: {
  email: string;
  password: string;
}): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>("/api/login", params);
  setAuthSession(response.data);
  return response.data;
};

export const forgotPassword = async (email: string): Promise<string> => {
  const response = await api.post<MessageResponse>("/api/forgot-password", {
    email,
  });
  return response.data.message || "Email envoyé";
};

export const logout = (): void => {
  clearAuthSession();
};
