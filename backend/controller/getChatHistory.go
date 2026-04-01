package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) GetHistoryByUserID(ctx *gin.Context) {
	uid := ctx.GetString("id")
	var conversations []model.Conversation

	if err := c.Database.Where("user_id = ?", uid).Order("created_at desc").Preload("Messages").Preload("Messages.AssociatedKnowledge").Find(&conversations).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "查询聊天记录失败"})
		return
	}

	ctx.JSON(http.StatusOK, model.GetHistoryByUserIDAPIResponse{History: model.ChatHistory{Conversations: conversations}})
}
