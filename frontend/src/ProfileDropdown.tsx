// src/ProfileDropdown.tsx

import React, { useEffect, useRef } from 'react';

import type { User } from './App'; 

// --- 内部使用的图标 ---
// (图标组件代码保持不变)
const UserPlusIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}> <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3.375 19.5h17.25a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 20.625 4.5H3.375A2.25 2.25 0 0 0 1.125 6.75v10.5A2.25 2.25 0 0 0 3.375 19.5Z" /> </svg> );
const LogoutIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}> <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" /> </svg> );


// --- 组件 Props 定义 ---
interface ProfileDropdownProps {
  user: User;
  onClose: () => void;
  onLogout: () => void;
  onAddAccount: () => void;
  onAvatarUpload: (file: File) => void; // 新增头像上传回调
}


// --- 下拉菜单组件 ---
const ProfileDropdown: React.FC<ProfileDropdownProps> = ({ user, onClose, onLogout, onAddAccount, onAvatarUpload }) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null); // 用于引用隐藏的文件输入框

  // 处理点击组件外部的逻辑
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  // 点击头像时，触发隐藏的文件输入框
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  // 当用户选择文件后
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onAvatarUpload(file); // 调用父组件的上传函数
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute top-14 right-0 w-64 bg-white rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 z-50"
      role="menu"
      aria-orientation="vertical"
      aria-labelledby="user-menu-button"
    >
      {/* 用户信息 */}
      <div className="flex items-center p-4 border-b border-gray-100">
        <button onClick={handleAvatarClick} className="relative group">
          <img src={user.avatarUrl} alt="用户头像" className="w-12 h-12 rounded-full group-hover:opacity-75 transition-opacity" />
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-white text-xs font-bold">更换</span>
          </div>
        </button>
        {/* 隐藏的文件输入框 */}
        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
        <div className="ml-3">
          <p className="text-sm font-semibold text-gray-800">{user.name}</p>
          <p className="text-xs text-gray-500">ID: {user.id}</p>
        </div>
      </div>
      
      {/* 菜单选项 */}
      <div className="py-1">
        <button
            onClick={onAddAccount}
            className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
        >
            <UserPlusIcon className="mr-3 h-5 w-5 text-gray-400" />
            <span>添加账户</span>
        </button>
        <button
            onClick={onLogout}
            className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
        >
            <LogoutIcon className="mr-3 h-5 w-5" />
            <span>退出登录</span>
        </button>
      </div>
    </div>
  );
};

export default ProfileDropdown;