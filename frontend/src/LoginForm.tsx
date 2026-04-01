// src/LoginForm.tsx

import React, { useState, useEffect } from 'react';
import './LoginForm.css'; // 确保 CSS 文件存在

// --- 组件 Props 定义 ---
interface LoginFormProps {
  onLogin: (username: string, password: string) => Promise<void>;
  onRegister: (username: string, password: string) => Promise<void>;
  onCancel: () => void;
  apiError?: string; // 接收来自 App 组件的 API 错误信息
  // 新增：点击“注册”时直接弹出内测提示
  onShowRegisterNotice: () => void;
}

// --- 登录/注册表单组件 ---
const LoginForm: React.FC<LoginFormProps> = ({ onLogin, onRegister: _onRegister, onCancel, apiError, onShowRegisterNotice }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // 移除注册模式的状态（不再需要），仅保留占位便于以后扩展
  const [isVisible, setIsVisible] = useState(false);
  const [localError, setLocalError] = useState(''); // 用于显示表单内部或外部的错误

  useEffect(() => {
    // 触发进入动画
    setTimeout(() => setIsVisible(true), 0);
  }, []);

  // 使用 useEffect 监听来自父组件的 API 错误
  useEffect(() => {
    if (apiError) {
      setLocalError(apiError);
    }
  }, [apiError]);

  // 处理表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(''); // 提交时先清空旧错误

    if (!username.trim() || !password.trim()) {
      setLocalError('账号和密码不能为空');
      return;
    }

    await onLogin(username, password);
  };
  
  // 修改：点击“注册”不再切换模式，直接弹出内测提示
  const handleSwitchMode = () => {
    setLocalError('');
    onShowRegisterNotice();
  };

  // [修改] 当用户在输入框中输入时，清除错误提示
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    if (localError) {
      setLocalError('');
    }
  };

  // [修改] 当用户在输入框中输入时，清除错误提示
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (localError) {
      setLocalError('');
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 transition-opacity duration-300 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={(e) => { if(e.target === e.currentTarget) onCancel()}}
    >
      <div className={`bg-white rounded-xl shadow-2xl p-8 max-w-sm w-full transition-transform duration-300 ${
        isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
      }`}>
  <h3 className="text-2xl font-bold text-gray-800 text-center mb-6">欢迎回来</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div>
            <label htmlFor="username" className="sr-only">账号</label>
            <input
              id="username" type="text" placeholder="请输入账号" value={username}
              onChange={handleUsernameChange} // [修改] 使用新的处理函数
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="sr-only">密码</label>
            <input
              id="password" type="password" placeholder="请输入密码" value={password}
              onChange={handlePasswordChange} // [修改] 使用新的处理函数
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 将错误提示移到这里，并简化样式 */}
          <div className="h-4"> {/* 占位容器，防止错误信息出现时布局跳动 */}
            {localError && (
              <p className="text-red-500 text-sm text-center">{localError}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row-reverse gap-3 pt-2">
            <button type="submit" className="w-full px-6 py-3 rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700">
              登录
            </button>
            <button type="button" onClick={onCancel} className="w-full px-6 py-3 rounded-lg font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300">
              取消
            </button>
          </div>
        </form>
        <div className="text-center mt-4">
          <button onClick={handleSwitchMode} className="text-sm text-blue-600 hover:underline">
            还没有账户？点击注册
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
