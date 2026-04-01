package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) GetProblemStatusByKnowledgeID(ctx *gin.Context) {
	knowledgeID := ctx.Param("id")
	// 获取当前用户ID
	userid := ctx.GetString("id")
	// 预加载用户已掌握习题
	var user model.Users
	if err := c.Database.Model(&model.Users{}).
		Where("id = ?", userid).
		Preload("MasteredProblems").
		First(&user).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// 查询关联的习题
	var problems []model.Problems
	if err := c.Database.Joins("JOIN problem_knowledge pk ON pk.problems_id = problems.id").
		Where("pk.knowledge_id = ?", knowledgeID).
		Find(&problems).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// 构建已掌握习题集合
	masteredSet := make(map[string]struct{})
	for _, p := range user.MasteredProblems {
		masteredSet[p.ID] = struct{}{}
	}
	// 构造返回结果
	var result []gin.H
	for _, p := range problems {
		_, ok := masteredSet[p.ID]
		result = append(result, gin.H{"problem_id": p.ID, "mastered": ok})
	}
	ctx.JSON(http.StatusOK, result)
}
