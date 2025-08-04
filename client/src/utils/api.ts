import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';

export const useAuthenticatedFetch = () => {
  const app = useAppBridge();
  return authenticatedFetch(app);
};

export const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T> {
  pagination: {
    current: number;
    pages: number;
    total: number;
  };
}

// Common API functions
export const apiRequest = async (
  fetch: any,
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
};

// Specific API functions
export const sectionsApi = {
  getAll: (fetch: any, params: Record<string, any> = {}) => {
    const searchParams = new URLSearchParams(params);
    return apiRequest(fetch, `/sections?${searchParams}`);
  },
  
  getById: (fetch: any, id: string) => {
    return apiRequest(fetch, `/sections/${id}`);
  },
  
  create: (fetch: any, data: any) => {
    return apiRequest(fetch, '/sections', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  update: (fetch: any, id: string, data: any) => {
    return apiRequest(fetch, `/sections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  delete: (fetch: any, id: string) => {
    return apiRequest(fetch, `/sections/${id}`, {
      method: 'DELETE',
    });
  },
  
  download: (fetch: any, id: string) => {
    return apiRequest(fetch, `/sections/${id}/download`, {
      method: 'POST',
    });
  },
};

export const packagesApi = {
  getAll: (fetch: any, params: Record<string, any> = {}) => {
    const searchParams = new URLSearchParams(params);
    return apiRequest(fetch, `/packages?${searchParams}`);
  },
  
  getById: (fetch: any, id: string) => {
    return apiRequest(fetch, `/packages/${id}`);
  },
  
  create: (fetch: any, data: any) => {
    return apiRequest(fetch, '/packages', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  update: (fetch: any, id: string, data: any) => {
    return apiRequest(fetch, `/packages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  delete: (fetch: any, id: string) => {
    return apiRequest(fetch, `/packages/${id}`, {
      method: 'DELETE',
    });
  },
  
  install: (fetch: any, id: string) => {
    return apiRequest(fetch, `/packages/${id}/install`, {
      method: 'POST',
    });
  },
};

export const themesApi = {
  getAll: (fetch: any) => {
    return apiRequest(fetch, '/themes');
  },
  
  getAssets: (fetch: any, themeId: string) => {
    return apiRequest(fetch, `/themes/${themeId}/assets`);
  },
  
  installSection: (fetch: any, themeId: string, data: any) => {
    return apiRequest(fetch, `/themes/${themeId}/install-section`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export const dashboardApi = {
  getStats: (fetch: any) => {
    return apiRequest(fetch, '/dashboard/stats');
  },
  
  getActivity: (fetch: any, params: Record<string, any> = {}) => {
    const searchParams = new URLSearchParams(params);
    return apiRequest(fetch, `/dashboard/activity?${searchParams}`);
  },
  
  getInsights: (fetch: any) => {
    return apiRequest(fetch, '/dashboard/insights');
  },
};
