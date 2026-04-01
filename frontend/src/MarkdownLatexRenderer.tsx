// src/MarkdownLatexRenderer.tsx

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';

// KaTeX 的 CSS（用于 LaTeX 数学公式）
import 'katex/dist/katex.min.css';

// --- 开始修改 (恢复 GitHub 样式) ---

// 1. 重新导入 GitHub Markdown CSS (我们使用浅色主题)
import 'github-markdown-css/github-markdown-light.css'; 

interface MarkdownLatexRendererProps {
  children: string;
  // 2. 恢复 className 属性, 允许从外部传入额外样式
  className?: string;
}

const MarkdownLatexRenderer: React.FC<MarkdownLatexRendererProps> = ({ children, className }) => {
  
  // 3. 恢复 containerClassName 逻辑, 'markdown-body' 是必需的
  const containerClassName = `markdown-body ${className || ''}`.trim();

  // 4. 恢复 wrapper <div>, 并应用 'markdown-body' 类
  //    注意: 这将使 KaTeX 公式的大小不再自动匹配 Tailwind 的 'prose-sm' 等类
  return (
    <div 
      className={containerClassName}
      style={{ backgroundColor: 'transparent' }}
    >
      {/* Center tables and make cells centered for better appearance */}
      <style>{`
        .markdown-body table { margin: 0.75rem auto; }
        .markdown-body th, .markdown-body td { text-align: center; }
      `}</style>
      <ReactMarkdown
        children={children}
        // Enable GFM (tables, strikethrough, task lists) and math
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      />
    </div>
  );
};
// --- 结束修改 ---

export default MarkdownLatexRenderer;