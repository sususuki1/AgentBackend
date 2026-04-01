package controller

import (
	"AgentBackend/model"
	"net/http"
	"github.com/gin-gonic/gin"
)

func (c *Controller) GetKnowledgeStatus(ctx *gin.Context) {
	userid := ctx.GetString("id")
	var user model.Users
	c.Database.Model(&model.Users{}).Where("id = ?", userid).Preload("MasteredKnowledges").Preload("MasteringKnowledges").First(&user)
	masteredKnowledgesIds := []string{}
	for _, k := range user.MasteredKnowledges {
		masteredKnowledgesIds = append(masteredKnowledgesIds, k.ID)
	}
	masteringKnowledgesIds := []string{}
	for _, k := range user.MasteringKnowledges {
		masteringKnowledgesIds = append(masteringKnowledgesIds, k.ID)
	}
	ctx.JSON(http.StatusOK, gin.H{
		"mastered_knowledge":   masteredKnowledgesIds,
		"mastering_knowledge":  masteringKnowledgesIds,
	})
}