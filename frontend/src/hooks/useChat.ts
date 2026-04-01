import { useState, useMemo, useCallback, useRef } from 'react';
import { streamAskQuestion } from '../services/apiService';
import type { Conversation, Message, User, KnowledgeTag } from '../App';

// 创建初始欢迎消息的辅助函数
const createInitialMessage = (): Message => ({
  id: 'init-1',
  role: 'model',
  content: '你好！我是你的AI学习伙伴。请在这里输入你的数学问题。',
  timestamp: new Date().toISOString(),
});

// 根据用户的第一个问题生成对话标题的辅助函数
const generateTitleFromQuery = (query: string): string => {
    return query.length > 25 ? query.substring(0, 25) + '...' : query;
}

export const useChat = (currentUser: User | null, onAuthFailure: () => void) => {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [loadingConversationId, setLoadingConversationId] = useState<string | null>(null);
    
    const abortControllerRef = useRef<AbortController | null>(null);
    const wasInterruptedRef = useRef(false);

    // useMemo 派生当前激活的对话
    const activeConversation = useMemo(() => {
        const conversation = conversations.find(c => c.id === activeConversationId);
        if (!conversation) return undefined;

        return {
            ...conversation,
            messages: [...conversation.messages].sort(
                (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            ),
        };
    }, [conversations, activeConversationId]);

    // 加载从后端获取的对话历史
    const loadConversations = useCallback((loadedConversations: Conversation[]) => {
        setConversations(loadedConversations);
        if (loadedConversations.length > 0) {
            setActiveConversationId(loadedConversations[0].id);
        } else {
            setActiveConversationId(null);
        }
    }, []);

    // 开始一个新对话
    const startNewChat = useCallback(() => {
        if (!currentUser) return;
        const newConversation: Conversation = {
            id: `conv-${Date.now()}`,
            userId: currentUser.id,
            title: '新对话',
            messages: [createInitialMessage()],
            knowledgeTags: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        setConversations(prev => [newConversation, ...prev]);
        setActiveConversationId(newConversation.id);
    }, [currentUser]);

    // 从历史记录中选择一个已有对话
    const selectConversation = useCallback((id: string) => {
        setActiveConversationId(id);
    }, []);


    // sendMessage 回调
    const sendMessage = useCallback(async (query: string, mindmap: boolean) => {
        if (!query.trim() || loadingConversationId || !activeConversation) return;

        abortControllerRef.current = new AbortController();
        wasInterruptedRef.current = false; 

        let accumulatedTitle = "";
        
        const userMessage: Message = {
            id: `msg-${Date.now()}`,
            role: 'user',
            content: query,
            timestamp: new Date().toISOString(),
        };
        
        const modelMessageId = `msg-${Date.now() + 1}`;
        const modelMessage: Message = {
            id: modelMessageId,
            role: 'model',
            content: '...', // <-- 占位符
            timestamp: new Date().toISOString(),
            knowledgeTags: [],
            reasoning: '思考中...', 
            isAnswering: false,
        };

        setConversations(prev => prev.map(c =>
            c.id === activeConversationId
                ? { ...c, messages: [...c.messages, userMessage, modelMessage], updatedAt: new Date().toISOString() }
                : c
        ));
        
        setLoadingConversationId(activeConversation.id);

        const isFirstUserMessage = activeConversation.messages.filter(m => m.role === 'user').length === 0;
        
        // --- 移除不稳定的 'firstChunkReceived' 变量 ---

        // --- 开始修改: onChunk 回调 (修复占位符 bug) ---
        const onChunk = (textChunk: string) => {
            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;
                
                // !! 关键修复 !!
                // 我们不再依赖 'firstChunkReceived' 变量
                // 而是直接检查消息内容是否还是占位符
                const isFirst = lastMessage.content === '...';

                const newContent = isFirst
                    ? textChunk // <-- 替换 "..."
                    : lastMessage.content + textChunk; // <-- 追加
                
                const newIsAnswering = isFirst ? true : lastMessage.isAnswering;
                
                const updatedLastMessage = { 
                    ...lastMessage, 
                    content: newContent,
                    isAnswering: newIsAnswering
                };
                
                return {
                    ...conv,
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
        };
        // --- 结束修改 ---

        // 2. onTags 回调 (更新消息 knowledgeTags)
        const onTags = (tags: KnowledgeTag[]) => {
            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;

                const updatedLastMessage = { ...lastMessage, knowledgeTags: tags };
                return {
                    ...conv,
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
        };
        const onMindmap = (mindmapData: any) => {
            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;

                // 更新最后一个消息的 mindmap 字段
                const updatedLastMessage = { ...lastMessage, mindmap: mindmapData };
                return {
                    ...conv,
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
        };
        // 3. onThought 回调 (更新消息 reasoning)
        const onThought = (reasoningText: string) => {
            if (!reasoningText || reasoningText === "。") return; 

            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;

                const newReasoning = (lastMessage.reasoning === '思考中...')
                    ? reasoningText + " "
                    : (lastMessage.reasoning || "") + reasoningText + " ";

                const updatedLastMessage = { ...lastMessage, reasoning: newReasoning };
                return {
                    ...conv,
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
        };

        // 3.5 onTitleChunk 回调 (更新累积的标题)
        const onTitleChunk = (titleChunk: string) => {
            accumulatedTitle += titleChunk;
        };

        // 4. onDone 回调 (清理和设置最终标题)
        const onDone = () => {
            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;
                
                let updatedReasoning = lastMessage.reasoning;
                
                if (wasInterruptedRef.current) {
                    updatedReasoning = (updatedReasoning || "") + "\n\n--- (思考已停止) ---";
                }
                
                if (updatedReasoning === '思考中...') {
                    updatedReasoning = undefined;
                }

                const newTitle = isFirstUserMessage 
                    ? (accumulatedTitle.trim() || generateTitleFromQuery(query)) 
                    : conv.title;

                const updatedLastMessage = { ...lastMessage, reasoning: updatedReasoning };
                return {
                    ...conv,
                    title: newTitle, // <-- 在此处设置标题
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
            
            setLoadingConversationId(null);
            abortControllerRef.current = null;
        };

        // 5. onError 回调 (处理错误)
        const onError = (errorMessage: string) => {
            // 检查是否为我们定义的 401 错误
            if (errorMessage === "AUTH_401") {
                console.error("认证失效 (401)，在 useChat.onError 中捕获。");
                onAuthFailure(); // 调用从 App 传入的 openLoginForm
                
                // 只清理状态，不显示错误消息（因为登录框会弹出）
                setLoadingConversationId(null);
                abortControllerRef.current = null;
                return; // 终止此函数
            }

            // --- 如果不是 401，则执行原有的错误处理逻辑 ---
            setConversations(prev => prev.map(conv => {
                if (conv.id !== activeConversationId) return conv;
                const lastMessage = conv.messages[conv.messages.length - 1];
                if (!lastMessage || lastMessage.id !== modelMessageId) return conv;

                const errorContent = `抱歉，请求出错了: ${errorMessage}`;
                const errorReasoning = `思考时发生错误: ${errorMessage}`;
                
                const updatedLastMessage = { 
                    ...lastMessage, 
                    content: errorContent,
                    reasoning: errorReasoning
                };
                return {
                    ...conv,
                    messages: [...conv.messages.slice(0, -1), updatedLastMessage],
                };
            }));
            
            setLoadingConversationId(null);
            abortControllerRef.current = null;
        };
        // 6. 调用流式 API
        try {
            await streamAskQuestion(
                query,
                isFirstUserMessage,
                mindmap,
                abortControllerRef.current.signal,
                onChunk,
                onTags,
                onMindmap,
                onThought,
                onTitleChunk, // <-- 传递 onTitleChunk
                onDone,
                onError
            );
        } catch (error) {
            onError((error as Error).message || '一个未知的本地错误发生了');
        }

    }, [loadingConversationId, activeConversation, activeConversationId, onAuthFailure]);

    // 打断函数
    const interrupt = useCallback(() => {
        if (abortControllerRef.current) {
            wasInterruptedRef.current = true; 
            abortControllerRef.current.abort();
        }
    }, []);

    // 导出一个布尔值
    const isActiveConversationLoading = loadingConversationId === activeConversationId;

    return {
        conversations,
        activeConversation,
        isLoading: isActiveConversationLoading,
        loadConversations,
        startNewChat,
        selectConversation,
        sendMessage,
        interrupt,
    };
};