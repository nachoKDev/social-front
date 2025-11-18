import axios from "axios";
import { AuthSession, AuthUser, getStoredSession, STORAGE_KEY } from "../state/auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080",
});

api.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

let refreshPromise: Promise<AuthSession | null> | null = null;

const persistSession = (session: AuthSession | null) => {
  if (typeof window === "undefined") return;
  if (session) {
    const serialized = JSON.stringify(session);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: serialized }));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: null }));
  }
};

const refreshSession = async (): Promise<AuthSession | null> => {
  if (refreshPromise) return refreshPromise;

  const current = getStoredSession();
  if (!current?.refresh_token) {
    persistSession(null);
    return null;
  }

  refreshPromise = api
    .post<{ data: AuthSession }>("/api/auth/refresh", { refresh_token: current.refresh_token })
    .then((response) => {
      const next = response.data.data;
      persistSession(next);
      return next;
    })
    .catch(() => {
      persistSession(null);
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest: any = error.config;
    if (axios.isAxiosError(error) && error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshed = await refreshSession();
      if (refreshed?.token) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${refreshed.token}`;
        return api(originalRequest);
      }
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export type RegisterPayload = {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

type AuthApiResponse = {
  message: string;
  code: string;
  data: AuthSession;
};

type ApiError = { message: string; code: string };

const normalizeError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    return {
      message: error.response?.data?.message ?? "Error inesperado",
      code: error.response?.data?.code ?? "UNKNOWN",
    };
  }
  return { message: "Error inesperado", code: "UNKNOWN" };
};

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthSession> {
    try {
      const { data } = await api.post<AuthApiResponse>("/api/auth/register", payload);
      return data.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async login(payload: LoginPayload): Promise<AuthSession> {
    try {
      const { data } = await api.post<AuthApiResponse>("/api/auth/login", payload);
      return data.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },
};

export type Post = {
  id: string;
  author: AuthUser;
  body: string;
  metadata?: Record<string, unknown> | null;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  created_at: string;
};

export type CreatePostPayload = { body: string; metadata?: Record<string, unknown> };

export type Comment = {
  id: string;
  post_id: string;
  author: AuthUser;
  body: string;
  parent_id?: string | null;
  created_at: string;
};

export type CreateCommentPayload = { body: string; parent_id?: string | null };

export const postsApi = {
  async list(limit = 20, offset = 0): Promise<Post[]> {
    try {
      const { data } = await api.get<{ data: { posts: Post[] } }>("/api/posts", { params: { limit, offset } });
      return data.data.posts;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async create(payload: CreatePostPayload): Promise<Post> {
    try {
      const { data } = await api.post<{ data: { post: Post } }>("/api/posts", payload);
      return data.data.post;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async toggleLike(postId: string): Promise<Post> {
    try {
      const { data } = await api.post<{ data: { post: Post } }>(`/api/posts/${postId}/like`);
      return data.data.post;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async addComment(postId: string, payload: CreateCommentPayload): Promise<Comment> {
    try {
      const { data } = await api.post<{ data: { comment: Comment } }>(`/api/posts/${postId}/comments`, payload);
      return data.data.comment;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async listComments(postId: string, limit = 50, offset = 0): Promise<Comment[]> {
    try {
      const { data } = await api.get<{ data: { comments: Comment[] } }>(`/api/posts/${postId}/comments`, {
        params: { limit, offset },
      });
      return data.data.comments;
    } catch (error) {
      throw normalizeError(error);
    }
  },
};

export type Room = {
  id: string;
  name: string;
  created_at: string;
};

export type ChatMessage = {
  id: string;
  room_id: string;
  author_id: number | string;
  body: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
};

export const chatApi = {
  async listRooms(): Promise<Room[]> {
    try {
      const { data } = await api.get<{ data: { rooms: Room[] } }>("/api/chat/rooms");
      return data.data.rooms;
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async listMessages(roomId: string, limit = 50, offset = 0): Promise<ChatMessage[]> {
    try {
      const { data } = await api.get<{ data: { messages: ChatMessage[] } }>(
        `/api/chat/rooms/${roomId}/messages`,
        { params: { limit, offset } },
      );
      return data.data.messages.slice().reverse();
    } catch (error) {
      throw normalizeError(error);
    }
  },
  async sendMessage(roomId: string, body: string, clientId?: string): Promise<ChatMessage> {
    try {
      const payload = { room_id: roomId, body, metadata: clientId ? { client_id: clientId } : undefined };
      const { data } = await api.post<{ data: { message: ChatMessage } }>(
        `/api/chat/rooms/${roomId}/messages`,
        payload,
      );
      return data.data.message;
    } catch (error) {
      throw normalizeError(error);
    }
  },
};
