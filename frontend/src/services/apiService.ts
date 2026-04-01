// src/services/apiService.ts

/**
 * 与后端 API 交互的服务
 */

export interface KnowledgeTag { id: string; name:string; content: string; }

// 这是非流式 API 需要的类型
export interface AskQuestionResult { 
  responseText: string; 
  knowledgeTags: KnowledgeTag[]; 
}

// 这是后端在 *最终* JSON 消息中发送的知识点结构
interface ApiKnowledgeTag { 
    ID: string; 
    Title: string; 
    Content: string;
    // ... (以及 "Dependencies" 等其他字段)
}


// -----------------------------------------------------------------
// --- 流式 API 请求函数 (已修正SSE解析逻辑) ---
// -----------------------------------------------------------------

export async function streamAskQuestion(
  query: string,
  isNewConversation: boolean,
  mindmap: boolean,
  signal: AbortSignal,
  onChunk: (textChunk: string) => void,
  onTags: (tags: KnowledgeTag[]) => void,
  onMindmap: (mindmapData: any) => void,
  onThought: (reasoningText: string) => void,
  // --- 开始修改: 添加 onTitleChunk 回调 ---
  onTitleChunk: (titleChunk: string) => void,
  // --- 结束修改 ---
  onDone: () => void,
  onError: (errorMessage: string) => void
) {
  const apiEndpoint = 'https://agent.231017.xyz/api/v1/ask/stream'; 
  
  try {
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        question: query,
        is_new_conversation: isNewConversation,
        mindmap: mindmap, // <-- 在此处添加新字段
      }),
      signal: signal,
    });

    // --- 开始修改: 切换为 ONERROR 逻辑 ---
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 401) {
        // 这个函数调用 onError 并 RETURN (返回)
        onError("AUTH_401"); 
        return; 
      }
      // 其他错误仍然抛出
      throw new Error(
        `服务器响应了错误状态 ${response.status}: ${errorData.message || response.statusText}`
      );
    }
    // --- 结束修改 ---

    if (!response.body) {
      throw new Error('响应体为空');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    
    // --- 开始修改: 更新SSE解析逻辑以识别 event: ---
    let eventType = ""; // 用于存储当前事件类型

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; 

      for (const line of lines) {
        
        if (line.trim() === '') {
            eventType = ""; // 重置事件类型
            continue;
        }
        
        // 1. 捕获事件类型
        if (line.startsWith('event:')) {
            eventType = line.substring(6).trim();
            continue; // 继续到下一行读取 data:
        }

        // 2. 捕获数据
        if (line.startsWith('data:')) {
            const jsonString = line.substring(5).trim();
            if (jsonString === "") continue;

            try {
              const chunk = JSON.parse(jsonString);

              // 3. 根据事件类型路由数据
              switch (eventType) {
                case 'summarize_thought':
                  if (chunk.partial_text) {
                    onTitleChunk(chunk.partial_text); // <-- 调用新的回调
                  }
                  break;
                
                case 'professor_thought':
                  if (chunk.reasoning) {
                    onThought(chunk.reasoning);
                  }
                  // 只有 professor_thought 的 partial_text 才是回答
                  // !! 关键: 过滤掉空的 partial_text !!
                  if (chunk.partial_text && chunk.partial_text.length > 0) { 
                    onChunk(chunk.partial_text);
                  }
                  break;
                
                case 'final':
                  let receivedData = false; // 标记是否收到了 'final' 数据

                  if (chunk.knowledge && Array.isArray(chunk.knowledge)) {
                    const mappedTags: KnowledgeTag[] = (chunk.knowledge || []).map((tag: ApiKnowledgeTag) => ({
                      id: tag.ID,
                      name: tag.Title,
                      content: tag.Content || '',
                    }));
                    onTags(mappedTags);
                    receivedData = true;
                  }

                  if (chunk.mindmap) {
                    onMindmap(chunk.mindmap); // <-- 调用新的回调
                    receivedData = true;
                  }
                  
                  // 只要收到了 knowledge 或 mindmap，就认为流结束
                  if (receivedData) {
                    onDone();
                    return; // 流结束
                  }
                  break;

                // 忽略 'session' 和其他
                case 'session':
                default:
                  break; 
              }

            } catch (error) {
              console.warn('无法解析流中的 data JSON 块:', line, error);
            }
            
            // 重置 eventType 以准备下一个事件块
            eventType = ""; 
        }
      }
    }
    // --- 结束修改 ---
    
    onDone();

  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.log('流式请求被用户中止');
      onDone();
    } else {
      console.error('流式 API 请求失败:', error);
      onError(error.message || '一个未知错误发生了');
    }
  }
}