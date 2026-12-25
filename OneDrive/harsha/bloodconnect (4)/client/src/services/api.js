import axios from "axios";
let inMemoryToken = null;
function setAuthToken(token) {
  inMemoryToken = token;
}
function getAuthToken() {
  return inMemoryToken;
}
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  }
});
api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  config.headers["X-Requested-With"] = "XMLHttpRequest";
  return config;
});
function extractApiError(err, fallback = "Something went wrong. Please try again.") {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data?.message) return data.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
export {
  api,
  extractApiError,
  getAuthToken,
  setAuthToken
};
