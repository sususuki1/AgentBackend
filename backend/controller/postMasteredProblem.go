package controller

import (
	"AgentBackend/model"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (c *Controller) PostMasteredProblems(ctx *gin.Context) {
	userid := ctx.GetString("id")
	var req struct {
		ProblemID string `json:"problem_id"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 查找习题并更新用户掌握的习题
	var problems []model.Problems
	if err := c.Database.Preload("AssociatedKnowledge").Where("id = ?", req.ProblemID).Find(&problems).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if len(problems) == 0 {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "No problems found"})
		return
	}

	// 更新用户掌握的习题
	// 查找用户
	var user model.Users
	if err := c.Database.First(&user, "id = ?", userid).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// 添加新的掌握习题
	if err := c.Database.Model(&user).Association("MasteredProblems").Append(&problems); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// 更新用户的掌握知识点
	// 若某一题目所属的所有知识点的所有题目都被掌握，则添加知识点至MasteredKnowledge
	// 否则，则添加至MasteringKnowledge
	for _, prob := range problems {
		for _, k := range prob.AssociatedKnowledge {
			var total int64
			if err := c.Database.Table("problem_knowledge").Where("knowledge_id = ?", k.ID).Count(&total).Error; err != nil {
				continue
			}
			var masteredCount int64
			if err := c.Database.Table("problem_knowledge").
				Joins("JOIN user_mastered_problems ump on problem_knowledge.problems_id = ump.problems_id").
				Where("problem_knowledge.knowledge_id = ?", k.ID).
				Where("ump.users_id = ?", user.ID).
				Count(&masteredCount).Error; err != nil {
				continue
			}
			if total > 0 && masteredCount == total {
				// 添加至掌握知识点
				c.Database.Model(&user).Association("MasteredKnowledges").Append(&k)
				// 若已在正在掌握列表中，则删除
				var masteringCount int64
				if err := c.Database.Table("user_mastering_knowledges").
					Where("users_id = ? AND knowledge_id = ?", user.ID, k.ID).
					Count(&masteringCount).Error; err == nil && masteringCount > 0 {
					c.Database.Model(&user).Association("MasteringKnowledges").Delete(&k)
				}
			} else {
				// 添加至正在掌握知识点
				c.Database.Model(&user).Association("MasteringKnowledges").Append(&k)
			}
		}
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "知识点掌握情况已更新"})
}
