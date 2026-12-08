import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, clearStoredToken, getStoredToken, setStoredToken } from '@/lib/api';
import { ApiEnvelope, AuthUser } from '@/types';

interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<AuthUser>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        const token = getStoredToken();
        if (!token) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const res = await api.get<ApiEnvelope<{ user: AuthUser }>>('/auth/me');
            setUser(res.data.data.user);
        } catch {
            clearStoredToken();
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const login = async (email: string, password: string): Promise<AuthUser> => {
        const res = await api.post<ApiEnvelope<{ token: string; user: AuthUser }>>('/auth/login', {
            email,
            password,
            device_name: 'instivra-web-portal',
        });
        setStoredToken(res.data.data.token);
        setUser(res.data.data.user);
        return res.data.data.user;
    };

    const logout = async (): Promise<void> => {
        try {
            await api.post('/auth/logout');
        } catch {
            // ignore network errors on logout
        } finally {
            clearStoredToken();
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return ctx;
}
