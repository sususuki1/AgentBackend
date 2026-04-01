// src/App.tsx

import React, { useState, useEffect, useRef } from 'react';
import { useChat } from './hooks/useChat';
import { transformConversations } from './utils/dataTransformer';

// 使用 React.lazy 动态导入页面组件
import { lazy, Suspense } from 'react';

// 懒加载页面组件
const LearningNavigationPage = lazy(() => import('./LearningNavigationPage'));
const RecommendationsPage = lazy(() => import('./RecommendationsPage'));
const KnowledgeGraphPage = lazy(() => import('./KnowledgeGraphPage'));
const SmartClassroomPage = lazy(() => import('./SmartClassroomPage'));
const MathPanoramaPage = lazy(() => import('./MathPanoramaPage'));

// 外部组件
import ProfileDropdown from './ProfileDropdown';
import LoginPrompt from './LoginPrompt';
import LoginForm from './LoginForm';
import MarkdownLatexRenderer from './MarkdownLatexRenderer';
import KnowledgeTagPopover from './KnowledgeTagPopover';
import GeoGebraRenderer from './GeoGebraRenderer';
import { marked } from 'marked';
import { type IconProps, ExpandIcon } from './Icons';
import { MindMapRenderer, MindMapModal } from './MindMapComponents';
import  markedKatex  from 'marked-katex-extension';
import { motion, AnimatePresence } from 'framer-motion';

marked.use(markedKatex({
  displayMode: true, 
  throwOnError: false
}));
// -------------------
// 1. 类型定义
// -------------------
export interface User {
  id: string;
  name: string;
  avatarUrl?: string;
}
export interface KnowledgeTag {
  id: string;
  name: string;
  content: string;
}
export interface Message {
  id:string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  knowledgeTags?: KnowledgeTag[];
  reasoning?: string;
  isAnswering?: boolean;
  mindmap?: any | null;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  messages: Message[];
  knowledgeTags: KnowledgeTag[];
  createdAt: string;
  updatedAt: string;
}
// 前端使用的例题数据结构
interface ExampleProblem {
    id: string;
    title: string;
    content: string; // 题目内容
    solution: string; // 题目解析
}
// 匹配后端返回的例题数据结构
interface BackendExampleProblem {
  ID: string;
  Content: string;
  Answer: string;
  Category: string;
}


// -------------------
// 3. 图标组件
// -------------------
type PinIconProps = { isPinned: boolean; className?: string; };
const PinIcon: React.FC<PinIconProps> = ({ isPinned, className = 'h-5 w-5' }) => ( <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}> {isPinned ? (<path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l-5 2 7-7 6 6z" />) : (<path strokeLinecap="round" strokeLinejoin="round" d="M8 16h8M8 12h8M9 8h6" />)} </svg> );
const MindMapIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
    <img 
        src="/icon/mindmap-icon.png" // <-- 将此路径更改为您的图片路径
        alt="思维导图" 
        className={className} 
    />
);
const NewChatIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => ( <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}> <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /> </svg> );
const ModelAvatar: React.FC<{ isLoading?: boolean }> = ({ isLoading = false }) => ( 
    <div className="relative h-10 w-10">
        {/* 旋转的加载动画 */}
        {isLoading && (
            <div 
                className="absolute inset-0 rounded-full border-2 border-blue-500/30 border-t-blue-800 animate-spin"
                aria-hidden="true"
            ></div>
        )}
        <img 
            src="/icon/logo-2.png" // 假设 AI 头像也在这里
            alt="Model Avatar" 
            className={`h-10 w-10 rounded-full shadow-md transition-opacity ${isLoading ? 'opacity-75' : ''}`}
        />  
    </div>
);



const ThinkingProcessAccordion: React.FC<{ reasoning: string; isLoading: boolean ; isAnswering: boolean;}> = ({ reasoning, isLoading ,isAnswering}) => {
    
    // 1. 将默认状态设置为 isLoading
    // 这将使它在加载时自动展开
    const [isExpanded, setIsExpanded] = useState(isLoading && !isAnswering);
    
    // 2. 添加一个 effect 来监视 isLoading
    useEffect(() => {
        // 当 isLoading 变为 false (即加载完成)
        if (isAnswering || !isLoading) {
            setIsExpanded(false); // 自动折叠
        }
    }, [isAnswering,isLoading]); // 依赖数组中只有 isLoading

    
    // 如果没有思考过程，或者思考过程还是初始占位符且已停止加载，则不渲染
    if (!reasoning || (reasoning === '思考中...' && !isLoading)) {
      return null;
    }

    return (
        <div className="mb-4 bg-slate-50 border border-slate-200 rounded-lg  text-sm">
            <button 
                onClick={() => setIsExpanded(!isExpanded)} // 3. 手动点击仍然有效
                className="w-full flex justify-between items-center p-3 font-medium text-slate-700 hover:bg-slate-100 rounded-t-lg"
                aria-expanded={isExpanded}
            >
                <div className="flex items-center gap-x-2">
                    {isLoading && (
                        <span 
                            className="h-2 w-2 bg-blue-500 rounded-full animate-pulse flex-shrink-0" 
                            aria-hidden="true"
                        ></span>
                    )}
                    <span>{isExpanded ? '隐藏思考过程' : '查看思考过程'}</span>
                </div>
                <ExpandIcon isExpanded={isExpanded} />
            </button>
            {isExpanded && (
                <div className="p-3 border-t border-slate-200">
                    <div className="text-slate-600 font-sans whitespace-pre-wrap break-words">
                        <MarkdownLatexRenderer>{reasoning}</MarkdownLatexRenderer>
                    </div>
                </div>
            )}
        </div>
    );
};



// -------------------
// 4. UI 组件
// -------------------

const NavButton: React.FC<{
  onClick: () => void;
  isActive: boolean;
  children: React.ReactNode;
}> = ({ onClick, isActive, children }) => (
    <button 
        onClick={onClick} 
        className={`relative px-4 py-2 text-sm font-medium rounded-md transition-all duration-300 ease-in-out ${
            isActive 
            ? 'text-blue-600'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
        }`}
    >
        {children}
        {isActive && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-blue-600 rounded-full"></span>}
    </button>
);

const ContentRenderer: React.FC<{ content: string; messageId: string; }> = ({ content, messageId }) => {
    const drawRegex = /<draw>(.*?)<\/draw>/gs;
    const parts = content.split(drawRegex);

    return (
        <>
            {parts.map((part, index) => {
                if (index % 2 === 1) {
                    return (
                        <div key={`${messageId}-ggb-container-${index}`} style={{ display: 'flex', justifyContent: 'center' }}>
                            <GeoGebraRenderer 
                                expression={part} 
                            />
                        </div>
                    );
                }
                
                if (part) {
                    return (
                        <MarkdownLatexRenderer key={`${messageId}-md-${index}`}>
                            {part}
                        </MarkdownLatexRenderer>
                    );
                }
                
                return null;
            })}
        </>
    );
};
const TopNavbar: React.FC<{
    setActivePage: (page: string) => void;
    activePage: string;
    currentUser: User | null;
    onLogin: () => void;
    onLogout: () => void;
    onAvatarUpload: (file: File) => void;
}> = ({ setActivePage, activePage, currentUser, onLogin, onLogout, onAvatarUpload }) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    return ( 
        <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200 p-4 flex justify-between items-center z-30 flex-shrink-0 sticky top-0">
            <nav className="flex items-center space-x-6">
                <img 
                    src="/icon/logo.png" // 假设图片在 public 文件夹根目录下
                    alt="我的Logo" 
                    className="h-10 w-auto" // 调整 h-8 和 w-auto 以控制 Logo 的大小
                />
                <div className="hidden sm:flex items-center space-x-1 border-l border-slate-200 pl-6">
                    <NavButton onClick={() => setActivePage('learningNavigation')} isActive={activePage === 'learningNavigation'}>
                        学习导航
                    </NavButton>
                    <NavButton onClick={() => setActivePage('solver')} isActive={activePage === 'solver'}>
                        答疑助手
                    </NavButton>
                    <NavButton onClick={() => setActivePage('recommendations')} isActive={activePage === 'recommendations'}>
                        练习推荐
                    </NavButton>
                    <NavButton onClick={() => setActivePage('knowledgeGraph')} isActive={activePage === 'knowledgeGraph'}>
                        知识图谱
                    </NavButton>
                    <NavButton onClick={() => setActivePage('SmartClassroomPage')} isActive={activePage === 'SmartClassroomPage'}>
                        智慧课堂
                    </NavButton>
                    <NavButton onClick={() => setActivePage('mathPanorama')} isActive={activePage === 'mathPanorama'}>
                        数学万象
                    </NavButton>
                </div>
            </nav>
            <div className="flex items-center space-x-4">
                {currentUser ? (
                    <>
                        <span className="text-sm font-medium text-slate-700 hidden sm:block">欢迎, {currentUser.name}</span>
                        <div className="relative">
                            <button onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                                <img src={currentUser.avatarUrl} alt="User Avatar" className="w-10 h-10 rounded-full border-2 border-slate-200 hover:ring-2 hover:ring-blue-400 transition-all" />
                            </button>
                            {isDropdownOpen && (
                                <ProfileDropdown
                                    user={currentUser}
                                    onClose={() => setIsDropdownOpen(false)}
                                    onLogout={onLogout}
                                    onAddAccount={() => alert('处理添加账户逻辑...')}
                                    onAvatarUpload={onAvatarUpload}
                                />
                            )}
                        </div>
                    </>
                ) : (
                    <button onClick={onLogin} className="bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors shadow-sm hover:shadow-md">登录</button>
                )}
            </div>
        </header>
    );
};

const loggedOutWelcomeConversation: Conversation = {
  id: 'logged-out-welcome',
  userId: 'system',
  title: '欢迎使用学习伙伴',
  messages: [
    {
      id: 'welcome-msg-1',
      role: 'model',
      content: '你好！我是你的AI学习伙伴，一个专注于高等数学学习与解题的智能体。请先登录以使用学习导航功能。',
      timestamp: new Date().toISOString()
    },
  ],
  knowledgeTags: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const SolverSidebar: React.FC<{
  conversations: Conversation[];
  activeConversationId: string | null;
  isPinned: boolean;
  onPinToggle: () => void;
  onRequestLogin: () => void;
  isLoggedIn: boolean;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  hasEmptyChat: boolean;
}> = ({ conversations, activeConversationId, isPinned, onPinToggle, onRequestLogin, isLoggedIn, onNewChat, onSelectConversation,hasEmptyChat }) => {
    const [isHovered, setIsHovered] = useState(false);
    const isExpanded = isPinned || isHovered;

    const handleNewChatClick = () => {
        if (!isLoggedIn) {
            onRequestLogin();
        } else if (!hasEmptyChat) { 
            onNewChat();
        }
    };

    const isNewChatDisabled = !isLoggedIn || hasEmptyChat;

    return (
        <div className={`relative flex flex-col bg-slate-50/70 backdrop-blur-sm border-r border-slate-200 text-slate-800 transition-all duration-300 ease-in-out h-full z-20 ${isExpanded ? 'w-64' : 'w-16'}`} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
            <div className={`space-y-4 flex flex-col items-center p-4`}>
                <button onClick={onPinToggle} className={`w-full flex items-center p-2 rounded-lg transition-colors ${isPinned ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-200'}`} title={isPinned ? "取消固定" : "固定侧边栏"}>
                    <PinIcon isPinned={isPinned} />
                    {isExpanded && <span className="ml-3 text-sm font-medium">历史对话</span>}
                </button>
                <button 
                    onClick={handleNewChatClick} 
                    disabled={isNewChatDisabled}
                    className="w-full flex items-center p-2 rounded-lg text-slate-500 hover:bg-slate-200 space-x-2 disabled:text-slate-400 disabled:bg-slate-100 disabled:cursor-not-allowed"
                    title={hasEmptyChat ? "已有新对话，请先提问" : "新对话"}
                >
                    <NewChatIcon />
                    {isExpanded && <span className="ml-3 text-sm font-medium">新对话</span>}
                </button>
            </div>
            <nav className="flex-grow px-2 py-4 space-y-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {isLoggedIn && isExpanded && <h3 className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">最近</h3>}
                {isLoggedIn ? (
                    conversations.map(item => (
                        <button
                          key={item.id}
                          onClick={() => onSelectConversation(item.id)}
                          className={`flex items-center p-3 text-sm font-medium rounded-lg w-full text-left transition-colors ${item.id === activeConversationId ? 'bg-blue-100 text-blue-800' : 'text-slate-700 hover:bg-slate-200'}`}
                          title={item.title}>
                            {isExpanded && <span className="truncate">{item.title}</span>}
                        </button>
                    ))
                ) : (
                    isExpanded && <span className="px-3 text-sm text-slate-500">请先登录以查看历史记录。</span>
                )}
            </nav>
        </div>
    );
};

const SolverPage: React.FC<{
  isLoggedIn: boolean;
  onRequestLogin: () => void;
  conversations: Conversation[];
  activeConversation: Conversation | undefined;
  isLoading: boolean;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onSendMessage: (query: string, mindmap: boolean) => Promise<void>;
  onInterrupt: () => void;
  onViewExamples: (tag: KnowledgeTag) => void;
  onFileUpload: (file: File) => void;
  hasEmptyChat: boolean;
}> = ({ isLoggedIn, onRequestLogin, conversations, activeConversation, isLoading, onNewChat, onSelectConversation, onSendMessage , onInterrupt, onViewExamples,hasEmptyChat,onFileUpload}) => {
    const scrollContainerRef = useRef<null | HTMLDivElement>(null);
    const [query, setQuery] = useState<string>('');
    const [isSidebarPinned, setIsSidebarPinned] = useState(false);
    const [isTagsExpanded, setIsTagsExpanded] = useState(true);

    const [modalMindMapData, setModalMindMapData] = useState<any | null>(null);
    const [requestMindMap, setRequestMindMap] = useState(false);

    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            onFileUpload(event.target.files[0]);
            // 重置 input，以便用户可以再次上传同名文件
            event.target.value = '';
        }
    };

    const ChevronIcon: React.FC<{ isExpanded: boolean }> = ({ isExpanded }) => (
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
    );


    useEffect(() => {
        setQuery('');
        setIsTagsExpanded(true);
    }, [activeConversation?.id]);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (container) {
            const isScrolledToBottom = container.scrollHeight - container.clientHeight <= container.scrollTop + 100;
            if (isScrolledToBottom) {
                container.scrollTop = container.scrollHeight;
            }
        }
    }, [activeConversation?.messages, isLoading]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isLoggedIn) {
            onRequestLogin();
            return;
        }
        
        const trimmedQuery = query.trim();
        setQuery('');
        await onSendMessage(trimmedQuery, requestMindMap);
        setRequestMindMap(false);
    };
    
    const messages = activeConversation?.messages || [];
    const lastMessage = messages[messages.length - 1];
    const aggregatedKnowledgeTags = React.useMemo(() => {
        if (!activeConversation) return [];
        const tagMap = new Map();
        activeConversation.messages.forEach(msg => {
            if (Array.isArray(msg.knowledgeTags)) {
                msg.knowledgeTags.forEach(tag => {
                    const t = tag as any;
                    const id = t.id || t.ID;
                    const name = t.name || t.Title;
                    const content = t.content || t.Content || '';
                    if (id && name) {
                        tagMap.set(id, { id, name, content });
                    }
                });
            }
        });
        return Array.from(tagMap.values());
    }, [activeConversation]);

    return (
    <div className="flex flex-1 w-full min-h-0 bg-transparent overflow-hidden">
            <SolverSidebar
                conversations={conversations}
                activeConversationId={activeConversation?.id || null}
                isPinned={isSidebarPinned}
                onPinToggle={() => setIsSidebarPinned(!isSidebarPinned)}
                isLoggedIn={isLoggedIn}
                onRequestLogin={onRequestLogin}
                onNewChat={onNewChat}
                onSelectConversation={onSelectConversation}
                hasEmptyChat={hasEmptyChat}

            />
            
            <div className="relative flex-1 flex flex-col h-full overflow-hidden">
                <div ref={scrollContainerRef} className="flex-grow overflow-y-auto overflow-x-hidden overscroll-contain" id="message-container">
                    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 md:px-8 py-8">
                        {messages.map((message, index) => (
                            <div key={message.id || `msg-${index}`} className="mb-8">
                                {message.role === 'user' ? (
                                    <div className="flex justify-end">
                                        <div className="bg-blue-100 p-4 rounded-xl max-w-lg break-words shadow-md prose">
                                           <ContentRenderer 
                                                content={message.content} 
                                                messageId={`${message.id}-user`}
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-x-4">
                                        <div className="flex-shrink-0">
                                            <ModelAvatar isLoading={isLoading && index === messages.length - 1} />
                                        </div>
                                        <div className="flex-1 overflow-visible min-w-0"> {/* 使用 flex-1，避免内部产生滚动条；min-w-0 防止子元素撑出容器 */}
                                            
                                            {/* 1. 文本内容 (包裹在 prose 中) */}
                                            <div className="prose prose-slate max-w-none break-words">
                                                {message.reasoning && (
                                                    <ThinkingProcessAccordion 
                                                        reasoning={message.reasoning} 
                                                        isLoading={isLoading && index === messages.length - 1}
                                                        isAnswering={!!message.isAnswering}
                                                    />
                                                )}
                                                <ContentRenderer 
                                                    content={message.content} 
                                                    messageId={message.id || `msg-${index}`}
                                                />
                                            </div>

                                            {message.mindmap && (
                                                <MindMapRenderer 
                                                    mindMapData={message.mindmap} 
                                                    messageId={message.id || `msg-${index}`}
                                                    onOpenModal={setModalMindMapData} 
                                                />
                                            )}
                                        </div>

                                    </div>
                                )}
                            </div>
                        ))}
                        {isLoggedIn && isLoading && messages.length > 0 && (lastMessage?.role !== 'model') && (
                            <div className="flex items-center gap-2 text-slate-500">
                                <span className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-4 bg-transparent flex-shrink-0">
                    {isLoggedIn && aggregatedKnowledgeTags.length > 0 && (
                        <div className="mb-2 p-2 bg-white/50 backdrop-blur-sm rounded-lg border border-slate-200">
                            <button
                                onClick={() => setIsTagsExpanded(!isTagsExpanded)}
                                className="w-full flex justify-between items-center text-left p-1 rounded-md hover:bg-slate-200/50 transition-colors"
                                aria-expanded={isTagsExpanded}
                            >
                                <div className="flex items-center gap-x-2 overflow-hidden">
                                     <h4 className="text-sm font-semibold text-slate-600 flex-shrink-0">涉及知识点:</h4>
                                     {!isTagsExpanded && (
                                         <div className="flex items-center gap-x-2 text-xs truncate">
                                            {aggregatedKnowledgeTags.slice(0, 4).map(tag => (
                                                <span key={tag.id} className="bg-blue-100 text-blue-800 font-medium px-2 py-0.5 rounded-full">
                                                    {tag.name}
                                                </span>
                                            ))}
                                            {aggregatedKnowledgeTags.length > 4 && (
                                                <span className="text-slate-500 font-medium">...</span>
                                            )}
                                        </div>
                                     )}
                                </div>
                                <ChevronIcon isExpanded={isTagsExpanded} />
                            </button>
                    
                            {isTagsExpanded && (
                                <div className="mt-2 pt-2 border-t border-slate-200 flex flex-wrap gap-2">
                                    {aggregatedKnowledgeTags.map(tag => (
                                        <KnowledgeTagPopover key={tag.id} tag={tag} onViewExamples={onViewExamples}>
                                            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-3 py-1 rounded-full shadow-sm cursor-pointer hover:bg-blue-200 transition-colors">
                                                {tag.name}
                                            </span>
                                        </KnowledgeTagPopover>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    

                    <form onSubmit={handleSubmit} className="relative">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()} // 触发隐藏的 input
                            disabled={!isLoggedIn || isLoading}
                            className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 transition-colors disabled:text-slate-300 disabled:cursor-not-allowed"
                            aria-label="上传文件"
                            title="上传文件"
                        >
                            {/* 将 AttachmentIcon 替换为 img 标签 */}
                            <img 
                                src="/icon/folder.png" // <-- 替换成你的图片路径
                                alt="上传文件"
                                className="h-8 w-8" // 保持与原图标一致的大小
                            />
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileSelected}
                            className="hidden"
                            disabled={!isLoggedIn || isLoading}
                            // accept="image/*, .pdf, .txt, .md" // 可选：限制文件类型
                        />

                        <textarea
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                if (isLoading) {
                                        
                                        onInterrupt();
                                    } else {
                                        
                                        handleSubmit(e);
                                    }
                                }
                            }}
                            placeholder={!isLoggedIn ? "请先登录再提问..."  : "输入你的问题..."}
                            className="w-full p-4 pl-14 pr-48 border border-slate-300 bg-white rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-shadow resize-none"
                            rows={1}
                            disabled={!isLoggedIn}
                        />
                        <button
                            type="button"
                            onClick={() => setRequestMindMap(!requestMindMap)}
                            disabled={!isLoggedIn || isLoading}
                            
                            className={`absolute right-16 top-1/2 -translate-y-1/2 h-10 flex items-center justify-center rounded-full transition-colors px-3 gap-x-1.5 ${
                                requestMindMap 
                                    ? 'bg-blue-200 text-blue-1200' 
                                    : 'bg-transparent text-slate-500 hover:bg-slate-200'
                            } disabled:bg-transparent disabled:text-slate-300 disabled:cursor-not-allowed`}
                            aria-label="请求思维导图"
                            title={requestMindMap ? "取消生成思维导图" : "生成思维导图"}
                        >
                            
                            <MindMapIcon className="h-5 w-5 flex-shrink-0" />
                            
                            <span className="text-sm font-medium">思维导图</span>
                        </button>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10">
            <AnimatePresence mode="wait">
                {isLoading && messages.length > 0 ? (
                    <motion.button
                        key="interrupt" // 动画 key
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            onInterrupt();
                        }}
                        // 统一了样式
                        className="h-10 w-10 flex items-center justify-center bg-gray-500 text-white rounded-full hover:bg-gray-600 transition-colors shadow-sm"
                        aria-label="打断"
                        // 动画属性
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                    >
                        <img
                            src="/icon/pause-button.png"
                            alt="暂停"
                            className="h-10 w-10"
                        />
                    </motion.button>
                ) : (
                    <motion.button
                        key="submit" // 动画 key
                        type="submit"
                        disabled={!isLoggedIn || !query.trim()}
                        // 这是原始的提交按钮样式
                        className="h-10 w-10 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed shadow-sm"
                        aria-label="提交"
                        // 动画属性
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
                    </form>
                </div>

            {modalMindMapData && (
                    <MindMapModal 
                        mindMapData={modalMindMapData}
                        onClose={() => setModalMindMapData(null)}
                    />
                )}
            </div>
        </div>
    );
};




const KnowledgeExamplesPage: React.FC<{
  tag: KnowledgeTag;
  onBack: () => void;
  onAuthFailure: () => void; // 添加 onAuthFailure 属性
}> = ({ tag, onBack, onAuthFailure }) => {
    const [examples, setExamples] = useState<ExampleProblem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchExamples = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const url = 'https://agent.231017.xyz/api/v1/example/byknowledge';
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        knowledge_id: tag.id,
                        knowledge_title: tag.name
                    })
                });

                if (!response.ok) {
                    if (response.status === 401) {
                         onAuthFailure(); // 调用从 App 传入的函数
                         throw new Error(`认证失败 (401)`); // 抛出错误停止执行
                    }
                    throw new Error(`网络请求失败: ${response.status}`);
                }

                const data: BackendExampleProblem[] = await response.json();

                const formattedExamples: ExampleProblem[] = data.map((item, index) => ({
                    id: item.ID,
                    title: `例题 ${index + 1}`,
                    content: item.Content.replaceAll("\\n","\n\n"),
                    solution: item.Answer.replaceAll("\\n","\n\n"),
                }));
                
                setExamples(formattedExamples);

            } catch (err: any) {
                // 根据错误消息设置不同的提示
                if (err.message.includes("401")) {
                    setError("会话已过期，请重新登录。");
                } else {
                    setError(err.message || "无法加载例题。");
                }
            } finally {
                setIsLoading(false);
            }
        };

        if (tag?.id) {
          fetchExamples();
        }
    }, [tag, onAuthFailure]); // 添加 onAuthFailure 到依赖数组
    return (
        <div className="flex-1 p-6 md:p-8 bg-transparent overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <button onClick={onBack} className="flex items-center text-sm font-medium text-blue-600 hover:text-blue-800 mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    返回对话
                </button>
                <h2 className="text-2xl font-bold text-slate-800 mb-1">
                    爱拼一定赢！<br /> 知识点例题: <span className="text-blue-700">{tag.name}</span>
                </h2>
                <p className="text-slate-500 mb-6">以下是关于 "{tag.name}" 的一些典型例题和解析。</p>

                {isLoading && <div className="text-center py-8">加载中...</div>}
                {error && <div className="text-center py-8 text-red-500">{error}</div>}

                {!isLoading && !error && (
                    <div className="space-y-6">
                        {examples.length > 0 ? (
                            examples.map(ex => (
                                <div key={ex.id} className="bg-white rounded-xl shadow-md p-6 border border-slate-200 transition-all hover:shadow-lg">
                                    <h3 className="text-lg font-semibold text-slate-900 mb-3">{ex.title}</h3>
                                    <div className="prose prose-slate max-w-none mb-4 prose prose-invert">
                                        <MarkdownLatexRenderer>{ex.content}</MarkdownLatexRenderer>
                                    </div>
                                    <details className="group">
                                        <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800 list-none flex items-center">
                                            查看解析
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                            </svg>
                                        </summary>
                                        <div className="mt-3 pt-4 border-t border-slate-200 prose prose-sm max-w-none text-slate-600">
                                            <MarkdownLatexRenderer>{ex.solution}</MarkdownLatexRenderer>
                                        </div>
                                    </details>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-8 text-slate-500">
                                暂无关于此知识点的例题。
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};


// -------------------
// 5. 主应用组件
// -------------------
const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [activePage, setActivePage] = useState('learningNavigation');
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [showLoginForm, setShowLoginForm] = useState(false);
    const [authError, setAuthError] = useState(''); 
    const [tagForExamples, setTagForExamples] = useState<KnowledgeTag | null>(null);
    // 新增：注册提示卡片的显示状态
    const [showRegisterNotice, setShowRegisterNotice] = useState(false);

    const requestLogin = () => setShowLoginPrompt(true);
    
    // 使用 useCallback 包装，以便安全地作为依赖项传递
    const openLoginForm = React.useCallback(() => {
        setShowLoginPrompt(false);
        setAuthError(''); 
        setShowLoginForm(true);
    }, []); // 空依赖数组，函数永不改变
    const {
        conversations,
        activeConversation,
        isLoading,
        loadConversations,
        startNewChat,
        selectConversation,
        sendMessage,
        interrupt,
    } = useChat(currentUser,openLoginForm);

    const hasEmptyChat = React.useMemo(() => 
        conversations.some(convo => convo.messages.length === 0),
        [conversations]
    );

    useEffect(() => {
        const checkCurrentUser = async () => {
            try {
                const response = await fetch('https://agent.231017.xyz/api/v1/user/info', {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                });

                if (response.ok) {
                    const data = await response.json();
                    const user: User = {
                        id: data.id,
                        name: data.username,
                        avatarUrl: data.avatar_url || `https://i.pravatar.cc/150?u=${data.id}`
                    };
                    setCurrentUser(user);
                } else {
                    // 如果检查失败（未认证），直接打开登录框
                    if (response.status === 401) {
                        openLoginForm();
                    } else {
                        setActivePage('learningNavigation');
                    }
                }
            } catch (error) {
                console.error("检查当前用户状态失败:", error);
                setActivePage('learningNavigation');
            }
        };

        checkCurrentUser();
    }, [openLoginForm]); // 添加 openLoginForm 作为依赖

    useEffect(() => {
        const fetchHistory = async () => {
            if (currentUser) {
                try {
                    const response = await fetch('https://agent.231017.xyz/api/v1/ask/history', {
                        method: 'GET',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                    });

                    if (!response.ok) {
                        if (response.status === 401) {
                            console.error("认证失败，无法获取对话历史。");
                            openLoginForm(); // 在 401 时打开登录框
                            return; // 终止后续操作
                        }
                        throw new Error(`网络响应错误: ${response.statusText}`);
                    }

                    const data = await response.json();
                    if (data && data.history && data.history.conversations) {
                        const formattedConversations = transformConversations(data.history.conversations);
                        loadConversations(formattedConversations);
                    } else {
                        loadConversations([]);
                    }
                    startNewChat();
                } catch (error) {
                    console.error("获取对话历史失败:", error);
                    loadConversations([]);
                    startNewChat();
                }
            } else {
                loadConversations([]);
            }
        };

        fetchHistory();
    }, [currentUser, loadConversations, startNewChat, openLoginForm]);

    useEffect(() => {
        if (currentUser) {
        } else {
            setActivePage('learningNavigation');
        }
        // eslint-disable-next-line
    }, [currentUser]);





    const handleAuthenticate = async (username: string, password: string) => {
      const apiEndpoint = 'https://agent.231017.xyz/api/v1/user/login';
      try {
        const response = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
          credentials: 'include',
        });
        
        const data = await response.json();

        if (response.ok) {
          const authenticatedUser: User = {
              id: data.id,
              name: data.username,
              avatarUrl: data.avatar_url || `https://i.pravatar.cc/150?u=${data.id}`
          };
          setCurrentUser(authenticatedUser);
          setShowLoginForm(false);
          setActivePage('learningNavigation');
        } else {
          setAuthError(data.message || '发生了未知错误');
        }
      } catch (error) {
        alert(`登录请求失败: ${error}`);
      }
    };

    const handleRegister = async (_username: string, _password: string) => {
        // 原注册逻辑暂时注释，显示内测阶段提示
        // const apiEndpoint = 'https://agent.231017.xyz/api/v1/user/register';
        // try {
        //     const defaultAvatar = `https://i.pravatar.cc/150?u=${username}`;
        //     const response = await fetch(apiEndpoint, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({
        //         username: username,
        //         password: password,
        //         avatar_url: defaultAvatar
        //     }),
        //     });
        //
        //     const data = await response.json();
        //
        //     if (response.ok) {
        //     const newUser: User = {
        //         id: data.id,
        //         name: data.username,
        //         avatarUrl: data.avatar_url || defaultAvatar
        //     };
        //     setCurrentUser(newUser);
        //     setShowLoginForm(false); 
        //     setActivePage('learningNavigation');
        //     } else {
        //     setAuthError(data.message || '注册失败，请检查输入信息。');
        //     }
        // } catch (error) {
        //     setAuthError('网络请求失败，请稍后重试。');
        // }
        setShowRegisterNotice(true);
    };

    const handleAvatarUpload = async (file: File) => {
        console.log("准备上传头像:", file.name);
        alert("头像上传功能尚未连接到后端。");
    };

    const handleFileUpload = (file: File) => {
        // 这里的逻辑与 handleAvatarUpload 相同
        console.log("准备上传文件:", file.name);
        alert(`文件 "${file.name}" 已选择，但上传逻辑尚未连接到后端。`);
        // TODO: 后续在这里实现文件的实际上传逻辑，
        // 例如将其上传到服务器，获取URL，然后将其作为消息发送
    };
    const handleLogout = async () => {
        const apiEndpoint = 'https://agent.231017.xyz/api/v1/user/logout';
        try {
            await fetch(apiEndpoint, {
                method: 'GET',
                credentials: 'include'
            });
        } catch (error) {
            console.error("调用退出接口失败，但将继续在前端执行退出:", error);
        } finally {
            setCurrentUser(null);
            setActivePage('learningNavigation');
        }
    };

    const handleViewExamples = (tag: KnowledgeTag) => {
        setTagForExamples(tag);
        setActivePage('knowledgeExamples');
    };
    
    const handleBackToSolver = () => {
        setTagForExamples(null);
        setActivePage('solver');
    };

    const handleSetActivePage = (page: string) => { 
        if (!currentUser && (page === 'recommendations' || page === 'solver' || page === 'knowledgeGraph' || page === 'learningNavigation'||page === 'SmartClassroomPage'|| page === 'mathPanorama')) { 
            if (page === 'learningNavigation') {
                setActivePage(page);
            } else {
                requestLogin(); 
            }
        } else { 
            setActivePage(page); 
        } 
    };

    const renderActivePage = () => {
        const conversationToDisplay = currentUser ? activeConversation : loggedOutWelcomeConversation;
        const historyConversations = currentUser ? conversations : [];
        const isCurrentlyLoading = Boolean(isLoading && activeConversation && activeConversation.messages.length > 0);

        // 加载中的 fallback 组件
        const LoadingFallback = (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">加载中...</p>
                </div>
            </div>
        );

        const renderPage = () => {
            switch (activePage) {
                case 'learningNavigation':
                    if (!currentUser) {
                        return (
                            <div className="flex-1 flex flex-col items-center justify-center bg-transparent text-center p-8">
                                <h2 className="text-2xl font-bold text-slate-700 mb-2">欢迎来到学习导航</h2>
                                <p className="text-slate-500 mb-6">登录后，您将在此看到为您量身定制的学习分析与路径规划。</p>
                                <button onClick={openLoginForm} className="bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors">
                                    立即登录
                                </button>
                            </div>
                        );
                    }
                    return <LearningNavigationPage />;
                case 'solver': 
                    return (
                        <SolverPage 
                            isLoggedIn={!!currentUser} 
                            onRequestLogin={requestLogin} 
                            conversations={historyConversations} 
                            activeConversation={conversationToDisplay} 
                            isLoading={isCurrentlyLoading}
                            onNewChat={startNewChat}
                            onSelectConversation={selectConversation} 
                            onSendMessage={sendMessage} 
                            onInterrupt={interrupt}
                            onViewExamples={handleViewExamples}
                            hasEmptyChat={hasEmptyChat}
                            onFileUpload={handleFileUpload}
                        />
                    );
                case 'knowledgeExamples':
                    if (!tagForExamples) {
                        setActivePage('solver');
                        return null;
                    }
                    return (
                        <KnowledgeExamplesPage 
                            tag={tagForExamples} 
                            onBack={handleBackToSolver}
                            onAuthFailure={openLoginForm} 
                        />
                    );
                case 'recommendations': 
                    return (
                        <RecommendationsPage 
                            isLoggedIn={!!currentUser} 
                            onRequestLogin={requestLogin}
                            onAuthFailure={openLoginForm}
                        />
                    );
                case 'knowledgeGraph':
                    return <KnowledgeGraphPage onAuthFailure={openLoginForm} />;
                case 'SmartClassroomPage':
                    return <SmartClassroomPage onAuthFailure={openLoginForm} />;
                case 'mathPanorama':
                    return <MathPanoramaPage />;
                default: 
                    setActivePage('learningNavigation');
                    return null;
            }
        };

        // 使用 Suspense 包装所有动态导入的组件
        return (
            <Suspense fallback={LoadingFallback}>
                {renderPage()}
            </Suspense>
        );
    };

    return (
    <div className="h-screen overflow-hidden flex flex-col font-sans bg-gradient-to-br from-sky-50 to-slate-50">
            {activePage !== 'knowledgeExamples' && (
                <TopNavbar
                  setActivePage={handleSetActivePage}
                  activePage={activePage}
                  currentUser={currentUser}
                  onLogin={openLoginForm}
                  onLogout={handleLogout}
                  onAvatarUpload={handleAvatarUpload}
                />
            )}
            <main className="flex-1 flex min-h-0 overflow-hidden">{renderActivePage()}</main>
            {showLoginPrompt && (<LoginPrompt onConfirm={openLoginForm} onCancel={() => setShowLoginPrompt(false)}/>)}
            {showLoginForm && (
              <LoginForm
                onLogin={handleAuthenticate}
                onRegister={handleRegister}
                onCancel={() => setShowLoginForm(false)}
                apiError={authError} 
                                onShowRegisterNotice={() => setShowRegisterNotice(true)}
              />
            )}
            {showRegisterNotice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl p-8 w-[90%] max-w-md border border-slate-200">
                        <h3 className="text-xl font-bold text-slate-800 mb-4">邀请注册限定</h3>
                        <p className="text-slate-600 mb-6 leading-relaxed">
                            当前仍为内测阶段，仅限受邀用户注册。<br />如果你需要体验，请联系项目维护者获取邀请。
                        </p>
                        <button
                            onClick={() => setShowRegisterNotice(false)}
                            className="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            我知道了
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};


export default App;