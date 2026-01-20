// 访客形象配置
// 此文件提供默认配置，可由后端自动生成覆盖

export interface GuestProfile {
  nickname: string;
  avatar: string;
  roleLabel: string;
}

export const guestProfile: GuestProfile = {
  nickname: "访客",
  avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150",
  roleLabel: "欢迎访问"
};
