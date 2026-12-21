import React, {
    useState,
    useEffect,
    useCallback,
    type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
    AUTH_STORAGE_KEYS,
    clearAuthStorage,
    isTokenExpired,
    setAuthHandlers,
    setAuthHeader,
} from "../api/api";
import type { UserData, LoginResponse } from "../types/auth";
import { AuthContext } from "./AuthContext";

interface InitialAuthState {
    isLoggedIn: boolean;
    user: UserData | null;
    token: string | null;
}

const LOGGED_OUT_STATE: InitialAuthState = {
    isLoggedIn: false,
    user: null,
    token: null,
};

const readInitialAuthState = (): InitialAuthState => {
    const storedAccessToken = localStorage.getItem(
        AUTH_STORAGE_KEYS.accessToken
    );
    const storedRefreshToken = localStorage.getItem(
        AUTH_STORAGE_KEYS.refreshToken
    );
    const storedSid = localStorage.getItem(AUTH_STORAGE_KEYS.sid);
    const storedUser = localStorage.getItem(AUTH_STORAGE_KEYS.user);

    if (!storedAccessToken || !storedUser) {
        if (storedAccessToken || storedRefreshToken || storedSid || storedUser) {
            clearAuthStorage();
        }
        return LOGGED_OUT_STATE;
    }

    const accessExpired = isTokenExpired(storedAccessToken, 0);
    const canRefresh =
        Boolean(storedRefreshToken) &&
        Boolean(storedSid) &&
        !isTokenExpired(storedRefreshToken!, 0);

    if (accessExpired && !canRefresh) {
        clearAuthStorage();
        return LOGGED_OUT_STATE;
    }

    try {
        const parsedUser = JSON.parse(storedUser) as UserData;
        if (!parsedUser?.email || !parsedUser?.id) {
            clearAuthStorage();
            return LOGGED_OUT_STATE;
        }

        // Sync Authorization header before child queries run on first render.
        setAuthHeader(storedAccessToken);
        return {
            isLoggedIn: true,
            user: parsedUser,
            token: storedAccessToken,
        };
    } catch {
        clearAuthStorage();
        return LOGGED_OUT_STATE;
    }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
    children,
}) => {
    const queryClient = useQueryClient();
    const [authState, setAuthState] =
        useState<InitialAuthState>(readInitialAuthState);

    const handleLogout = useCallback(() => {
        clearAuthStorage();
        setAuthHeader(null);
        queryClient.clear();
        setAuthState(LOGGED_OUT_STATE);
    }, [queryClient]);

    const handleTokenRefreshed = useCallback((newToken: string) => {
        setAuthState((prev) => ({
            ...prev,
            token: newToken,
        }));
    }, []);

    useEffect(() => {
        setAuthHandlers({
            onUnauthorized: handleLogout,
            onTokenRefreshed: handleTokenRefreshed,
        });

        return () => {
            setAuthHandlers({
                onUnauthorized: null,
                onTokenRefreshed: null,
            });
        };
    }, [handleLogout, handleTokenRefreshed]);

    const handleLogin = useCallback((loginData: LoginResponse) => {
        localStorage.setItem(
            AUTH_STORAGE_KEYS.accessToken,
            loginData.accessToken
        );
        localStorage.setItem(
            AUTH_STORAGE_KEYS.refreshToken,
            loginData.refreshToken
        );
        localStorage.setItem(AUTH_STORAGE_KEYS.sid, loginData.sid);
        localStorage.setItem(
            AUTH_STORAGE_KEYS.user,
            JSON.stringify(loginData.userData)
        );

        setAuthHeader(loginData.accessToken);
        setAuthState({
            isLoggedIn: true,
            user: loginData.userData,
            token: loginData.accessToken,
        });
    }, []);

    return (
        <AuthContext.Provider
            value={{
                isLoggedIn: authState.isLoggedIn,
                user: authState.user,
                token: authState.token,
                login: handleLogin,
                logout: handleLogout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
