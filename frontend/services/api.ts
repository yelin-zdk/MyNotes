const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Token management
export const getToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

export const setToken = (token: string): void => {
  localStorage.setItem('auth_token', token);
};

export const removeToken = (): void => {
  localStorage.removeItem('auth_token');
};

// HTTP request helper
const request = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

// Public request helper (no authentication required)
const publicRequest = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('Public API request error:', error);
    throw error;
  }
};

// Auth API
export const authAPI = {
  register: async (username: string, email: string, password: string) => {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    if (data.token) {
      setToken(data.token);
    }
    return data;
  },

  login: async (email: string, password: string) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      setToken(data.token);
    }
    return data;
  },

  logout: async () => {
    await request('/auth/logout', { method: 'POST' });
    removeToken();
  },

  getCurrentUser: async () => {
    return await request('/auth/me');
  },
};

// Users API
export const usersAPI = {
  getProfile: async (id?: number) => {
    const endpoint = id ? `/users/profile/${id}` : '/users/profile';
    return await request(endpoint);
  },

  updateProfile: async (data: { username?: string; bio?: string; avatar?: string }) => {
    return await request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updatePassword: async (currentPassword: string, newPassword: string) => {
    return await request('/users/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/users/avatar`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    return data;
  },

  getAllUsers: async (params?: { page?: number; limit?: number; role?: string; status?: string }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return await request(`/users?${queryString}`);
  },

  updateUserRole: async (id: number, role: string) => {
    return await request(`/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },

  updateUserProfile: async (id: number, data: { username?: string; bio?: string; avatar?: string; email?: string; status?: string }) => {
    return await request(`/users/${id}/profile`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteUser: async (id: number) => {
    return await request(`/users/${id}`, { method: 'DELETE' });
  },
};

// Notes API
export const notesAPI = {
  getAllNotes: async (params?: {
    page?: number;
    limit?: number;
    categoryId?: number;
    status?: string;
    search?: string;
    visibility?: string;
  }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return await request(`/notes?${queryString}`);
  },

  getNoteById: async (id: number) => {
    return await request(`/notes/${id}`);
  },

  createNote: async (data: {
    title: string;
    content: string;
    excerpt?: string;
    categoryId: number;
    status?: string;
    visibility?: string;
    tags?: string[];
    coverImage?: string;
  }) => {
    return await request('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateNote: async (id: number, data: {
    title?: string;
    content?: string;
    excerpt?: string;
    categoryId?: number;
    status?: string;
    visibility?: string;
    tags?: string[];
    coverImage?: string;
  }) => {
    return await request(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteNote: async (id: number) => {
    return await request(`/notes/${id}`, { method: 'DELETE' });
  },

  likeNote: async (id: number) => {
    return await request(`/notes/${id}/like`, { method: 'POST' });
  },
};

// Categories API
export const categoriesAPI = {
  getAllCategories: async (includeHidden?: boolean, type?: 'note' | 'collection') => {
    const params = new URLSearchParams();
    if (includeHidden) params.append('includeHidden', 'true');
    if (type) params.append('type', type);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await request(`/categories${queryString}`);
  },

  getCategoryById: async (id: number) => {
    return await request(`/categories/${id}`);
  },

  createCategory: async (data: {
    name: string;
    slug: string;
    description?: string;
    parentId?: number | null;
    visibility?: string;
    type?: 'note' | 'collection';
    icon?: string;
    color?: string;
  }) => {
    return await request('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCategory: async (id: number, data: {
    name?: string;
    slug?: string;
    description?: string;
    parentId?: number | null;
    visibility?: string;
    type?: 'note' | 'collection';
    sortOrder?: number;
    icon?: string;
    color?: string;
  }) => {
    return await request(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteCategory: async (id: number) => {
    return await request(`/categories/${id}`, { method: 'DELETE' });
  },
};

// Collections API
export const collectionsAPI = {
  getAllCollections: async (params?: { page?: number; limit?: number; userId?: number }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return await request(`/collections?${queryString}`);
  },

  getCollectionById: async (id: number) => {
    return await request(`/collections/${id}`);
  },

  createCollection: async (data: {
    name: string;
    description?: string;
    isPublic?: boolean;
    icon?: string;
    color?: string;
    categoryId?: number;
    status?: string;
    visibility?: string;
  }) => {
    return await request('/collections', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCollection: async (id: number, data: {
    name?: string;
    description?: string;
    isPublic?: boolean;
    icon?: string;
    color?: string;
    categoryId?: number;
    status?: string;
    visibility?: string;
  }) => {
    return await request(`/collections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteCollection: async (id: number) => {
    return await request(`/collections/${id}`, { method: 'DELETE' });
  },

  addNoteToCollection: async (collectionId: number, noteId: number) => {
    return await request(`/collections/${collectionId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ noteId }),
    });
  },

  removeNoteFromCollection: async (collectionId: number, noteId: number) => {
    return await request(`/collections/${collectionId}/notes/${noteId}`, {
      method: 'DELETE',
    });
  },
};

// Messages API
export const messagesAPI = {
  getMessages: async (params?: { page?: number; limit?: number; type?: string }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return await request(`/messages?${queryString}`);
  },

  getUnreadCount: async () => {
    return await request('/messages/unread-count');
  },

  sendMessage: async (receiverId: number, content: string, type?: string) => {
    return await request('/messages', {
      method: 'POST',
      body: JSON.stringify({ receiverId, content, type }),
    });
  },

  markAsRead: async (id: number) => {
    return await request(`/messages/${id}/read`, { method: 'PUT' });
  },

  deleteMessage: async (id: number) => {
    return await request(`/messages/${id}`, { method: 'DELETE' });
  },

  sendContactMessage: async (name: string, email: string, content: string) => {
    return await request('/messages/contact', {
      method: 'POST',
      body: JSON.stringify({ name, email, content }),
    });
  },

  getContactMessages: async (params?: { page?: number; limit?: number }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return await request(`/messages/contact?${queryString}`);
  },

  markContactMessageAsRead: async (id: string) => {
    return await request(`/messages/contact/${id}/read`, { method: 'PUT' });
  },

  deleteContactMessage: async (id: string) => {
    return await request(`/messages/contact/${id}`, { method: 'DELETE' });
  },
};

// Attachments API
export const attachmentsAPI = {
  uploadAttachment: async (noteId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('noteId', noteId.toString());

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/attachments`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    return data;
  },

  getNoteAttachments: async (noteId: number) => {
    return await request(`/attachments/note/${noteId}`);
  },

  deleteAttachment: async (id: number) => {
    return await request(`/attachments/${id}`, { method: 'DELETE' });
  },
};

// Collection Attachments API
export const collectionAttachmentsAPI = {
  uploadAttachment: async (collectionId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('collectionId', collectionId.toString());

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/collection-attachments`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    return data;
  },

  getCollectionAttachments: async (collectionId: number) => {
    return await request(`/collection-attachments/collection/${collectionId}`);
  },

  deleteAttachment: async (id: number) => {
    return await request(`/collection-attachments/${id}`, { method: 'DELETE' });
  },
};

// Site Info API
export const siteInfoAPI = {
  getSiteInfo: async () => {
    return await request('/site-info');
  },

  updateSiteInfo: async (data: {
    siteName?: string;
    siteDescription?: string;
    logo?: string;
    favicon?: string;
    contactEmail?: string;
    socialLinks?: any;
    footerText?: string;
  }) => {
    return await request('/site-info', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// System Config API
export const systemConfigAPI = {
  getAllConfigs: async () => {
    return await request('/system-config');
  },

  getConfigByKey: async (key: string) => {
    // guestProfile should be publicly accessible (no auth required)
    if (key === 'guestProfile') {
      return await publicRequest(`/system-config/${key}`);
    }
    return await request(`/system-config/${key}`);
  },

  setConfig: async (data: {
    configKey: string;
    configValue: string;
    description?: string;
    type?: string;
  }) => {
    return await request('/system-config', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteConfig: async (key: string) => {
    return await request(`/system-config/${key}`, { method: 'DELETE' });
  },
};
