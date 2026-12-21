import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import toast from "react-hot-toast";
import type { RefreshResponse } from "../types/auth";

export const BASE_URL =
    import.meta.env.VITE_API_URL?.trim() ||
    "https://questify-backend.goit.global";

export const AUTH_STORAGE_KEYS = {
    accessToken: "accessToken",
    refreshToken: "refreshToken",
    sid: "sid",
    user: "user",
} as const;

const AUTH_ENDPOINTS = [
    "/auth/login",
    "/auth/register",
    "/auth/refresh",
    "/auth/logout",
];

const SESSION_EXPIRED_TOAST_ID = "session-expired";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
    _retry?: boolean;
};

let refreshPromise: Promise<string> | null = null;
let unauthorizedHandler: (() => void) | null = null;
let tokenRefreshedHandler: ((token: string) => void) | null = null;

export const api = axios.create({
    baseURL: BASE_URL,
});

// Separate client without response interceptors so /auth/refresh never recurses
// or mutates the global Authorization header with the refresh token.
const refreshClient = axios.create({
    baseURL: BASE_URL,
});

export const setAuthHeader = (token: string | null) => {
    if (token) {
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
};

export const setAuthHandlers = (handlers: {
    onUnauthorized: (() => void) | null;
    onTokenRefreshed: ((token: string) => void) | null;
}) => {
    unauthorizedHandler = handlers.onUnauthorized;
    tokenRefreshedHandler = handlers.onTokenRefreshed;
};

export const clearAuthStorage = () => {
    localStorage.removeItem(AUTH_STORAGE_KEYS.accessToken);
    localStorage.removeItem(AUTH_STORAGE_KEYS.refreshToken);
    localStorage.removeItem(AUTH_STORAGE_KEYS.sid);
    localStorage.removeItem(AUTH_STORAGE_KEYS.user);
};

export const isTokenExpired = (token: string, skewSeconds = 30): boolean => {
    const parts = token.split(".");
    if (parts.length !== 3) {
        return false;
    }

    try {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(
            base64.length + ((4 - (base64.length % 4)) % 4),
            "="
        );
        const payload: unknown = JSON.parse(atob(padded));

        if (
            typeof payload !== "object" ||
            payload === null ||
            !("exp" in payload) ||
            typeof payload.exp !== "number"
        ) {
            return false;
        }

        return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
    } catch {
        return false;
    }
};

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message || fallback;
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
};

const isAuthEndpoint = (url?: string): boolean => {
    if (!url) {
        return false;
    }

    return AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
};

const setRequestAuthHeader = (
    config: RetryableRequestConfig,
    token: string
) => {
    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${token}`);
    config.headers = headers;
};

const expireSession = (showToast: boolean) => {
    clearAuthStorage();
    setAuthHeader(null);
    unauthorizedHandler?.();

    if (showToast) {
        toast.error("Сессия истекла. Пожалуйста, войдите снова.", {
            id: SESSION_EXPIRED_TOAST_ID,
        });
    }
};

const refreshAccessToken = async (): Promise<string> => {
    const refreshToken = localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken);
    const sid = localStorage.getItem(AUTH_STORAGE_KEYS.sid);

    if (!refreshToken || !sid) {
        expireSession(false);
        throw new Error("Missing refresh credentials");
    }

    if (isTokenExpired(refreshToken, 0)) {
        expireSession(true);
        throw new Error("Refresh token expired");
    }

    try {
        const { data } = await refreshClient.post<RefreshResponse>(
            "/auth/refresh",
            { sid },
            {
                headers: {
                    Authorization: `Bearer ${refreshToken}`,
                },
            }
        );

        localStorage.setItem(AUTH_STORAGE_KEYS.accessToken, data.newAccessToken);
        localStorage.setItem(
            AUTH_STORAGE_KEYS.refreshToken,
            data.newRefreshToken
        );
        localStorage.setItem(AUTH_STORAGE_KEYS.sid, data.newSid);

        setAuthHeader(data.newAccessToken);
        tokenRefreshedHandler?.(data.newAccessToken);

        return data.newAccessToken;
    } catch (refreshError) {
        expireSession(true);
        throw refreshError;
    }
};

const getOrStartRefresh = (): Promise<string> => {
    if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
};

const getHeaderToken = (value: unknown): string | null => {
    if (typeof value !== "string" || !value.startsWith("Bearer ")) {
        return null;
    }

    return value.slice("Bearer ".length).trim() || null;
};

api.interceptors.request.use(async (config) => {
    if (isAuthEndpoint(config.url)) {
        return config;
    }

    const activeToken =
        getHeaderToken(AxiosHeaders.from(config.headers).get("Authorization")) ||
        getHeaderToken(api.defaults.headers.common.Authorization) ||
        localStorage.getItem(AUTH_STORAGE_KEYS.accessToken);

    if (!activeToken || !isTokenExpired(activeToken)) {
        return config;
    }

    const refreshToken = localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken);
    const sid = localStorage.getItem(AUTH_STORAGE_KEYS.sid);

    if (!refreshToken || !sid) {
        return config;
    }

    const newAccessToken = await getOrStartRefresh();
    setRequestAuthHeader(config as RetryableRequestConfig, newAccessToken);
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
        if (!axios.isAxiosError(error)) {
            return Promise.reject(error);
        }

        const originalRequest = error.config as
            | RetryableRequestConfig
            | undefined;

        if (!error.response) {
            toast.error(
                "Ошибка соединения с сервером. Пожалуйста, проверьте ваше интернет-соединение.",
                { id: "network-error" }
            );
            return Promise.reject(error);
        }

        if (
            error.response.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            isAuthEndpoint(originalRequest.url)
        ) {
            return Promise.reject(error);
        }

        const hasRefreshCredentials =
            Boolean(localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken)) &&
            Boolean(localStorage.getItem(AUTH_STORAGE_KEYS.sid));

        if (!hasRefreshCredentials) {
            expireSession(false);
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const newAccessToken = await getOrStartRefresh();
            setRequestAuthHeader(originalRequest, newAccessToken);
            return api(originalRequest);
        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);
