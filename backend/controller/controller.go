package controller

import (
	"gorm.io/gorm"
	"github.com/sirupsen/logrus"
)

type Controller struct {
	Database *gorm.DB
	Logger   *logrus.Logger
}

// NewController example
func NewController() *Controller {
	return &Controller{}
}

// Message example
type Message struct {
	Message string `json:"message" example:"message"`
}

