package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) ListKnowledge(ctx *gin.Context) {
	var data model.ListKnowledgeAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		c.Logger.Errorf("请求格式错误：%v", err)
		c.Logger.Debugf("请求数据：%v\n", ctx.Request.Body)
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}
	c.Logger.Debugf("请求数据：%v\n", data)
	if data.Id == "" && data.Keyword == "" && data.Origin == "" && data.Chapter == 0 && data.Section == 0 {
		c.Logger.Error("至少需要提供一个查询条件")
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "至少需要提供一个查询条件"})
		return
	}

	var knowledge []model.Knowledge
	db := c.Database.Preload("Dependencies").Order("number ASC")
	if data.Id != "" {
		db = db.Where("id LIKE ?", "%"+data.Id+"%")
	}
	if data.Keyword != "" {
		db = db.Where("title LIKE ?", "%"+data.Keyword+"%")
	}
	if data.Origin != "" {
		db = db.Where("origin LIKE ?", "%"+data.Origin+"%")
	}
	if data.Chapter > 0 {
		db = db.Where("chapter = ?", data.Chapter)
	}
	if data.Section > 0 {
		db = db.Where("section = ?", data.Section)
	}
	if err := db.Limit(20).Find(&knowledge).Error; err != nil {
		c.Logger.Errorf("查询知识点失败：%v\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询知识点失败"})
		return
	}
	if len(knowledge) == 0 {
		c.Logger.Info("没有找到匹配的知识点")
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到匹配的知识点"})
		return
	}
	c.Logger.Debugf("查询结果：%v\n", knowledge)

	ctx.JSON(http.StatusOK, knowledge)
}

func (c *Controller) ListKnowledgeByID(ctx *gin.Context) {
	id := ctx.Param("id")
	if id == "" {
		c.Logger.Error("缺少知识点ID")
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "缺少知识点ID"})
		return
	}

	var knowledge model.Knowledge
	if err := c.Database.Preload("Dependencies").First(&knowledge, "id = ?", id).Error; err != nil {
		c.Logger.Errorf("查询知识点失败：%v\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询知识点失败"})
		return
	}

	if knowledge.ID == "" {
		c.Logger.Info("没有找到匹配的知识点")
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到匹配的知识点"})
		return
	}

	c.Logger.Debugf("查询结果：%v\n", knowledge)
	ctx.JSON(http.StatusOK, knowledge)
}