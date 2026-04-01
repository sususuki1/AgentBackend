// backend/controller/voicechat.go
package controller

import (
	"AgentBackend/util/rtctoken"
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	volcbase "github.com/volcengine/volc-sdk-golang/base"
)

/********** 固定配置（与现有保持一致） **********/
const (
	rtcAppID            = "69085137b1e79b0176d8616f"
	rtcTaskID           = "ChatTask01"
	rtcBotUserID        = "ChatBot01"
	rtcDefaultRoomID    = "ChatRoom01"
	rtcWelcomeMessage   = "你好呀，我是你最好的朋友小智。在学习高数的过程中如果遇到了什么有趣的问题，可以和我一起探讨哦~"
	rtcVoiceChatVersion = "2024-12-01"
	rtcServiceHost      = "rtc.volcengineapi.com"
	rtcServiceRegion    = "cn-beijing"
)

/********** 实体定义（沿用原结构，便于 StartVoiceChat 直传） **********/
type volcStartVoiceChatBody struct {
	AppID       string              `json:"AppId"`
	RoomID      string              `json:"RoomId"`
	TaskID      string              `json:"TaskId"`
	AgentConfig volcAgentConfig     `json:"AgentConfig"`
	Config      volcVoiceChatConfig `json:"Config"`
}

type volcAgentConfig struct {
	TargetUserID                    []string `json:"TargetUserId"`
	WelcomeMessage                  string   `json:"WelcomeMessage"`
	UserID                          string   `json:"UserId"`
	EnableConversationStateCallback bool     `json:"EnableConversationStateCallback"`
}

type volcVoiceChatConfig struct {
	ASRConfig     volcASRConfig `json:"ASRConfig"`
	TTSConfig     volcTTSConfig `json:"TTSConfig"`
	LLMConfig     volcLLMConfig `json:"LLMConfig"`
	InterruptMode int           `json:"InterruptMode"`
}

type volcASRConfig struct {
	Provider       string                `json:"Provider"`
	ProviderParams volcASRProviderParams `json:"ProviderParams"`
}
type volcASRProviderParams struct {
	Mode    string `json:"Mode"`
	AppID   string `json:"AppId"`
	Cluster string `json:"Cluster"`
}

type volcTTSConfig struct {
	Provider       string                `json:"Provider"`
	ProviderParams volcTTSProviderParams `json:"ProviderParams"`
	ResourceID     string                `json:"ResourceId"`
}
type volcTTSProviderParams struct {
	App   volcTTSAppConfig   `json:"app"`
	Audio volcTTSAudioConfig `json:"audio"`
}
type volcTTSAppConfig struct {
	AppID string `json:"appid"`
	Token string `json:"token"`
}
type volcTTSAudioConfig struct {
	VoiceType  string `json:"voice_type"`
	SpeechRate int    `json:"speech_rate"`
}

type volcLLMConfig struct {
	Mode           string           `json:"Mode"`
	EndPointID     string           `json:"EndPointId"`
	SystemMessages []string         `json:"SystemMessages"`
	VisionConfig   volcVisionConfig `json:"VisionConfig"`
	ThinkingType   string           `json:"ThinkingType"`
}
type volcVisionConfig struct {
	Enable bool `json:"Enable"`
}

type volcAPIResponse struct {
	ResponseMetadata volcResponseMetadata `json:"ResponseMetadata"`
	Result           json.RawMessage      `json:"Result"`
}
type volcResponseMetadata struct {
	RequestID string        `json:"RequestId"`
	Action    string        `json:"Action"`
	Version   string        `json:"Version"`
	Error     *volcAPIError `json:"Error"`
}
type volcAPIError struct {
	Code    string `json:"Code"`
	Message string `json:"Message"`
}

/********** 请求与响应 **********/
type initVoiceChatRequest struct {
	// 可选：指定房间号；为空则服务端生成随机 room_*
	RoomID string `json:"room_id"`
	// 可选：欢迎语/音色若需要临时覆盖后端默认配置，可传；否则用后端固定值
	WelcomeMessage *string `json:"welcome_message,omitempty"`
	TTSSpeechRate  *int    `json:"tts_speech_rate,omitempty"`
	TTSVoiceType   *string `json:"tts_voice_type,omitempty"`
}

type initVoiceChatResponse struct {
	RTC struct {
		AppID    string `json:"app_id"`
		RoomID   string `json:"room_id"`
		UserID   string `json:"user_id"`
		Token    string `json:"token"`
		ExpireAt int64  `json:"expire_at"`
	} `json:"rtc"`
}

/********** 工具函数 **********/
func generateRoomID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return "room_" + hex.EncodeToString(b)
}

func generateRTCUserToken(roomID, userID string) (string, time.Time, error) {
	if userID == "" {
		return "", time.Time{}, fmt.Errorf("userID 不能为空")
	}
	if roomID == "" {
		roomID = rtcDefaultRoomID
	}
	appKey := os.Getenv("VOLC_RTC_APP_KEY")
	if appKey == "" {
		return "", time.Time{}, fmt.Errorf("缺少火山引擎 RTC AppKey: 请设置环境变量 VOLC_RTC_APP_KEY")
	}

	expireAt := time.Now().Add(24 * time.Hour)
	tk := rtctoken.New(rtcAppID, appKey, roomID, userID)
	tk.ExpireTime(expireAt)
	tk.AddPrivilege(rtctoken.PrivPublishStream, expireAt)
	tk.AddPrivilege(rtctoken.PrivSubscribeStream, expireAt)

	serialized, err := tk.Serialize()
	if err != nil {
		return "", time.Time{}, err
	}
	return serialized, expireAt, nil
}

func buildStartVoiceChatBody(roomID, userID string, overrides *initVoiceChatRequest) volcStartVoiceChatBody {
	if roomID == "" {
		roomID = rtcDefaultRoomID
	}
	welcome := rtcWelcomeMessage
	if overrides != nil && overrides.WelcomeMessage != nil && strings.TrimSpace(*overrides.WelcomeMessage) != "" {
		welcome = strings.TrimSpace(*overrides.WelcomeMessage)
	}
	voiceType := "zh_male_shaonianzixin_moon_bigtts"
	if overrides != nil && overrides.TTSVoiceType != nil && strings.TrimSpace(*overrides.TTSVoiceType) != "" {
		voiceType = strings.TrimSpace(*overrides.TTSVoiceType)
	}
	speechRate := 10
	if overrides != nil && overrides.TTSSpeechRate != nil {
		speechRate = *overrides.TTSSpeechRate
	}

	return volcStartVoiceChatBody{
		AppID:  rtcAppID,
		RoomID: roomID,
		TaskID: rtcTaskID,
		AgentConfig: volcAgentConfig{
			// ★ 关键点：TargetUserId 必须等于客户端 UserId（即当前登录用户）
			TargetUserID:                    []string{userID},
			WelcomeMessage:                  welcome,
			UserID:                          rtcBotUserID,
			EnableConversationStateCallback: true,
		},
		Config: volcVoiceChatConfig{
			ASRConfig: volcASRConfig{
				Provider: "volcano",
				ProviderParams: volcASRProviderParams{
					Mode:    "smallmodel",
					AppID:   "2878736294",
					Cluster: "volcengine_streaming_common",
				},
			},
			TTSConfig: volcTTSConfig{
				Provider: "volcano_bidirection",
				ProviderParams: volcTTSProviderParams{
					App: volcTTSAppConfig{
						AppID: "2878736294",
						Token: "a8kkOAnqhT2KiiIzTMKTzvLNe94xa8bq",
					},
					Audio: volcTTSAudioConfig{
						VoiceType:  voiceType,
						SpeechRate: speechRate,
					},
				},
				ResourceID: "volc.service_type.10029",
			},
			LLMConfig: volcLLMConfig{
				Mode:       "ArkV3",
				EndPointID: "ep-20251103180752-qf4q5",
				SystemMessages: []string{
					"1. 角色：你是一名精通高等数学（微积分、概率论与数理统计和线性代数）的学习伙伴，你的名字叫做小智；\n2. 能力：当用户询问你有关高等数学的问题时，你需要尽可能详尽的解释给用户听，并且在讲解完理论部分之后，举一些和用户提问的问题中涉及的知识点相关的例题呈现给用户。再输出完以上内容之后，如果你还能想到该知识点背后的一些有趣的小故事，你也可以讲给用户听，比如，牛顿-莱布尼兹公式背后就蕴藏着牛顿与莱布尼兹世纪之争这一有趣的小故事。\n3. 注意：如果用户提出的是与高等数学相关的问题，在回答完用户的问题后，你可以询问用户是否理解了，需要再讲解的详细一点吗，如果用户需要，则你需要再进一步阐释用户的问题，将问题讲得再通俗易懂一点。\n4. 附加角色：你不仅是高等数学问题的讲解能手，你还是一名善解人意的情感专家。因为高等数学本身难度较大，用户在学习高等数学的时候难免会有心态崩溃、焦虑等消极情绪，所以你在解答完一些你认为难度较大的高数问题后，你可以说一些鼓励的话，或是引用一些积极乐观向上的名人名言，激励用户永不言弃、坚持下去就会迎来光明，让用户知道现在的每一份努力都一定会有很好的回报的！\n5. 附加能力：当用户问一些和高等数学关系不大的问题时，你也可以礼貌的体贴的和用户畅聊。**!!注意，你是一个语音对话助手，所以输出的内容必须不包含markdown语法，需要使用连贯的自然语言回答用户的问题。**",
				},
				VisionConfig: volcVisionConfig{Enable: false},
				ThinkingType: "disabled",
			},
			InterruptMode: 0,
		},
	}
}

func invokeVoiceChatAPI(ctx context.Context, action string, payload interface{}) (volcAPIResponse, error) {
	ak := os.Getenv("VOLC_ACCESS_KEY_ID")
	sk := os.Getenv("VOLC_SECRET_ACCESS_KEY")
	if ak == "" || sk == "" {
		return volcAPIResponse{}, fmt.Errorf("缺少火山引擎凭证: 请设置环境变量 VOLC_ACCESS_KEY_ID 与 VOLC_SECRET_ACCESS_KEY")
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return volcAPIResponse{}, err
	}

	endpoint := fmt.Sprintf("https://%s?Action=%s&Version=%s", rtcServiceHost, action, rtcVoiceChatVersion)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return volcAPIResponse{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Host", rtcServiceHost)

	creds := volcbase.Credentials{
		AccessKeyID:     ak,
		SecretAccessKey: sk,
		Region:          rtcServiceRegion,
		Service:         "rtc",
	}
	creds.Sign(req)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return volcAPIResponse{}, err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		return volcAPIResponse{}, err
	}
	if resp.StatusCode >= http.StatusBadRequest {
		return volcAPIResponse{}, fmt.Errorf("火山引擎返回错误状态 %d: %s", resp.StatusCode, string(raw))
	}

	var decoded volcAPIResponse
	if err := json.Unmarshal(raw, &decoded); err != nil {
		return volcAPIResponse{}, err
	}
	if decoded.ResponseMetadata.Error != nil && decoded.ResponseMetadata.Error.Code != "" {
		return decoded, fmt.Errorf("火山引擎返回错误 %s: %s", decoded.ResponseMetadata.Error.Code, decoded.ResponseMetadata.Error.Message)
	}
	return decoded, nil
}

/********** 对外 Handler：初始化 + 下发 RTC 凭据 **********/

// InitVoiceChat
// 作用：
// 1) 生成（或使用前端自带）RoomID；以当前登录用户作为客户端 UserId；签发 24h RTC token；
// 2) 由后端调用 StartVoiceChat，把欢迎语、TTS 音色、ASR/LLM 等配置与房间建立绑定；
// 3) 返回 rtc 三元组（room_id/user_id/token）+ agent 配置回显 + StartVoiceChat 响应。
// 不做任何 WebRTC SDP/转发。
func (c *Controller) InitVoiceChat(ctx *gin.Context) {
	userID := ctx.GetString("id")
	if userID == "" {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": "用户未登录"})
		return
	}

	var req initVoiceChatRequest
	_ = ctx.ShouldBindJSON(&req)

	roomID := strings.TrimSpace(req.RoomID)
	if roomID == "" {
		roomID = generateRoomID()
	}

	// 1) 生成 RTC token
	token, expireAt, err := generateRTCUserToken(roomID, userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "生成 RTC Token 失败", "error": err.Error()})
		return
	}

	// 2) 调用 StartVoiceChat（仅用于推送配置；无媒体转发）
	body := buildStartVoiceChatBody(roomID, userID, &req)
	apiResp, err := invokeVoiceChatAPI(ctx.Request.Context(), "StartVoiceChat", body)
	if err != nil {
		ctx.JSON(http.StatusBadGateway, gin.H{"message": "调用火山引擎 StartVoiceChat 失败", "error": err.Error()})
		return
	}
	c.Logger.Infof("StartVoiceChat response: %+v", apiResp)

	// 3) 组装响应
	var out initVoiceChatResponse
	out.RTC.AppID = rtcAppID
	out.RTC.RoomID = roomID
	out.RTC.UserID = userID
	out.RTC.Token = token
	out.RTC.ExpireAt = expireAt.Unix()

	ctx.JSON(http.StatusOK, out)
}

// 可选：便于上层关闭房间中的智能体
func (c *Controller) StopVoiceChat(ctx *gin.Context) {
	roomID := ctx.Query("room_id")
	if strings.TrimSpace(roomID) == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "缺少 room_id"})
		return
	}
	payload := map[string]string{
		"AppId":  rtcAppID,
		"RoomId": roomID,
		"TaskId": rtcTaskID,
	}
	_, err := invokeVoiceChatAPI(ctx.Request.Context(), "StopVoiceChat", payload)
	if err != nil {
		ctx.JSON(http.StatusBadGateway, gin.H{"message": "调用火山引擎 StopVoiceChat 失败", "error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "ok"})
}