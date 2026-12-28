import axiosInstance from "./axiosInstance.js";
import { API_ENDPOINTS } from "./endpoints.js";

const { ME, AVATAR, PASSWORD } = API_ENDPOINTS.USERS;

async function readProfile(request) {
  const { data } = await request;
  const user = data?.data?.user;
  if (!data?.success || !user?._id || !user.name || !user.email ||
      typeof user.avatar !== "string") {
    throw new Error("Invalid profile response. Please try again.");
  }

  return user;
}

export const getMyProfileApi = (signal) =>
  readProfile(axiosInstance.get(ME, { signal }));

export const updateMyProfileApi = (name, signal) =>
  readProfile(axiosInstance.patch(ME, { name }, { signal }));

export const uploadAvatarApi = (file, signal) => {
  const body = new FormData();
  body.append("avatar", file);

  return readProfile(axiosInstance.put(AVATAR, body, {
    signal,
    timeout: 60_000,
    // Override the JSON default. The browser supplies the multipart boundary.
    headers: { "Content-Type": undefined },
  }));
};

export const deleteAvatarApi = (signal) =>
  readProfile(axiosInstance.delete(AVATAR, { signal }));

export async function changePasswordApi({ currentPassword, newPassword, confirmPassword }) {
  const { data } = await axiosInstance.patch(PASSWORD, {
    currentPassword,
    newPassword,
    confirmPassword,
  });
  if (!data?.success) throw new Error("Unable to change password. Please try again.");
}
