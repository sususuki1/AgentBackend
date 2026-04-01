// src/LoginPrompt.tsx

import React from 'react';

// 图标
const LoginIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m-3 0-3-3m0 0 3-3m-3 3H3" />
    </svg>
);

interface LoginPromptProps {
  onConfirm: () => void; // 用户点击“立即登录”
  onCancel: () => void;  // 用户点击“稍后”或关闭
}

const LoginPrompt: React.FC<LoginPromptProps> = ({ onConfirm, onCancel }) => {
  return (
    // 半透明遮罩层
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      {/* 提示框主体 */}
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-sm text-center transform transition-all scale-100 opacity-100">
        <h3 className="text-xl font-bold text-gray-800">需要登录</h3>
        <p className="text-gray-600 my-4">
          此功能需要登录后才能使用。请先登录以继续您的学习之旅。
        </p>
        <div className="flex justify-center space-x-4 mt-6">
          <button
            onClick={onCancel}
            className="px-6 py-2 rounded-lg text-sm font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
          >
            稍后再说
          </button>
          <button
            onClick={onConfirm}
            className="px-6 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center transition-colors"
          >
            <LoginIcon className="mr-2 h-5 w-5" />
            立即登录
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginPrompt;