package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) DeleteConversation(ctx *gin.Context) {
	var data model.DeleteConversationAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	// 验证会话是否存在
	var conversation model.Conversation
	if err := c.Database.First(&conversation, "id = ? AND user_id = ?", data.ID, ctx.GetString("id")).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "会话不存在"})
		return
	}

	// 删除会话
	err := c.Database.Model(&conversation).Delete(&model.Conversation{}, "id = ?", data.ID)
	if err.RowsAffected == 0 {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "删除会话失败"})
		return
	}
	// 删除关联的消息
	if err := c.Database.Model(&model.Message{}).Where("conversation_id = ?", data.ID).Delete(&model.Message{}); err.RowsAffected == 0 {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "删除会话消息失败"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "会话已成功删除"})
}
