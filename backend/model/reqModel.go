package model

// >>> /api/v1/user/login >>>
type UserLoginAPIRequest struct {
	Username string `json:"username" example:"username" binding:"required"` // 用户名
	Password string `json:"password" example:"password" binding:"required"` // 用户密码
}

type UserLoginAPIOK struct {
	Message string `json:"message" example:"登录成功！"`
}

type UserLoginAPIBadRequest struct {
	Message string `json:"message" example:"用户名或密码错误！"`
}

// <<< /api/v1/user/login <<<

// >>> /api/v1/user/logout >>>
type UserLogoutAPIOK struct {
	Message string `json:"message" example:"已成功退出登录！"`
}

// <<< /api/v1/user/logout <<<

// >>> /api/v1/user/register >>>
type UserRegisterAPIRequest struct {
	Username     string `json:"username" example:"john_doe" binding:"required"`    // 用户名
	Password     string `json:"password" example:"password123" binding:"required"` // 密码
	AvatarBase64 string `json:"avatar_base64" example:"data:image/png;base64,..."` // 头像Base64
}

// <<< /api/v1/user/register <<<

// >>> /api/v1/ask >>>
type AskAPIRequest struct {
	Question          string `json:"question" example:"What is the capital of France?" binding:"required"` // 用户提问
	IsNewConversation bool   `json:"is_new_conversation" example:"true"`                                   // 是否为新会话
	NeedMindMap       bool   `json:"mindmap" example:"false"`                                              // 是否需要思维导图
}

type HistoryMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type DashScopeRequest struct {
	Input struct {
		Messages  []HistoryMessage `json:"messages,omitempty"`
		SessionID string           `json:"session_id,omitempty"` // 可选，当前会话ID
		Prompt    string           `json:"prompt"`
		BizParams struct {
			Question    string `json:"question"`
			IsFirstTalk bool   `json:"isFirstTalk"`
			NeedMap     bool   `json:"needMap"`
			// History  string `json:"history,omitempty"` // 可选，历史对话
		} `json:"biz_params"`
	} `json:"input"`
	Parameters struct {
		IncrementalOutput bool `json:"incremental_output"`
		HasThoughts       bool `json:"has_thoughts"`
	} `json:"parameters,omitempty"`
	Debug map[string]interface{} `json:"debug,omitempty"`
}

type DashScopeResponse struct {
	Output struct {
		FinishReason string `json:"finish_reason"`
		Text         string `json:"text"`
		SessionID    string `json:"session_id"`
	} `json:"output"`
	Usage struct {
		Models []struct {
			InputTokens  int    `json:"input_tokens"`
			OutputTokens int    `json:"output_tokens"`
			ModelID      string `json:"model_id"`
		} `json:"models"`
	} `json:"usage"`
}

type AskAPIResponse struct {
	Content   string      `json:"content"`
	Knowledge []Knowledge `json:"knowledge"`
}

// <<< /api/v1/ask <<<

// >>> /api/v1/ask/history >>>
type GetHistoryByUserIDAPIResponse struct {
	History ChatHistory `json:"history"`
}

type ChatHistory struct {
	Conversations []Conversation `json:"conversations"` // 会话列表
}

// <<< /api/v1/ask/history <<<

// >>> /api/v1/knowledge/list >>>
type ListKnowledgeAPIRequest struct {
	Id      string `json:"id" example:"12345"`            // 知识点ID
	Keyword string `json:"keyword" example:"Math"`        // 关键词
	Origin  string `json:"origin" example:"高等数学"`         // 知识点来源
	Chapter int    `json:"chapter,omitempty" example:"1"` // 章节（可选）
	Section int    `json:"section,omitempty" example:"2"` // 小节（可选）
}

type ListKnowledgeAPIResponse struct {
	Knowledge []Knowledge `json:"knowledge"` // 知识点列表
}

// <<< /api/v1/knowledge/list <<<

// >>> /api/v1/problem/byknowledge >>>
type ListAssociatedProblemsAPIRequest struct {
	KnowledgeID    string `json:"knowledge_id" example:"12345" binding:"required"`   // 知识ID
	KnowledgeTitle string `json:"knowledge_title" example:"Math" binding:"required"` // 知识名称
}

type ListAssociatedProblemsAPIResponse struct {
	Problems []Problems `json:"problems"` // 关联的习题列表
}

// <<< /api/v1/problem/byknowledge <<<

// >>> /api/v1/problem/list >>>
type ListProblemByIdAPIRequest struct {
	ID string `json:"id" example:"12345" binding:"required"` // 习题ID
}

type ListProblemByIdAPIResponse struct {
	Problem Problems `json:"problem"`
}

// <<< /api/v1/problem/list <<<

// >>> /api/v1/example/list >>>
type ListExampleByIdAPIRequest struct {
	ID string `json:"id" example:"12345" binding:"required"` // 例题ID
}
type ListExampleByIdAPIResponse struct {
	Example Examples `json:"example"`
}

// <<< /api/v1/example/list <<<

// >>> /api/v1/example/byknowledge >>>
type ListAssociatedExamplesAPIRequest struct {
	KnowledgeID    string `json:"knowledge_id" example:"12345" binding:"required"`   // 知识ID
	KnowledgeTitle string `json:"knowledge_title" example:"Math" binding:"required"` // 知识名称
}
type ListAssociatedExamplesAPIResponse struct {
	Examples []Examples `json:"examples"` // 关联的例题列表
}

// <<< /api/v1/example/byknowledge <<<

// >>> /api/v1/user/avatar >>>
type UploadAvatarImageAPIRequest struct {
	AvatarImage string `json:"avatar_image" example:"base64_encoded_image_data" binding:"required"` // 头像图片的Base64编码
}

type UploadAvatarImageAPIOK struct {
	Message   string `json:"message" example:"头像上传成功！"`
	AvatarURL string `json:"avatar_url" example:"http://example.com/avatar.jpg"` // 新头像的URL
}

type UploadAvatarImageAPIBadRequest struct {
	Message string `json:"message" example:"头像上传失败！"`
}

// <<< /api/v1/user/avatar <<<

// >>> /api/v1/ask/conversation >>>
type DeleteConversationAPIRequest struct {
	ID string `json:"id" example:"12345" binding:"required"` // 会话ID
}

type DeleteConversationAPIOK struct {
	Message string `json:"message" example:"会话已成功删除！"`
}

type DeleteConversationAPIBadRequest struct {
	Message string `json:"message" example:"会话删除失败！"`
}

// <<< /api/v1/ask/conversation >>>

// >>> /api/v1/ask/message >>>
type DeleteMessageAPIRequest struct {
	ID             string `json:"id" example:"12345" binding:"required"`              // 消息ID
	ConversationID string `json:"conversation_id" example:"67890" binding:"required"` // 会话ID
}

type DeleteMessageAPIOK struct {
	Message string `json:"message" example:"消息已成功删除！"`
}

type DeleteMessageAPIBadRequest struct {
	Message string `json:"message" example:"消息删除失败！"`
}

// <<< /api/v1/ask/message >>>
