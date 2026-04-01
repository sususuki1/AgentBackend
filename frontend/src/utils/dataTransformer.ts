// src/utils/dataTransformer.ts

import type { Conversation, Message, KnowledgeTag } from '../App'; // 导入前端的类型定义

// 定义后端返回的数据类型，以便类型检查
interface BackendMessage {
    ID: string;
    Role: 'user' | 'model' | 'assistant'; // 后端可能返回 assistant，需要归一化
    Content: string;
    CreatedAt: string;
    AssociatedKnowledge: any; // [修改] 将类型改为 any，因为它可能不是字符串
    Thoughts: any; // [新] 补充后端返回的思考过程字段，使用 any 保证兼容性
    Mindmap: any; // --- [新] 添加 Mindmap 字段 ---
}

interface BackendConversation {
    ID: string;
    UserID: string;
    Title?: string; // 后端会返回 Title，用于渲染对话列表标题
    Messages: BackendMessage[];
    CreatedAt: string;
    UpdatedAt: string;
}

/**
 * 将从后端获取的对话历史数据转换为前端需要的格式
 * @param backendConversations - 从 API 获取的原始对话数组
 * @returns 格式化后的对话数组
 */
export const transformConversations = (backendConversations: BackendConversation[]): Conversation[] => {
    if (!backendConversations) {
        return [];
    }

    const transformed = backendConversations.map(backendConv => {
        // 1. 对消息按创建时间进行升序排序，确保对话顺序正确
        const sortedMessages = backendConv.Messages.sort(
            (a, b) => new Date(a.CreatedAt).getTime() - new Date(b.CreatedAt).getTime()
        );

        // 2. 将后端的 Message 格式转换为前端的 Message 格式
        const frontendMessages: Message[] = sortedMessages.map(backendMsg => {
            let knowledgeTags: KnowledgeTag[] = [];
            // 统一后端角色到前端角色命名（assistant -> model）
            const role: 'user' | 'model' = backendMsg.Role === 'assistant' ? 'model' : backendMsg.Role;
            
            // --- [核心修改] 开始 ---
            // 增强了解析逻辑，以处理不规范的数据
            const rawKnowledge = backendMsg.AssociatedKnowledge;
            let parsedKnowledge: any;

            if (typeof rawKnowledge === 'object' && rawKnowledge !== null) {
                // 情况1: 如果数据已经是对象，直接使用
                parsedKnowledge = rawKnowledge;
            } else if (typeof rawKnowledge === 'string' && rawKnowledge.trim()) {
                // 情况2: 如果数据是非空字符串，则尝试解析
                try {
                    parsedKnowledge = JSON.parse(rawKnowledge);
                } catch (e) {
                    console.error(`Failed to parse AssociatedKnowledge string: "${rawKnowledge}"`, e);
                    parsedKnowledge = []; // 解析失败则置为空数组
                }
            } else {
                // 情况3: 如果是空字符串、null 或 undefined，则视为空数组
                parsedKnowledge = [];
            }

            // 确保 parsedKnowledge 是一个数组并且内容有效，再进行转换
            if (Array.isArray(parsedKnowledge) && parsedKnowledge.length > 0 && parsedKnowledge[0]?.ID !== "None") {
                knowledgeTags = parsedKnowledge.map(tag => ({
                    id: tag.ID,
                    name: tag.Title,
                    content: tag.Content
                }));
            }
            // --- [核心修改] 结束 ---
            
            return {
                id: backendMsg.ID,
                role,
                content: backendMsg.Content,
                timestamp: backendMsg.CreatedAt,
                knowledgeTags: knowledgeTags,
                reasoning: backendMsg.Thoughts, // [新] 映射思考过程到 reasoning 字段
                mindmap: backendMsg.Mindmap || null, // --- [新] 映射思维导图数据 ---
            };
        });

        // 3. 聚合所有消息中的知识点标签，去重
        const allTags: KnowledgeTag[] = frontendMessages
            .flatMap(msg => msg.knowledgeTags || [])
            .filter(tag => tag && tag.id && tag.name);
        // 按 id 去重
        const uniqueTagsMap = new Map<string, KnowledgeTag>();
        allTags.forEach(tag => {
            if (!uniqueTagsMap.has(tag.id)) {
                uniqueTagsMap.set(tag.id, tag);
            }
        });
        const aggregatedKnowledgeTags = Array.from(uniqueTagsMap.values());

        // 4. 为对话生成一个标题（例如，使用第一个用户消息的内容）
        const firstUserMessage = frontendMessages.find(m => m.role === 'user');
        const backendTitle = (backendConv.Title || '').trim();
        const title = backendTitle
            ? backendTitle
            : (firstUserMessage 
                ? (firstUserMessage.content.length > 25 ? firstUserMessage.content.substring(0, 25) + '...' : firstUserMessage.content)
                : '历史对话'); // 如果没有用户消息，提供一个默认标题

        // 5. 组装成前端的 Conversation 对象
        return {
            id: backendConv.ID,
            userId: backendConv.UserID,
            title: title,
            messages: frontendMessages,
            knowledgeTags: aggregatedKnowledgeTags, // 修正：聚合后的知识点标签
            createdAt: backendConv.CreatedAt,
            updatedAt: backendConv.UpdatedAt,
        };
    });

    // 6. 让整个对话列表按更新时间降序排列，最新的对话在最前面
    return transformed.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
};