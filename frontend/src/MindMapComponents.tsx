// src/MindMapComponents.tsx

import React, { useState, useEffect, useRef } from 'react';
import MindElixir from 'mind-elixir';
import { marked } from 'marked';
import { ExpandIcon, FullscreenIcon } from './Icons'; // <-- 从新文件中导入图标
import markedKatex from 'marked-katex-extension';

import 'katex/dist/katex.min.css';

marked.use(markedKatex({
  
  displayMode: true,
  throwOnError: false
}));

// --- Markdown 转换逻辑 (原 App.tsx 中的) ---
const parseMarkdownToMindElixir = (md: string): any => {

    const lines = md.split('\n');
    let rootTopic = '思维导图'; 
    let firstLineProcessed = false;
    
    const firstNonEmptyLine = lines.find(line => line.trim() !== '');
    if (firstNonEmptyLine && firstNonEmptyLine.trim().startsWith('# ')) {
        rootTopic = firstNonEmptyLine.trim().substring(2).trim();
        firstLineProcessed = true;
    }

    const rootNode = { id: 'root', topic: rootTopic, children: [] as any[], };
    const parentStack: any[] = [rootNode];
    const indentStack: number[] = [-1]; 

    const getIndent = (line: string): number => {
        return line.match(/^[ ]*/)?.[0].length || 0;
    };
    const generateId = (): string => Math.random().toString(36).substring(2, 10);
    const linesToProcess = firstLineProcessed ? lines.slice(1) : lines;

    linesToProcess.forEach(line => {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
            const indent = getIndent(line);
            const topic = trimmedLine.substring(trimmedLine.indexOf(' ') + 1).trim(); 
            const newNode = { id: generateId(), topic: topic.replaceAll('$',' $ '), children: [], };
            while (indent <= indentStack[indentStack.length - 1]) {
                parentStack.pop();
                indentStack.pop();
            }
            const currentParent = parentStack[parentStack.length - 1];
            currentParent.children.push(newNode);
            parentStack.push(newNode);
            indentStack.push(indent);
        }
    });
    return { nodeData: rootNode };
};

// --- 核心渲染器 (内部使用, 不导出) ---
const MindMapCore: React.FC<{
  mindMapData: any;
  style: React.CSSProperties;
  className?: string;
}> = ({ mindMapData, style, className }) => {
  const mindMapRef = useRef<HTMLDivElement>(null);
  const mindElixirInstance = useRef<MindElixir | null>(null);

  const customTheme = {
    name: 'latte-white',
    palette: ['#dd7878', '#ea76cb', '#8839ef', '#e64553', '#fe640b', '#df8e1d', '#40a02b'],
    cssVar: {
      '--main-bgcolor': '#ffffff', 
      '--main-color': '#444446',   
      '--color': '#777777',        
      '--bgcolor': '#f6f6f6',      
    },
  };

  useEffect(() => {
    if (!mindMapRef.current || !mindMapData) return;
    let data: any;
    if (typeof mindMapData === 'object') { data = mindMapData; }
    else if (typeof mindMapData === 'string') {
      const trimmedData = mindMapData.trim();
      if (trimmedData.startsWith('{')) {
        try { data = JSON.parse(trimmedData); } catch (e) { console.error("JSON parse error", e); return; }
      } else {
        data = parseMarkdownToMindElixir(trimmedData);
      }
    } else { console.error("Invalid mindMapData type"); return; }
    if (!data || !data.nodeData) { console.error("Mindmap data missing 'nodeData'"); return; }

    try {
      if (mindElixirInstance.current) { mindElixirInstance.current.destroy(); }
      const mind = new MindElixir({
        el: mindMapRef.current,
        direction: MindElixir.SIDE,

        // --- 开始修改 ---
        markdown: (text: string) => {
          const html = marked(text, { async: false });
          
          return html.trim().replace(/^<p>|<\/p>$/g, '');
        },
        
        // --- 结束修改 ---
        
        theme: customTheme,
      });
      mind.init(data);
      mind.disableEdit(); 
      mindElixirInstance.current = mind;
    } catch (e) { console.error("Error initializing MindElixir:", e); }
    
    return () => {
      if (mindElixirInstance.current) {
        mindElixirInstance.current.destroy();
        mindElixirInstance.current = null;
      }
    };
  }, [mindMapData]);

  return <div ref={mindMapRef} style={style} className={`min-w-0 max-w-full ${className || ''}`} />;
};


// --- 可折叠的行内组件 (导出) ---
export const MindMapRenderer: React.FC<{
  mindMapData: any;
  messageId: string;
  onOpenModal: (data: any) => void;
}> = ({ mindMapData, onOpenModal }) => {
  
  const [isExpanded, setIsExpanded] = useState(false); 

  return (
    <div className="w-full my-4 border border-slate-200 rounded-lg shadow-sm bg-white overflow-hidden">
      <div className={`w-full flex justify-between items-center p-3 hover:bg-slate-100 ${isExpanded ? 'border-b border-slate-200' : ''}`}>
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex-1 flex items-center font-medium text-slate-700"
          aria-expanded={isExpanded}
        >
          <ExpandIcon isExpanded={isExpanded} />
          <span className="ml-2">{isExpanded ? '隐藏思维导图' : '查看思维导图'}</span>
        </button>
        
        <button
          onClick={() => onOpenModal(mindMapData)}
          className="p-1 rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-800"
          title="全屏查看"
        >
          <FullscreenIcon />
        </button>
      </div>

      {isExpanded && (
        <div className="w-full max-w-full overflow-auto" style={{ height: 400 }}>
          <MindMapCore
            mindMapData={mindMapData}
            style={{ height: '100%', width: '100%' }}
            className="h-full w-full overflow-auto"
          />
        </div>
      )}
    </div>
  );
};


// --- 全屏模态框组件 (导出) ---
export const MindMapModal: React.FC<{
  mindMapData: any;
  onClose: () => void;
}> = ({ mindMapData, onClose }) => {
  return (
    <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-40 flex flex-col">
      <div className="flex-shrink-0 flex justify-between items-center p-4 border-b border-slate-200 bg-white">
        <span className="text-lg font-semibold text-slate-800">思维导图 (全屏模式)</span>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-200 text-slate-600">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <div className="flex-1 overflow-auto min-w-0">
        <MindMapCore
          mindMapData={mindMapData}
          style={{ height: '100%', width: '100%' }}
          className="h-full w-full overflow-auto max-w-full min-w-0"
        />
      </div>
    </div>
  );
};