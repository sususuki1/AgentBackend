package controller
import (
	"AgentBackend/model"
	"net/http"
	"github.com/gin-gonic/gin"
)

func (c *Controller) GetUserInfo(ctx *gin.Context) {
	userID := ctx.GetString("id")
	if userID == "" {
		c.Logger.Error("缺少用户ID")
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "缺少用户ID"})
		return
	}

	var user model.Users
	if err := c.Database.First(&user, "id = ?", userID).Error; err != nil {
		c.Logger.Errorf("查询用户信息失败：%v", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询用户信息失败"})
		return
	}

	if user.ID == "" {
		c.Logger.Info("没有找到匹配的用户")
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到匹配的用户"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"avatar_base64": user.AvatarBase64, "username": user.Username, "id": user.ID})
}