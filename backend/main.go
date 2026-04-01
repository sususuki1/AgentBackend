package main

import (
	"AgentBackend/controller"
	"AgentBackend/model"
	"AgentBackend/util"
	"bytes"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/sirupsen/logrus"

	"github.com/common-nighthawk/go-figure"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

const env = "debug"

var newLogger = logger.New(
	log.New(os.Stdout, "\r\n", log.LstdFlags), // io writer
	logger.Config{
		SlowThreshold:             time.Second, // Slow SQL threshold
		LogLevel:                  logger.Info, // Log level
		IgnoreRecordNotFoundError: false,       // Ignore ErrRecordNotFound error for logger
		ParameterizedQueries:      true,        // Don't include params in the SQL log
		Colorful:                  true,        // Enable color
	},
)
var slientLogger = logger.New(
	log.New(os.Stdout, "\r\n", log.LstdFlags), // io writer
	logger.Config{
		SlowThreshold:             time.Second,   // Slow SQL threshold
		LogLevel:                  logger.Silent, // Log level
		IgnoreRecordNotFoundError: false,         // Ignore ErrRecordNotFound error for logger
		ParameterizedQueries:      true,          // Don't include params in the SQL log
		Colorful:                  true,          // Enable color
	},
)

type bodyLogWriter struct {
	gin.ResponseWriter
	body *bytes.Buffer
}

func (w bodyLogWriter) Write(b []byte) (int, error) {
	w.body.Write(b)                  // 先写到缓存
	return w.ResponseWriter.Write(b) // 再写到真正的响应
}

func ReqLogger(logger *logrus.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()

		// 读取请求体
		var reqBody []byte
		if c.Request.Body != nil {
			reqBody, _ = io.ReadAll(c.Request.Body)
		}
		// 重新放回请求体，避免后续 handler 读取不到
		c.Request.Body = io.NopCloser(bytes.NewBuffer(reqBody))

		// 包装 ResponseWriter
		blw := &bodyLogWriter{body: bytes.NewBufferString(""), ResponseWriter: c.Writer}
		c.Writer = blw

		// 执行后续 handler
		c.Next()

		// 打印日志
		latency := time.Since(start)
		status := c.Writer.Status()

		logger.Debugf("[REQUEST] %s %s\nHeaders: %+v\nBody: %s\n",
			c.Request.Method,
			c.Request.URL.String(),
			c.Request.Header,
			string(reqBody),
		)

		logger.Debugf("[RESPONSE] Status: %d | Time: %v\nBody: %s\n",
			status,
			latency,
			blw.body.String(),
		)
	}
}

func main() {

	var database *gorm.DB
	var databaseERR error
	if env == "production" {
		gin.SetMode(gin.ReleaseMode)
		database, databaseERR = gorm.Open(mysql.Open("agent:agent@tcp(127.0.0.1:3306)/agent?charset=utf8mb4&parseTime=True&loc=Local"), &gorm.Config{
			Logger: slientLogger,
		})
	} else {
		database, databaseERR = gorm.Open(mysql.Open("agent:agent@tcp(127.0.0.1:3306)/agent?charset=utf8mb4&parseTime=True&loc=Local"), &gorm.Config{
			Logger: newLogger,
		})
	}
	figure.NewFigure("AgentBackend", "doom", true).Print()
	if databaseERR != nil {
		panic(databaseERR)
	}
	defer func(database *gorm.DB) {
		db, _ := database.DB()
		err := db.Close()
		if err != nil {
			panic(err)
		}
	}(database)
	model.ConnectToDB(database.Session(&gorm.Session{Logger: slientLogger}))
	db, _ := database.DB()
	db.SetConnMaxLifetime(time.Hour * 24 * 21)
	// 添加命令行参数-import
	if len(os.Args) > 1 && os.Args[1] == "-import" {
		importData(database)
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "-export" {
		util.ExportEdges(os.Args[3], os.Args[5])
		return
	}
	var Logger *logrus.Logger
	logrus.SetReportCaller(true)
	Logger = logrus.New()
	Logger.SetFormatter(&logrus.TextFormatter{
		FullTimestamp:   true,
		TimestampFormat: "2006-01-02 15:04:05",
		ForceColors:     true,
	})
	Logger.SetOutput(os.Stdout)
	if env == "production" {
		Logger.SetLevel(logrus.InfoLevel)
	} else {
		Logger.SetLevel(logrus.DebugLevel)
	}
	r := gin.Default()
	// 静态文件路由 /data，添加鉴权
	// ...existing code...
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:5173", "http://127.0.0.1:5173", "http://127.0.0.1:4000", "http://localhost:4000", "https://agent.231017.xyz"}, // 允许的域名
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "Cookie"},
		ExposeHeaders:    []string{"Content-Length", "Set-Cookie"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))
	r.SetTrustedProxies([]string{"127.0.0.1"})
	c := controller.NewController()
	// 静态文件路由 /data，添加鉴权
	c.Database = database
	c.Logger = Logger
	v1 := r.Group("/api/v1")
	v1.Use(ReqLogger(Logger))
	{
		user := v1.Group("/user")
		{
			user.POST("/login", c.UserLogin)
			user.GET("/info", c.AuthMiddleWare(), c.GetUserInfo)
			user.GET("/logout", c.AuthMiddleWare(), c.UserLogout)
			user.POST("/register", c.UserRegister)
		}
		ask := v1.Group("/ask")
		{
			ask.POST("/", c.AuthMiddleWare(), c.GetPermission(), c.Ask)
			ask.POST("/stream", c.AuthMiddleWare(), c.GetPermission(), c.AskStream)
			ask.GET("/history", c.AuthMiddleWare(), c.GetPermission(), c.GetHistoryByUserID)
			ask.DELETE("/conversation", c.AuthMiddleWare(), c.GetPermission(), c.DeleteConversation)
			ask.DELETE("/message", c.AuthMiddleWare(), c.GetPermission(), c.DeleteMessage)
		}
		knowledge := v1.Group("/knowledge")
		{
			knowledge.POST("/list", c.AuthMiddleWare(), c.GetPermission(), c.ListKnowledge)
			knowledge.GET("/:id", c.AuthMiddleWare(), c.GetPermission(), c.ListKnowledgeByID)
			knowledge.GET("/status", c.AuthMiddleWare(), c.GetPermission(), c.GetKnowledgeStatus)
			knowledge.GET("/:id/status", c.AuthMiddleWare(), c.GetPermission(), c.GetProblemStatusByKnowledgeID)
		}
		problem := v1.Group("/problem")
		{
			problem.POST("/list", c.AuthMiddleWare(), c.GetPermission(), c.ListProblemById)
			problem.GET("/:id", c.AuthMiddleWare(), c.GetPermission(), c.GetProblemByID)
			problem.POST("/byknowledge", c.AuthMiddleWare(), c.GetPermission(), c.ListAssociatedProblems)
			problem.POST("/solve", c.AuthMiddleWare(), c.GetPermission(), c.PostMasteredProblems)
			problem.GET("/recommend", c.AuthMiddleWare(), c.GetPermission(), c.RecommendProblems)
		}
		example := v1.Group("/example")
		{
			example.POST("/list", c.AuthMiddleWare(), c.GetPermission(), c.ListExampleById)
			example.GET("/:id", c.AuthMiddleWare(), c.GetPermission(), c.GetExampleByID)
			example.POST("/byknowledge", c.AuthMiddleWare(), c.GetPermission(), c.ListAssociatedExamples)
		}
		voiceChat := v1.Group("/voicechat")
		{
			voiceChat.GET("/init", c.AuthMiddleWare(), c.GetPermission(), c.InitVoiceChat)
			voiceChat.GET("/stop", c.AuthMiddleWare(), c.GetPermission(), c.StopVoiceChat)
		}
		edge := v1.Group("/edge")
		{
			edge.GET("calculus", c.AuthMiddleWare(), c.GetPermission())
		}
		dataGroup := v1.Group("/data")
		dataGroup.Use(c.AuthMiddleWare(), c.GetPermission())
		// 在 allowedFiles 中添加具体的 "子目录/文件.json"
		allowedFiles := map[string]struct{}{
			"calculus.json":             {},
			"linear_algebra.json":       {},
			"probability.json":          {},
			"nodes_calculus.json":       {},
			"nodes_linear_algebra.json": {},
			"nodes_probability.json":    {},
		}
		dataGroup.GET("/*filepath", func(ctx *gin.Context) {
			fp := ctx.Param("filepath")
			fp = strings.TrimPrefix(fp, "/")
			if _, ok := allowedFiles[fp]; !ok {
				ctx.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "访问被拒绝"})
				return
			}
			// 返回文件内容
			ctx.File(filepath.Join("data", fp))
		})
	}

	err := r.Run("127.0.0.1:8080")
	if err != nil {
		fmt.Println("启动HTTP服务失败：", err)
	}

}
