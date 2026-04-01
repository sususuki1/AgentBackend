package controller

import (
	m "AgentBackend/model"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func (c *Controller) UserLogin(ctx *gin.Context) {
	sessionId, err := ctx.Cookie("sessionId")
	if err == nil { //已登录
		var session m.AuthSession
		result := c.Database.First(&session, "time_hash=?", sessionId)
		if result.RowsAffected == 1 && !strings.Contains(session.ID, "[out]") { //找到了信息且有效
			sTime := time.Now().Format("2006-01-02 15:04:05") //获得当前的时间并匹配格式
			curTime, _ := time.Parse("2006-01-02 15:04:05", sTime)
			lastTime, _ := time.Parse("2006-01-02 15:04:05", session.LastVisit)
			if curTime.Sub(lastTime).Minutes() < 15 {
				ctx.JSON(http.StatusOK, gin.H{"message": "目前已处于登录状态，无需登录！"})
				return
			}
		}
	}
	var data m.UserLoginAPIRequest
	ctx.BindJSON(&data)
	var user m.Users
	result := c.Database.First(&user, "username=?", data.Username)
	if result.RowsAffected == 1 { //只找到一条数据，用户名存在，比对密码
		if !CheckPasswordHash(data.Password, user.Password) { //密码比对不通过
			ctx.JSON(http.StatusBadRequest, gin.H{"message": "用户名或密码错误！"})
			return
		} else { //密码比对通过
			var session []m.AuthSession
			result := c.Database.Find(&session, "id=? or id=?", user.ID, "[out]"+user.ID)
			if result.RowsAffected != 0 { //本地没有cookie，需要申请新的cookie时，删除以前保留在服务器中的cookie
				c.Database.Where("id=? or id=?", user.ID, "[out]"+user.ID).Delete(&session)
			}
			curTime := time.Now()
			nanoCurTime := curTime.UnixNano() //获得当前时间（纳秒）
			sTime := curTime.Format("2006-01-02 15:04:05")
			strTime := fmt.Sprintf("%d", nanoCurTime) //时间变为字符串
			tempHash := sha256.Sum256([]byte(strTime))
			timeHash := hex.EncodeToString(tempHash[:]) //计算时间哈希
			// data := m.AuthSession{timeHash, sTime, id}
			data := m.AuthSession{
				TimeHash:  timeHash,
				LastVisit: sTime,
				ID:        user.ID,
			}
			c.Database.Create(&data) //在authSession数据库加入一条信息
			http.SetCookie(ctx.Writer, &http.Cookie{
				Name:   "sessionId",
				Value:  timeHash,
				Path:   "/",
				Domain: "",
				// SameSite: http.SameSiteLaxMode,
				SameSite: http.SameSiteNoneMode, //允许跨站点请求
				Secure:   true,
				HttpOnly: true,
			})
			ctx.JSON(http.StatusOK, gin.H{"message": "登录成功！", "avatar_base64": user.AvatarBase64, "username": user.Username, "id": user.ID})
		}
	} else {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "用户名或密码错误！"})
	}
}

func CheckPasswordHash(password, hash string) bool { //bcrypt比对密钥函数，用以比对两个字符串中的明文是否一致
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}

func (c *Controller) AuthMiddleWare() gin.HandlerFunc { //检查登录状态
	return func(ctx *gin.Context) {
		sessionId, err := ctx.Cookie("sessionId") //获取Cookie中名为sessionId的值
		if err == nil {                           //如果没有错误，即获取到了相应的Cookie
			var session m.AuthSession
			var user struct {
				Username string
			}
			result := c.Database.First(&session, "time_hash=?", sessionId) //在登录表中查找该Cookie
			if result.RowsAffected == 1 {                                  //找到了信息
				sTime := time.Now().Format("2006-01-02 15:04:05") //获得当前的时间并匹配格式
				curTime, _ := time.Parse("2006-01-02 15:04:05", sTime)
				lastTime, _ := time.Parse("2006-01-02 15:04:05", session.LastVisit)
				if curTime.Sub(lastTime).Minutes() > 45 {
					ctx.SetCookie("sessionId", "", 0, "/", "", true, true) //清除浏览器中的cookie
					ctx.JSON(http.StatusUnauthorized, gin.H{"message": "Session已过期！"})
					ctx.Abort() //中间件不通过，阻止下一个函数的执行
					return
				}
				c.Database.Model(&session).Update("last_visit", sTime) //验证一次Cookie，更新一次时间。
				c.Database.Table("users").Find(&user, "id=?", session.ID)
				ctx.Set("id", session.ID)      //将用户学号写入中间件
				ctx.Set("name", user.Username) //将用户姓名写入中间件
				ctx.Next()                     //中间件通过，执行下一个函数
				return
			}
		}
		// 如果有错误，则返回错误
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": "未登录"})
		ctx.Abort() //中间件不通过，阻止下一个函数的执行
	}
}

func (c *Controller) GetPermission() gin.HandlerFunc {
	return func(ctx *gin.Context) {
		id := ctx.MustGet("id").(string)
		var user m.Users
		result := c.Database.First(&user, "id=?", id)
		if result.RowsAffected == 1 {
			ctx.Set("userPermission", user.Permission)
		} else {
			ctx.JSON(http.StatusUnauthorized, gin.H{"message": "未登录"})
			ctx.Abort()
		}
	}
}
