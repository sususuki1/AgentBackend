package controller

import (
	m "AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) UserLogout(ctx *gin.Context) {
	sessionId, _ := ctx.Cookie("sessionId")
	var id string
	var session m.AuthSession
	result := c.Database.First(&session, "time_hash=?", sessionId)
	if result.RowsAffected == 1 { //找到了信息
		id = session.ID
		c.Database.Model(&session).Update("id", "[out]"+id)   //在session表中将用户的账号前加入[out]标识
		ctx.SetCookie("sessionId", "", 0, "", "", true, true) //清除浏览器中的cookie
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "已成功退出登录！"})
}
