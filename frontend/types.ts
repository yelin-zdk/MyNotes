
export enum View {
  HOME = 'HOME',
  RECENT = 'RECENT',
  DETAIL = 'DETAIL',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  ADMIN_EDITOR = 'ADMIN_EDITOR',
  ADMIN_INFO_EDITOR = 'ADMIN_INFO_EDITOR',
  ADMIN_COLLECTIONS = 'ADMIN_COLLECTIONS',
  ADMIN_COLLECTION_EDITOR = 'ADMIN_COLLECTION_EDITOR',
  ADMIN_CATEGORIES = 'ADMIN_CATEGORIES',
  ADMIN_DRAFTS = 'ADMIN_DRAFTS',
  ADMIN_PROFILE_MANAGER = 'ADMIN_PROFILE_MANAGER',
  ADMIN_USERS = 'ADMIN_USERS',
  ADMIN_MESSAGES = 'ADMIN_MESSAGES',
  ABOUT = 'ABOUT',
  CONTACT = 'CONTACT',
  COLLECTION_HANDBOOK = 'COLLECTION_HANDBOOK',
  COLLECTION_RECENT = 'COLLECTION_RECENT',
}

export type VisibilityLevel = 'Public' | 'Guest' | 'User' | 'Admin' | 'SuperAdmin';
export type UserRole = 'SuperAdmin' | 'Admin' | 'User' | 'Guest';

export type CollectionType = 
  | 'link' | 'video' | 'document' | 'tool' | 'pdf' | 'word' | 'excel' | 'ppt' | 'archive' | 'image' | 'audio';

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  data: string; // Base64 for simulation
}

export interface Note {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  readTime: string;
  status: 'draft' | 'published' | 'archived';
  category: string;
  featured?: boolean;
  coverImage?: string;
  tags?: string[];
  visibility: VisibilityLevel;
  attachments?: Attachment[];
}

export interface User {
  id: string;
  username: string;
  password: string;
  nickname: string;
  email: string;
  avatar: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface Message {
  id: string;
  name: string;
  email: string;
  content: string;
  date: string;
  isRead: boolean;
}

export interface GuestProfile {
  nickname: string;
  avatar: string;
  roleLabel: string;
}

export interface SystemConfig {
  guestProfile: GuestProfile;
}

export interface UserProfile {
  nickname: string;
  avatar: string;
  email: string;
  bio?: string;
}

export interface CollectionItem {
  id: string;
  title: string;
  description: string;
  url: string;
  category: string;
  type: CollectionType;
  dateAdded: string;
  icon?: string;
  detailedContent?: string;
  status?: 'draft' | 'published' | 'archived';
  visibility: VisibilityLevel;
  attachments?: Attachment[];
}

export interface CategoryLevel1 {
  id: string;
  name: string;
  visibility: VisibilityLevel;
  children: CategoryLevel2[];
}

export interface CategoryLevel2 {
  id: string;
  name: string;
  visibility: VisibilityLevel;
  children: CategoryLevel3[];
}

export interface CategoryLevel3 {
  id: string;
  name: string;
  visibility: VisibilityLevel;
}

export interface SiteInfo {
  about: {
    title: string;
    subtitle: string;
    content: string;
    avatar?: string;
    skills: string[];
    hobbies: string[];
  };
  contact: {
    title: string;
    subtitle: string;
    email: string;
    github: string;
    social: string;
  };
}
