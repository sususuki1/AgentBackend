package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) ListAssociatedExamples(ctx *gin.Context) {
	var data model.ListAssociatedExamplesAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	var examples []model.Examples

	// 验证知识点是否存在
	var knowledge model.Knowledge
	if err := c.Database.First(&knowledge, "id = ? AND title = ?", data.KnowledgeID, data.KnowledgeTitle).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "知识点不存在"})
		return
	}

	// 查找与该知识点关联的所有例题
	if err := c.Database.
		Joins("JOIN example_knowledge ON examples.id = example_knowledge.examples_id").
		Where("example_knowledge.knowledge_id = ?", data.KnowledgeID).
		Find(&examples).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "查询关联例题失败"})
		return
	}
	if len(examples) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到关联的例题"})
		return
	}

	ctx.JSON(http.StatusOK, examples)
}
