package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) ListExampleById(ctx *gin.Context) {
	var data model.ListExampleByIdAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	var Example []model.Examples
	if err := c.Database.Preload("AssociatedKnowledge").Preload("AssociatedKnowledge.Dependencies").Where("id = ?", data.ID).Find(&Example).Error; err != nil {
		c.Logger.Errorf("查询例题失败：%v", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询例题失败"})
		return
	}
	if len(Example) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到对应的例题"})
		return
	}
	ctx.JSON(http.StatusOK, Example)
}

func (c *Controller) GetExampleByID(ctx *gin.Context) {
	id := ctx.Param("id")
	if id == "" {
		c.Logger.Error("缺少例题ID")
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "缺少例题ID"})
		return
	}

	var example model.Examples
	if err := c.Database.Preload("AssociatedKnowledge").Preload("AssociatedKnowledge.Dependencies").First(&example, "id = ?", id).Error; err != nil {
		c.Logger.Errorf("查询例题失败：%v", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询例题失败"})
		return
	}

	if example.ID == "" {
		c.Logger.Info("没有找到匹配的例题")
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到匹配的例题"})
		return
	}

	ctx.JSON(http.StatusOK, example)
}