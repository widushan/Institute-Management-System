import axios, { AxiosError } from 'axios';

const TOKEN_KEY = 'instivra_sanctum_token';

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = (): void => localStorage.removeItem(TOKEN_KEY);

export const api = axios.create({
    baseURL: '/api/v1',
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
        if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
            clearStoredToken();
            if (window.location.pathname !== '/login') {
                const target =
                    window.location.pathname === '/api-doc'
                        ? '/login?redirect=%2Fapi-doc'
                        : '/login';
                window.location.href = target;
            }
        }
        return Promise.reject(error);
    }
);

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
        if (data?.errors) {
            const firstKey = Object.keys(data.errors)[0];
            if (firstKey && data.errors[firstKey]?.[0]) {
                return data.errors[firstKey][0];
            }
        }
        if (data?.message) {
            return data.message;
        }
    }
    return fallback;
}
