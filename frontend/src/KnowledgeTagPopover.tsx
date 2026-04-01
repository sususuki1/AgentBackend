// src/KnowledgeTagPopover.tsx

import React, { useState, useRef, useCallback } from 'react';
import type { KnowledgeTag } from './App'; // 从 App.tsx 导入类型
import MarkdownLatexRenderer from './MarkdownLatexRenderer'; // 导入渲染器

// 定义后端返回的单个知识点详细信息的类型
interface KnowledgeDetail {
  ID: string;
  Title: string;
  Content: string;
  Category: string;
  Dependencies: string[];
}

interface KnowledgeTagPopoverProps {
  tag: KnowledgeTag;
  children: React.ReactElement;
  // [新增] 定义一个回调函数，当用户点击查看例题时调用
  onViewExamples: (tag: KnowledgeTag) => void;
}

const KnowledgeTagPopover: React.FC<KnowledgeTagPopoverProps> = ({ tag, children, onViewExamples }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<number | null>(null);
  const leaveTimeoutRef = useRef<number | null>(null);

  // 使用 useCallback 优化事件处理器
  const fetchContent = useCallback(async () => {
    // 如果已经有内容，或者正在加载中，则不重复请求
    if (content || isLoading) {
      setIsVisible(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsVisible(true);

    try {
      // 构造请求 URL
      const url = `https://agent.231017.xyz/api/v1/knowledge/list`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ id: tag.id })
      });

      if (!response.ok) {
        throw new Error(`网络错误: ${response.status}`);
      }

      const data: KnowledgeDetail[] = await response.json();
      
      // 后端返回的是一个数组，我们需要找到匹配的项
      const detail = data.find(item => item.ID === tag.id);

      if (detail && detail.Content) {
        setContent(detail.Content.replaceAll("\\n",'\n\n'));
      } else {
        throw new Error('未找到该知识点的定义。');
      }
    } catch (err: any) {
      setError(err.message || '获取内容失败。');
    } finally {
      setIsLoading(false);
    }
  }, [tag.id, tag.name, content, isLoading]);

  const handleMouseEnter = () => {
    // 鼠标进入时清除离开延迟
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
    }
    hoverTimeoutRef.current = window.setTimeout(() => {
      fetchContent();
    }, 300); // 300毫秒延迟
  };

  const handleMouseLeave = () => {
    // 清除计时器，延迟隐藏悬浮窗
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    leaveTimeoutRef.current = window.setTimeout(() => {
      setIsVisible(false);
    }, 300); // 300毫秒延迟关闭
  };
  
  // [新增] 处理点击查看例题的函数
  const handleViewExamplesClick = () => {
      onViewExamples(tag);
      setIsVisible(false); // 点击后关闭悬浮窗
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {isVisible && (
        <div className="absolute bottom-full mb-2 w-96 max-w-xl z-50 p-3 bg-white border border-gray-200 rounded-lg shadow-xl transition-opacity duration-200 flex flex-col">
          <div className="font-bold text-gray-800 mb-2 pb-2 border-b">{tag.name}</div>
          <div className="flex-grow prose prose-sm max-w-none text-gray-700">
            {isLoading && <p className="text-sm text-gray-500">加载中...</p>}
            {error && <p className="text-sm text-red-500">{error}</p>}
            {content && (
                <MarkdownLatexRenderer>{content}</MarkdownLatexRenderer>
            )}
          </div>
          {/* [新增] 查看例题的按钮区域 */}
          <div className="mt-3 pt-3 border-t border-gray-200">
            <button
              onClick={handleViewExamplesClick}
              className="w-full text-left text-sm text-blue-600 font-semibold hover:text-blue-800 p-1 rounded-md transition-colors"
            >
              › 查看本知识点例题
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default KnowledgeTagPopover;