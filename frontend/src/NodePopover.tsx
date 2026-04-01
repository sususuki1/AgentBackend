// src/NodePopover.tsx
import React, { useEffect, useState } from 'react';
import MarkdownLatexRenderer from './MarkdownLatexRenderer'; 
// 导入类型
import type { KnowledgeNode, KnowledgeDetail } from './KnowledgeGraphTypes'; 

// 定义 Props 接口 (★ 修改: 移除了 onMouseEnter/onMouseLeave)
interface NodePopoverProps {
  node: KnowledgeNode | null;
  position: { x: number; y: number } | null;
  onViewFullExamples: (node: KnowledgeNode) => void; // 跳转回调
}

const NodePopover: React.FC<NodePopoverProps> = ({ 
  node, 
  position, 
  onViewFullExamples 
  // ★ 修改: 移除了 onMouseEnter/onMouseLeave
}) => {
  // ★ 新增: 状态来自 KnowledgeTagPopover
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);
  
  // ★ 修改: 数据获取逻辑来自 KnowledgeTagPopover
  useEffect(() => {
    if (!node) {
      // 节点消失时重置状态
      setContent(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    // 标记为正在加载，并重置内容
    setIsLoading(true);
    setError(null);
    setContent(null);

    const fetchContent = async () => {
      try {
        const url = `https://agent.231017.xyz/api/v1/knowledge/list`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ id: node.id }) // 使用 node.id
        });

        if (!response.ok) {
          throw new Error(`网络错误: ${response.status}`);
        }

        const data: KnowledgeDetail[] = await response.json();
        const detail = data.find(item => item.ID === node.id);

        if (detail && detail.Content) {
          setContent(detail.Content.replaceAll("\\n",'\n\n'));
        } else {
          // 如果 API 没返回 content，就使用节点自带的 content (如果有)
          if (node.content) {
            setContent(node.content);
          } else {
            throw new Error('未找到该知识点的定义。');
          }
        }
      } catch (err: any) {
        setError(err.message || '获取内容失败。');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchContent();
  }, [node]); // 依赖 node

  // ★ 新增: 点击事件处理器
  const handleViewExamplesClick = () => {
      if (node) {
        onViewFullExamples(node);
      }
  };

  if (!node || !position) return null;

  return (
    // ★ 修改: UI 样式来自 KnowledgeTagPopover
    <div
      style={{
        position: 'fixed',
        left: position.x + 16,
        top: position.y + 16,
        zIndex: 100,
        width: '24rem', // 96 * 4px = 384px
        background: 'white',
        borderRadius: '0.5rem', // rounded-lg
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', // shadow-xl
        border: '1px solid #e5e7eb', // border-gray-200
        padding: '0.75rem', // p-3
        pointerEvents: 'auto',
        display: 'flex',
        flexDirection: 'column'
      }}
      // ★ 修改: 移除了 onMouseEnter 和 onMouseLeave
    >
      {/* 标题 */}
      <div className="font-bold text-gray-800 mb-2 pb-2 border-b">{node.name}</div>
      
      {/* 内容区域 */}
      <div className="flex-grow prose prose-sm max-w-none text-gray-700">
        {isLoading && <p className="text-sm text-gray-500">加载中...</p>}
        {error && <p className="text-sm text-red-500">{error}</p>}
        {content && (
            <MarkdownLatexRenderer>{content}</MarkdownLatexRenderer>
        )}
      </div>
      
      {/* "查看例题" 按钮 */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <button
          onClick={handleViewExamplesClick}
          className="w-full text-left text-sm text-blue-600 font-semibold hover:text-blue-800 p-1 rounded-md transition-colors"
        >
          › 查看本知识点例题
        </button>
      </div>
    </div>
  );
};

export default NodePopover;