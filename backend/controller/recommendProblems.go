package controller

import (
	"AgentBackend/model"
	"math/rand"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

func (c *Controller) RecommendProblems(ctx *gin.Context) {
	userid := ctx.GetString("id")
	var user model.Users
	// 预加载正在掌握、已掌握的知识点及习题
	c.Database.Model(&model.Users{}).
		Where("id = ?", userid).
		Preload("MasteringKnowledges").
		Preload("MasteredKnowledges").
		Preload("MasteredProblems").
		First(&user)
	// 获取正在掌握中的知识点ID
	masteringIDs := []string{}
	for _, k := range user.MasteringKnowledges {
		masteringIDs = append(masteringIDs, k.ID)
	}

	// 获取历史对话中关联的知识点ID
	var conversations []model.Conversation
	c.Database.Where("user_id = ?", userid).Preload("Messages").Preload("Messages.AssociatedKnowledge").Find(&conversations)
	historyKnowledgeSet := map[string]struct{}{}
	for _, conv := range conversations {
		for _, msg := range conv.Messages {
			for _, k := range msg.AssociatedKnowledge {
				historyKnowledgeSet[k.ID] = struct{}{}
			}
		}
	}
	// 排除已掌握的历史关联知识点并合并知识点ID
	// 构建已掌握知识点集合
	masteredKnowMap := make(map[string]struct{})
	for _, mk := range user.MasteredKnowledges {
		masteredKnowMap[mk.ID] = struct{}{}
	}
	knowledgeIDs := masteringIDs
	for k := range historyKnowledgeSet {
		if _, mastered := masteredKnowMap[k]; !mastered {
			knowledgeIDs = append(knowledgeIDs, k)
		}
	}
	// 去重
	uniqueKnowledge := map[string]struct{}{}
	finalKnowledgeIDs := []string{}
	for _, id := range knowledgeIDs {
		if _, exists := uniqueKnowledge[id]; !exists {
			uniqueKnowledge[id] = struct{}{}
			finalKnowledgeIDs = append(finalKnowledgeIDs, id)
		}
	}
	// 排除已掌握的习题
	masteredIDs := []string{}
	for _, p := range user.MasteredProblems {
		masteredIDs = append(masteredIDs, p.ID)
	}
	// 查找相关未掌握习题
	var problems []model.Problems
	if len(finalKnowledgeIDs) > 0 {
		db := c.Database.Joins("JOIN problem_knowledge pk ON pk.problems_id = problems.id").
			Where("pk.knowledge_id IN ?", finalKnowledgeIDs)
		if len(masteredIDs) > 0 {
			db = db.Where("problems.id NOT IN ?", masteredIDs)
		}
		db.Preload("AssociatedKnowledge").
			Group("problems.id").
			Find(&problems)
	}
	// 随机选择三道
	rand.Seed(time.Now().UnixNano())
	var selected []model.Problems
	if len(problems) > 3 {
		idxs := rand.Perm(len(problems))[:3]
		for _, idx := range idxs {
			selected = append(selected, problems[idx])
		}
	} else {
		selected = problems
	}
	ctx.JSON(http.StatusOK, gin.H{"problems": selected})
}
