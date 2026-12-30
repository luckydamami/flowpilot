import axiosInstance from "./axiosInstance.js";
import { API_ENDPOINTS } from "./endpoints.js";

// Register user
export const registerApi = async (data) => {
  const response = await axiosInstance.post(API_ENDPOINTS.AUTH.REGISTER, data);

  return response.data;
};

// Login user
export const loginApi = async (data) => {
  const response = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGIN, data);

  return response.data;
};

// Logout user
export const logoutApi = async () => {
  const response = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT);

  return response.data;
};

// Get authenticated user
export const getMeApi = async () => {
  const response = await axiosInstance.get(API_ENDPOINTS.AUTH.ME, {
    timeout: 60_000,
  });

  return response.data;
};
// Forgot Password
export const forgotPasswordApi = async (data) => {
  const response = await axiosInstance.post(
    API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
    data,
  );

  return response.data;
};

// Reset Password
export const resetPasswordApi = async (data) => {
  const response = await axiosInstance.post(
    API_ENDPOINTS.AUTH.RESET_PASSWORD,
    data,
  );

  return response.data;
};

// Verify Email
export const verifyEmailApi = async (token) => {
  const response = await axiosInstance.post(API_ENDPOINTS.AUTH.VERIFY_EMAIL, {
    token,
  });

  return response.data;
};

// Resend Verification Email
export const resendVerificationApi = async (email) => {
  const response = await axiosInstance.post(
    API_ENDPOINTS.AUTH.RESEND_VERIFICATION,
    { email },
  );

  return response.data;
};
