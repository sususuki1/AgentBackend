package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) DeleteMessage(ctx *gin.Context) {
	var data model.DeleteMessageAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	userId := ctx.GetString("id")
	// 验证消息是否存在
	var message model.Message
	if err := c.Database.First(&message, "id = ? AND conversation_id = ? AND user_id = ?", data.ID, data.ConversationID, userId).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "消息不存在"})
		return
	}

	// 删除消息
	if err := c.Database.Model(&message).Delete(&model.Message{}, "id = ?", data.ID).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "删除消息失败"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "消息已成功删除"})
}
