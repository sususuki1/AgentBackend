package controller
import (
	"AgentBackend/model"
	"AgentBackend/util"
	"net/http"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func (c *Controller) UserRegister(ctx *gin.Context) {
	var user model.UserRegisterAPIRequest
	if err := ctx.ShouldBindJSON(&user); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	// 检查用户名是否已存在
	var existingUser model.Users
	if err := c.Database.Where("username = ?", user.Username).First(&existingUser).Error; err == nil {
		ctx.JSON(http.StatusConflict, gin.H{"message": "用户名已存在"})
		return
	}
	// 哈希密码
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "密码加密失败"})
		return
	}
	// 检查头像大小是否小于 100KB
	if len(user.AvatarBase64) > 100*1024 {
		// 压缩头像图片
		CompressedAvatar, err := util.CompressImage(user.AvatarBase64, 100*1024) // 压缩到 100KB
		if err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"message": "头像压缩失败"})
			return
		}
		user.AvatarBase64 = CompressedAvatar
	}
	var userDB model.Users
	userDB.Username = user.Username
	userDB.Password = string(hashedPassword)
	userDB.AvatarBase64 = user.AvatarBase64
	// 生成用户ID
	userDB.ID = generateID()
	// 检查 ID是否唯一
	var existingID model.Users
	for count := c.Database.Where("id = ?", userDB.ID).First(&existingID).RowsAffected; count != 0; count = c.Database.Where("id = ?", userDB.ID).First(&existingID).RowsAffected {
		userDB.ID = generateID() // 重新生成ID直到唯一
	}

	// 保存用户到数据库
	if err := c.Database.Create(&userDB).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "注册失败"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "注册成功", "userID": userDB.ID})
}