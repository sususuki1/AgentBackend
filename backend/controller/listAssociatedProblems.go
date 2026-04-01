package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) ListAssociatedProblems(ctx *gin.Context) {
	var data model.ListAssociatedProblemsAPIRequest
	if err := ctx.ShouldBindJSON(&data); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "请求格式错误"})
		return
	}

	var problems []model.Problems

	// 验证知识点是否存在
	var knowledge model.Knowledge
	if err := c.Database.First(&knowledge, "id = ? AND title = ?", data.KnowledgeID, data.KnowledgeTitle).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "知识点不存在"})
		return
	}

	// 查找与该知识点关联的所有习题
	if err := c.Database.
		Joins("JOIN problem_knowledge ON problems.id = problem_knowledge.problems_id").
		Where("problem_knowledge.knowledge_id = ?", data.KnowledgeID).
		Find(&problems).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "查询关联习题失败"})
		return
	}
	if len(problems) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "没有找到关联的习题"})
		return
	}

	ctx.JSON(http.StatusOK, problems)
}
