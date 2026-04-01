package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) ListProblemById(ctx *gin.Context) {
	var data model.ListProblemByIdAPIRequest
	c.Logger.Debugf("请求数据：%v\n", ctx.Request.Body)
	err := ctx.ShouldBindBodyWithJSON(&data)
	if err != nil {
		c.Logger.Errorf("请求格式错误：%v\n", err)
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}
	c.Logger.Debugf("请求数据：%v\n", data)
	var problems []model.Problems
	if err := c.Database.Where("id = ?", data.ID).Preload("AssociatedKnowledge").Preload("AssociatedKnowledge.Dependencies").Find(&problems).Error; err != nil {
		c.Logger.Errorf("查询习题失败：%v\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询习题失败"})
		return
	}
	if len(problems) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到对应的习题"})
		return
	}
	c.Logger.Debugf("查询结果：%v\n", problems)
	ctx.JSON(http.StatusOK, problems)
}

func (c *Controller) GetProblemByID(ctx *gin.Context) {
	id := ctx.Param("id")
	if id == "" {
		c.Logger.Error("缺少习题ID")
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "缺少习题ID"})
		return
	}

	var problem model.Problems
	if err := c.Database.Preload("AssociatedKnowledge").Preload("AssociatedKnowledge.Dependencies").First(&problem, "id = ?", id).Error; err != nil {
		c.Logger.Errorf("查询习题失败：%v\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "查询习题失败"})
		return
	}

	if problem.ID == "" {
		c.Logger.Info("没有找到匹配的习题")
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到匹配的习题"})
		return
	}

	ctx.JSON(http.StatusOK, problem)
}