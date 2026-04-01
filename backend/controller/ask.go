package controller

import (
	"AgentBackend/model"
	"bufio"
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const APIKey = "sk-13b01da03101482389dd7928dba30c6f"

// generateID 生成13位随机ID
func generateID() string {
	bytes := make([]byte, 6) // 6字节 = 12个十六进制字符
	rand.Read(bytes)
	id := hex.EncodeToString(bytes)
	if len(id) > 13 {
		id = id[:13]
	}
	return id
}

func (c *Controller) Ask(ctx *gin.Context) {
	var data model.AskAPIRequest
	c.Logger.Debug("Received Ask API request: ", ctx.Request.Body)
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	// 获取用户ID (从session或JWT token中获取，这里假设已经有了获取用户ID的逻辑)
	userID := ctx.GetString("id") // 假设从中间件中获取
	if userID == "" {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": "用户未登录"})
		return
	}
	var history []model.HistoryMessage
	if !data.IsNewConversation {
		// 获取历史对话
		var latestConversation model.Conversation
		if err := c.Database.Where("user_id = ?", userID).Order("updated_at desc").First(&latestConversation).Error; err != nil {
			ctx.JSON(http.StatusNotFound, gin.H{"message": "未找到会话"})
			return
		}

		// 获取该会话的所有消息
		var messages []model.Message
		if err := c.Database.Where("conversation_id = ?", latestConversation.ID).Order("created_at asc").Find(&messages).Error; err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "获取历史消息失败"})
			return
		}
		c.Logger.Debugf("获取历史消息: %v", messages)

		for _, msg := range messages {
			// replace newline characters with literal \n in message content
			msg.Content = strings.ReplaceAll(msg.Content, "\n", "\\n ")
			// if msg.Role == model.RoleModel {
			// 	msg.Role = "assistant"
			// }
			history = append(history, model.HistoryMessage{
				Role:    msg.Role,
				Content: msg.Content,
			})
		}

	} else {
		history = []model.HistoryMessage{}
	}
	c.Logger.Debugf("历史消息: %s\n", history)
	var conversationID string
	var lastSession string

	// 处理会话逻辑
	if data.IsNewConversation {
		// 创建新会话
		conversationID = generateID()
		conversation := model.Conversation{
			ID:        conversationID,
			UserID:    userID,
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		}

		if err := c.Database.Create(&conversation).Error; err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "创建会话失败"})
			return
		}
	} else {
		// 获取最新的会话ID (这里需要根据具体业务逻辑来实现)
		var latestConversation model.Conversation
		if err := c.Database.Where("user_id = ?", userID).Order("updated_at desc").First(&latestConversation).Error; err != nil {
			// 如果没有找到会话，创建新会话
			conversationID = generateID()
			conversation := model.Conversation{
				ID:        conversationID,
				UserID:    userID,
				CreatedAt: time.Now(),
				UpdatedAt: time.Now(),
			}

			if err := c.Database.Create(&conversation).Error; err != nil {
				ctx.JSON(http.StatusInternalServerError, gin.H{"message": "创建会话失败"})
				return
			}
		} else {
			conversationID = latestConversation.ID
			lastSession = latestConversation.SessionID
			// 更新会话时间
			c.Database.Model(&latestConversation).Update("updated_at", time.Now())
		}
	}

	// 保存用户消息
	userMessage := model.Message{
		ID:                  generateID(),
		ConversationID:      conversationID,
		UserID:              userID,
		Role:                model.RoleUser,
		Content:             data.Question,
		AssociatedKnowledge: []model.Knowledge{}, // 空的知识点数组
		CreatedAt:           time.Now(),
		UpdatedAt:           time.Now(),
	}

	if err := c.Database.Create(&userMessage).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "保存用户消息失败"})
		return
	}

	// 调用 DashScope API（同步）
	content, knowledge, sessionID, profReason, mindmap, err := c.callDashScopeAPI(data.Question, lastSession, data.IsNewConversation)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "调用 API 失败"})
		c.Logger.Error("Error calling DashScope API: ", err)
		return
	}
	if data.IsNewConversation {
		// 如果不是新会话，更新会话的 SessionID
		if err := c.Database.Model(&model.Conversation{}).Where("id = ?", conversationID).Update("session_id", sessionID).Error; err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "更新会话失败"})
			return
		}
	}
	// 保存AI回复消息
	aiMessage := model.Message{
		ID:             generateID(),
		ConversationID: conversationID,
		UserID:         userID,
		Role:           model.RoleModel,
		Content:        content,
		Thoughts:       profReason,
		Mindmap:        mindmap,
		AssociatedKnowledge: func() []model.Knowledge {
			if data.IsNewConversation {
				return knowledge
			} else {
				return []model.Knowledge{} // 如果不是新会话，知识点可以为空或根据实际情况处理
			}
		}(),
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := c.Database.Create(&aiMessage).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "保存AI回复失败"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"conversation_id": conversationID,
		"response":        content,
		"knowledge":       knowledge,
		"prof_reason":     profReason,
		"mindmap":         mindmap,
	})
}

// AskStream 基于 SSE 的流式传输：持续转发 DashScope 的增量 thoughts（特别是“大模型 Professor”）和结束时的最终 text
func (c *Controller) AskStream(ctx *gin.Context) {
	// 1) 解析请求体
	var data model.AskAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	// 2) 鉴权用户
	userID := ctx.GetString("id")
	if userID == "" {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": "用户未登录"})
		return
	}

	// 3) 查询/创建会话
	var conversationID string
	var lastSession string
	if data.IsNewConversation {
		conversationID = generateID()
		conversation := model.Conversation{ID: conversationID, UserID: userID, CreatedAt: time.Now(), UpdatedAt: time.Now()}
		if err := c.Database.Create(&conversation).Error; err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "创建会话失败"})
			return
		}
	} else {
		var latestConversation model.Conversation
		if err := c.Database.Where("user_id = ?", userID).Order("updated_at desc").First(&latestConversation).Error; err != nil {
			// 无会话则创建
			conversationID = generateID()
			conversation := model.Conversation{ID: conversationID, UserID: userID, CreatedAt: time.Now(), UpdatedAt: time.Now()}
			if err := c.Database.Create(&conversation).Error; err != nil {
				ctx.JSON(http.StatusInternalServerError, gin.H{"message": "创建会话失败"})
				return
			}
		} else {
			conversationID = latestConversation.ID
			lastSession = latestConversation.SessionID
			c.Database.Model(&latestConversation).Update("updated_at", time.Now())
		}
	}

	// 4) 保存用户消息
	userMessage := model.Message{
		ID:                  generateID(),
		ConversationID:      conversationID,
		UserID:              userID,
		Role:                model.RoleUser,
		Content:             data.Question,
		AssociatedKnowledge: []model.Knowledge{},
		CreatedAt:           time.Now(),
		UpdatedAt:           time.Now(),
	}
	if err := c.Database.Create(&userMessage).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "保存用户消息失败"})
		return
	}

	// 5) 准备 SSE 响应头
	header := ctx.Writer.Header()
	header.Set("Content-Type", "text/event-stream")
	header.Set("Cache-Control", "no-cache")
	header.Set("Connection", "keep-alive")
	header.Set("X-Accel-Buffering", "no") // 关闭反向代理缓冲

	flusher, ok := ctx.Writer.(http.Flusher)
	if !ok {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "当前服务器不支持流式传输"})
		return
	}

	// 帮助函数：发送 SSE 事件并立即刷新
	send := func(event string, payload interface{}) {
		ctx.SSEvent(event, payload)
		flusher.Flush()
	}

	// 6) 连接 DashScope SSE，并转发增量
	var finalContent string
	var finalKnowledge []model.Knowledge
	var upstreamSessionID string
	var finalMindmap string
	// 聚合思考内容与标题
	var professorReasoningBuilder strings.Builder // 大模型 Professor 的 reasoningContent 汇总
	var professorResultBuilder strings.Builder    // 大模型 Professor 的 result 汇总（如有）
	var summarizeTitleBuilder strings.Builder     // Summarize 节点汇总标题

	err := c.streamDashScope(ctx, data.Question, lastSession, data.IsNewConversation, data.NeedMindMap, func(chunk dashScopeSSEChunk) {
		// 更新会话 session_id（首次拿到时）
		if upstreamSessionID == "" && chunk.Output.SessionID != "" {
			upstreamSessionID = chunk.Output.SessionID
			if err := c.Database.Model(&model.Conversation{}).Where("id = ?", conversationID).Update("session_id", upstreamSessionID).Error; err == nil {
				// 通知前端会话ID（可选）
				send("session", gin.H{"session_id": upstreamSessionID, "conversation_id": conversationID})
			}
		}

		// 转发“大模型 Professor”的思考过程/增量输出
		for _, t := range chunk.Output.Thoughts {
			thought, ok := parseThought(t.Response)
			if !ok {
				continue
			}
			if thought.NodeName == "大模型 Professor" && thought.NodeType == "LLM" {
				// 解析 nodeResult 中的 reasoningContent/result（若存在）
				res := parseNodeResult(thought.NodeResult)
				reasoning := res.ReasoningContent
				partial := res.Result
				if reasoning == "" && partial == "" {
					// 跳过空负载的事件
					continue
				}
				// 聚合到内存（用于最终入库）
				if reasoning != "" {
					professorReasoningBuilder.WriteString(reasoning)
				}
				if partial != "" {
					professorResultBuilder.WriteString(partial)
				}
				// 为流式渲染提供临时闭合的 Markdown，缓解未闭合围栏导致的抖动
				reasoningBalanced := balanceMarkdown(reasoning)
				partialBalanced := balanceMarkdown(partial)
				send("professor_thought", gin.H{
					"status":       thought.NodeStatus,
					"reasoning":    reasoning,
					"partial_text": partial,
					// 额外字段：临时闭合后的渲染内容（前端可选用以降低错乱）
					"reasoning_balanced":    reasoningBalanced,
					"partial_text_balanced": partialBalanced,
				})
			}
			// 转发 Summarize 大模型的增量输出（仅 thoughts 中出现）
			if thought.NodeName == "Summarize" && thought.NodeType == "LLM" {
				res := parseNodeResult(thought.NodeResult)
				reasoning := res.ReasoningContent
				partial := res.Result
				if reasoning == "" && partial == "" {
					continue
				}
				// Summarize 的 result 作为标题增量，聚合起来
				if partial != "" {
					summarizeTitleBuilder.WriteString(partial)
				}
				reasoningBalanced := balanceMarkdown(reasoning)
				partialBalanced := balanceMarkdown(partial)
				send("summarize_thought", gin.H{
					"status":                thought.NodeStatus,
					"reasoning":             reasoning,
					"partial_text":          partial,
					"reasoning_balanced":    reasoningBalanced,
					"partial_text_balanced": partialBalanced,
				})
			}
		}

		// 如果有最终 text（只在最后一个分片出现），缓存下来，稍后做入库和最终事件
		if strings.TrimSpace(chunk.Output.Text) != "" {
			// DashScope 将 text 内又包了一层 JSON，形如 {"content":"...","knowledge":[...]}
			type dashScopeContent struct {
				Content    string            `json:"content"`
				Knowledge  []model.Knowledge `json:"knowledge"`
				ProfReason string            `json:"prof_reason"`
				Mindmap    string            `json:"mindmap"`
			}
			var parsed dashScopeContent
			if err := json.Unmarshal([]byte(chunk.Output.Text), &parsed); err == nil {
				// 过滤知识点有效性
				valid := make([]model.Knowledge, 0, len(parsed.Knowledge))
				for _, k := range parsed.Knowledge {
					var dbKnowledge model.Knowledge
					q := c.Database.Preload("Dependencies").First(&dbKnowledge, "id = ? AND title = ?", k.ID, k.Title)
					if q.Error == nil && q.RowsAffected > 0 {
						valid = append(valid, dbKnowledge)
					}
				}
				finalContent = parsed.Content
				if data.IsNewConversation {
					finalKnowledge = valid
				} else {
					finalKnowledge = []model.Knowledge{}
				}
				// 如果返回中包含 mindmap 或 prof_reason，则缓存
				if parsed.Mindmap != "" {
					// store mindmap for final save/return
					finalMindmap = parsed.Mindmap
				}
				// 如果上游返回 prof_reason，这里的 prof_reason 与 Thoughts 等价；我们 prefer using the aggregated professorReasoningBuilder
			} else {
				c.Logger.Errorf("解析 DashScope 最终文本失败: %v | 原始: %s", err, chunk.Output.Text)
			}
		}
	})

	if err != nil {
		// 上游错误，发送错误事件并结束
		send("error", gin.H{"message": "调用上游接口失败", "detail": err.Error()})
		return
	}

	// 7) 保存 AI 回复消息（在流结束后）
	if finalContent != "" {
		// 仅保存 Professor 的 reasoning 内容为纯文本，不保存为 JSON
		professorReasoning := strings.TrimSpace(professorReasoningBuilder.String())

		aiMessage := model.Message{
			ID:                  generateID(),
			ConversationID:      conversationID,
			UserID:              userID,
			Role:                model.RoleModel,
			Content:             finalContent,
			Thoughts:            professorReasoning,
			Mindmap:             finalMindmap,
			AssociatedKnowledge: finalKnowledge,
			CreatedAt:           time.Now(),
			UpdatedAt:           time.Now(),
		}
		if err := c.Database.Create(&aiMessage).Error; err != nil {
			send("error", gin.H{"message": "保存AI回复失败"})
			return
		}
	}

	// 7.1) 更新会话标题（使用 Summarize 的 result）
	rawTitle := strings.TrimSpace(summarizeTitleBuilder.String())
	if rawTitle != "" {
		title := sanitizeConversationTitle(rawTitle)
		if err := c.Database.Model(&model.Conversation{}).
			Where("id = ?", conversationID).
			Update("title", title).Error; err != nil {
			// 不致命错误，记录日志即可
			c.Logger.Errorf("更新会话标题失败: %v", err)
		} else {
			send("title", gin.H{"conversation_id": conversationID, "title": title})
		}
	}

	// 8) 向前端发送最终事件，包含完整内容与知识点
	send("final", gin.H{
		"conversation_id": conversationID,
		"text":            finalContent,
		"knowledge":       finalKnowledge,
		"prof_reason":     strings.TrimSpace(professorReasoningBuilder.String()),
		"mindmap":         finalMindmap,
	})
}

// ---- 上游 DashScope SSE 解析与辅助结构 ----

// 与上游 SSE 分片匹配的简化结构（包含 thoughts 与 text）
type dashScopeSSEChunk struct {
	Output struct {
		SessionID    string `json:"session_id"`
		FinishReason string `json:"finish_reason"`
		Text         string `json:"text"`
		Thoughts     []struct {
			Response string `json:"response"`
		} `json:"thoughts"`
	} `json:"output"`
	RequestID string `json:"request_id"`
}

type parsedThought struct {
	NodeName     string `json:"nodeName"`
	NodeType     string `json:"nodeType"`
	NodeStatus   string `json:"nodeStatus"`
	NodeID       string `json:"nodeId"`
	NodeExecTime string `json:"nodeExecTime"`
	NodeResult   string `json:"nodeResult"` // 再包一层 JSON 字符串
}

type nodeResultDetail struct {
	Result           string `json:"result"`
	ReasoningContent string `json:"reasoningContent"`
}

func parseThought(jsonStr string) (parsedThought, bool) {
	var t parsedThought
	if err := json.Unmarshal([]byte(jsonStr), &t); err != nil {
		return t, false
	}
	return t, true
}

func parseNodeResult(jsonStr string) nodeResultDetail {
	// 为空或非 JSON 时，返回空结构
	if strings.TrimSpace(jsonStr) == "" {
		return nodeResultDetail{}
	}
	var r nodeResultDetail
	_ = json.Unmarshal([]byte(jsonStr), &r)
	return r
}

// 连接上游 SSE，按事件回调处理
func (c *Controller) streamDashScope(ctx *gin.Context, prompt, sessionid string, isFirstTalk bool, needMap bool, onChunk func(dashScopeSSEChunk)) error {
	// 组装请求
	requestBody := model.DashScopeRequest{}
	requestBody.Input.Prompt = prompt
	requestBody.Input.SessionID = sessionid
	requestBody.Input.BizParams.Question = prompt
	requestBody.Input.BizParams.IsFirstTalk = isFirstTalk
	requestBody.Parameters.IncrementalOutput = true
	requestBody.Parameters.HasThoughts = true
	requestBody.Input.BizParams.NeedMap = needMap
	c.Logger.Debugf("DashScope API 请求体: %+v", requestBody)

	jsonData, err := json.Marshal(requestBody)
	if err != nil {
		return fmt.Errorf("序列化请求失败: %v", err)
	}

	req, err := http.NewRequest("POST", "https://dashscope.aliyuncs.com/api/v1/apps/f3a5e78d4e7f4e4891a2a1f58811d426/completion", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("创建请求失败: %v", err)
	}
	req.Header.Set("Authorization", "Bearer "+APIKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "AgentBackend/1.0")
	req.Header.Set("X-DashScope-SSE", "enable")

	client := &http.Client{Timeout: 0} // SSE 不设置超时
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("发送请求失败: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("上游返回状态码 %d, 响应: %s", resp.StatusCode, string(b))
	}

	// 解析 SSE：读取以空行分隔的 data: … 事件
	reader := bufio.NewReader(resp.Body)
	var buf strings.Builder
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			if err == io.EOF {
				break
			}
			return fmt.Errorf("读取上游流失败: %v", err)
		}

		// 去掉 BOM 或前后空白
		line = strings.TrimRight(line, "\r\n")
		if strings.HasPrefix(line, "data:") {
			// 取 data: 之后的内容（可能前方有一个空格）
			payload := strings.TrimSpace(strings.TrimPrefix(line, "data:"))
			buf.WriteString(payload)
		} else if strings.TrimSpace(line) == "" { // 空行：一个事件结束
			raw := strings.TrimSpace(buf.String())
			buf.Reset()
			if raw == "" {
				continue
			}
			var chunk dashScopeSSEChunk
			if err := json.Unmarshal([]byte(raw), &chunk); err != nil {
				c.Logger.Errorf("解析上游分片失败: %v | 原始: %s", err, raw)
				continue
			}
			onChunk(chunk)
		}
		// 其他前缀（如 event: ）忽略
	}
	return nil
}

func (c *Controller) callDashScopeAPI(prompt string, sessionid string, isFirstTalk bool) (string, []model.Knowledge, string, string, string, error) {
	requestBody := model.DashScopeRequest{}
	requestBody.Input.Prompt = prompt
	requestBody.Input.SessionID = sessionid
	requestBody.Input.BizParams.Question = prompt
	requestBody.Input.BizParams.IsFirstTalk = isFirstTalk
	requestBody.Parameters.IncrementalOutput = true
	requestBody.Parameters.HasThoughts = true
	c.Logger.Debugf("DashScope API 请求体: %+v", requestBody)
	jsonData, err := json.Marshal(requestBody)
	if err != nil {
		return "", nil, "", "", "", fmt.Errorf("序列化请求失败: %v", err)
	}

	// 创建 HTTP 请求
	req, err := http.NewRequest("POST", "https://dashscope.aliyuncs.com/api/v1/apps/f3a5e78d4e7f4e4891a2a1f58811d426/completion", bytes.NewBuffer(jsonData))
	if err != nil {
		return "", nil, "", "", "", fmt.Errorf("创建请求失败: %v", err)
	}

	// 设置请求头
	req.Header.Set("Authorization", "Bearer "+APIKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "AgentBackend/1.0")
	req.Header.Set("X-DashScope-SSE", "enable")

	// 发送请求
	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", nil, "", "", "", fmt.Errorf("发送请求失败: %v", err)
	}
	defer resp.Body.Close()

	// 读取响应
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", nil, "", "", "", fmt.Errorf("读取响应失败: %v", err)
	}

	// 检查响应状态码
	if resp.StatusCode != http.StatusOK {
		return "", nil, "", "", "", fmt.Errorf("API 返回错误状态码: %d, 响应: %s", resp.StatusCode, string(body))
	}

	// 解析响应
	var dashScopeResp model.DashScopeResponse
	c.Logger.Debugf("DashScope API 响应状态码: %d", resp.StatusCode)
	c.Logger.Debugf("DashScope API 响应头: %+v", resp.Header)
	c.Logger.Debugf("DashScope API 响应体: %s", body)
	if err := json.Unmarshal(body, &dashScopeResp); err != nil {
		return "", nil, "", "", "", fmt.Errorf("解析响应失败: %v", err)
	}
	c.Logger.Debugf("DashScope API 响应: %+v", dashScopeResp)
	type dashScopeContent struct {
		Content    string            `json:"content"`
		Knowledge  []model.Knowledge `json:"knowledge"`
		ProfReason string            `json:"prof_reason"`
		Mindmap    string            `json:"mindmap"`
	}
	var parsed dashScopeContent
	// 解析 DashScope 响应的文本内容
	if err := json.Unmarshal([]byte(dashScopeResp.Output.Text), &parsed); err != nil {
		c.Logger.Errorf("DashScope 响应文本: %s", dashScopeResp.Output.Text)
		return "", nil, "", "", "", fmt.Errorf("解析 DashScope 响应文本内容失败: %v", err)
	}
	// 验证知识点是否存在，过滤掉不存在的知识点
	var validKnowledge []model.Knowledge
	for _, knowledge := range parsed.Knowledge {
		var dbKnowledge model.Knowledge
		err := c.Database.Preload("Dependencies").First(&dbKnowledge, "id = ? AND title = ?", knowledge.ID, knowledge.Title)
		if err.Error == nil && err.RowsAffected > 0 {
			// 知识点存在，添加到有效列表中
			validKnowledge = append(validKnowledge, dbKnowledge)
		}
	}
	parsed.Knowledge = validKnowledge
	return parsed.Content, parsed.Knowledge, dashScopeResp.Output.SessionID, parsed.ProfReason, parsed.Mindmap, nil
}

type Knowledge struct {
	ID    string `json:"id"`
	Title string `json:"title"`
}

// ---- 辅助工具函数：Markdown 修复与标题清洗 ----

// balanceMarkdown 尝试为不完整的 Markdown 片段做临时闭合，
// 以缓解流式渲染过程中由于围栏/反引号未闭合造成的样式错乱。
func balanceMarkdown(s string) string {
	if s == "" {
		return s
	}
	// 基于原始字符串进行计数，避免追加后统计失真
	orig := s
	// 统计三反引号围栏数量，若为奇数则补一个闭合围栏
	triple := strings.Count(orig, "```")
	if triple%2 == 1 {
		s += "\n```"
	}
	// 去掉三反引号后统计单反引号数量（更接近行内代码的计数）
	tmp := strings.ReplaceAll(orig, "```", "")
	inline := strings.Count(tmp, "`")
	if inline%2 == 1 {
		s += "`"
	}
	return s
}

// sanitizeConversationTitle 将 Summarize 的结果清洗为简短可用的会话标题。
func sanitizeConversationTitle(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return s
	}
	// 仅取首行，去掉 Markdown 标题符
	if idx := strings.IndexByte(s, '\n'); idx >= 0 {
		s = s[:idx]
	}
	s = strings.TrimSpace(s)
	s = strings.TrimLeft(s, "# ")
	// 去除常见 Markdown 符号
	replacers := []struct{ old, new string }{
		{"```", ""}, {"`", ""}, {"*", ""}, {"_", ""},
	}
	for _, r := range replacers {
		s = strings.ReplaceAll(s, r.old, r.new)
	}
	// 合并多余空白
	s = strings.Join(strings.Fields(s), " ")
	// 限制长度
	runes := []rune(s)
	if len(runes) > 50 {
		s = string(runes[:50])
	}
	return s
}
