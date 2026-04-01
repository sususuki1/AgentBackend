package controller

import (
	"AgentBackend/model"
	"AgentBackend/util"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) UploadAvatar(ctx *gin.Context) {
	var data model.UploadAvatarImageAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}
	userId := ctx.GetString("id")
	// 验证用户是否存在
	var user model.Users
	if err := c.Database.First(&user, "id = ?", userId).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "用户不存在"})
		return
	}

	// 保存 base64 编码的头像图片
	if len(data.AvatarImage) == 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "头像图片不能为空"})
		return
	} else if len(data.AvatarImage) > 100*1024 { // 检查头像大小是否超过 100KB
		AvatarImage, err := util.CompressImage(data.AvatarImage, 100*1024) // 压缩到 100KB
		if err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "头像压缩失败"})
			return
		}
		user.AvatarBase64 = AvatarImage
	} else {
		user.AvatarBase64 = data.AvatarImage // 直接保存原图
	}

	// 更新用户头像
	if err := c.Database.Model(&user).Update("avatar_base64", user.AvatarBase64).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "头像上传失败"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "头像上传成功", "avatar_base64": user.AvatarBase64})
}
