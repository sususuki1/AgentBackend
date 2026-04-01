package model

import (
	"time"

	"gorm.io/gorm"
)

// 权限常量
const (
	PermissionAdmin = "admin"
	PermissionUser  = "user"
	PermissionGuest = "guest"
)

// 角色常量
const (
	RoleUser   = "user"
	RoleModel  = "assistant"
	RoleSystem = "system"
)

// 难度等级常量
const (
	LevelEasy   = "easy"
	LevelMedium = "medium"
	LevelHard   = "hard"
)

type AuthSession struct { //登录表
	TimeHash  string `gorm:"type:varchar(64);not null;unique_index;primary_key"` //时间戳的哈希值
	LastVisit string `gorm:"type:varchar(30);not null"`                          //最后一次访问的时间戳（精确到秒）
	ID        string `gorm:"type:varchar(18);not null"`                          //当前session对应的用户信息
}

type Users struct { //用户表
	ID                  string      `gorm:"type:varchar(13);not null;unique_index;primary_key"` //用户ID
	Username            string      `gorm:"type:varchar(20);not null;unique_index"`             //用户名
	Password            string      `gorm:"type:varchar(64);not null"`                          //密码 (bcrypt哈希)
	AvatarBase64        string      `gorm:"type:text;not null"`                                 //头像URL
	Permission          string      `gorm:"type:varchar(20);not null;default:'user'"`           //权限
	MasteredProblems    []Problems  `gorm:"many2many:user_mastered_problems;"`                  //掌握的习题
	MasteredKnowledges  []Knowledge `gorm:"many2many:user_mastered_knowledges;"`                //掌握的知识点
	MasteringKnowledges []Knowledge `gorm:"many2many:user_mastering_knowledges;"`               //正在掌握的知识点
	CreatedAt           time.Time   //创建时间
	UpdatedAt           time.Time   //更新时间
	DeletedAt           gorm.DeletedAt
}

type Message struct { // 单条消息
	ID                  string      `gorm:"type:varchar(13);not null;unique_index;primary_key"` //消息ID
	ConversationID      string      `gorm:"type:varchar(13);not null;index"`                    //会话ID
	UserID              string      `gorm:"type:varchar(13);not null;index"`                    //用户ID
	Role                string      `gorm:"type:varchar(10);not null"`                          //角色(user/model/system)
	Content             string      `gorm:"type:text;not null"`                                 //消息内容
	Thoughts            string      `gorm:"type:text"`                                          //模型思考过程（prof_reason 存入此字段）
	Mindmap             string      `gorm:"type:text"`                                          //思维导图原始内容（mindmap）
	AssociatedKnowledge []Knowledge `gorm:"many2many:message_knowledge;"`                       //关联的知识点
	CreatedAt           time.Time   //创建时间
	UpdatedAt           time.Time   //更新时间
	DeletedAt           gorm.DeletedAt
}
type Conversation struct { //对话历史表
	ID        string    `gorm:"type:varchar(13);not null;unique_index;primary_key"` //会话ID
	UserID    string    `gorm:"type:varchar(13);not null"`                          //用户ID
	Title     string    `gorm:"type:varchar(100);not null"`                         //会话标题
	Messages  []Message `gorm:"foreignKey:ConversationID;references:ID"`            //关联的消息
	SessionID string    `gorm:"type:varchar(33);"`                                  //会话ID
	CreatedAt time.Time //创建时间
	UpdatedAt time.Time //更新时间
}

type Knowledge struct { //知识点表
	ID           string      `gorm:"type:varchar(13);not null;unique_index;primary_key"` //知识点ID
	Title        string      `gorm:"type:varchar(100);not null"`                         //知识点标题
	Content      string      `gorm:"type:text;not null"`                                 //知识点内容
	Category     string      `gorm:"type:varchar(50);not null"`                          //知识点分类
	Origin       string      `gorm:"type:varchar(100);not null"`                         //知识点来源
	Chapter      int         `gorm:"not null"`                                           //所属章节
	Section      int         `gorm:"not null"`                                           //所属节
	SectionTitle string      `gorm:"type:varchar(100);not null;default:''"`              //所属小节标题
	Number       string      `gorm:"type:varchar(20);not null;default:''"`               //编号，例如 1.1.1
	Keywords     string      `gorm:"type:varchar(255);not null;default:''"`              //关键词，逗号分隔
	Dependencies []Knowledge `gorm:"many2many:knowledge_dependencies;"`                  //依赖的知识点
	CreatedAt    time.Time   //创建时间
	UpdatedAt    time.Time   //更新时间
}

type Problems struct { // 习题表
	ID                  string      `gorm:"type:varchar(13);not null;unique_index;primary_key"` //习题ID
	Title               string      `gorm:"type:varchar(200);not null;default:''"`              //题目标题
	Content             string      `gorm:"type:text;not null"`                                 //习题内容
	Answer              string      `gorm:"type:text;not null"`                                 //习题答案
	Category            string      `gorm:"type:varchar(50);not null"`                          //习题题型
	Origin              string      `gorm:"type:varchar(100);not null"`                         //习题来源
	Level               string      `gorm:"type:varchar(20);not null"`                          //习题难度
	Chapter             int         `gorm:"not null"`                                           //所属章节
	Section             int         `gorm:"not null"`                                           //所属节
	ChoiceA             string      `gorm:"type:text"`                                          // 选项A
	ChoiceB             string      `gorm:"type:text"`                                          // 选项B
	ChoiceC             string      `gorm:"type:text"`                                          // 选项C
	ChoiceD             string      `gorm:"type:text"`                                          // 选项D
	SolutionMethod      string      `gorm:"type:text;not null"`                                 //解题方法
	DetailedSolution    string      `gorm:"type:text;not null"`                                 //详细解题步骤
	AssociatedKnowledge []Knowledge `gorm:"many2many:problem_knowledge;"`                       //关联的知识点
	CreatedAt           time.Time   //创建时间
	UpdatedAt           time.Time   //更新时间
}

type Examples struct { // 例题
	ID                  string      `gorm:"type:varchar(13);not null;unique_index;primary_key"` //例题ID
	Content             string      `gorm:"type:text;not null"`                                 //例题内容
	Chapter             int         `gorm:"not null"`                                           //所属章节
	Section             int         `gorm:"not null"`                                           //所属节
	SolutionMethod      string      `gorm:"type:text;not null"`                                 //解题方法
	Answer              string      `gorm:"type:text;not null"`                                 //例题答案
	Origin              string      `gorm:"type:varchar(100);not null"`                         //例题来源
	AssociatedKnowledge []Knowledge `gorm:"many2many:example_knowledge;"`                       //关联的知识点
	CreatedAt           time.Time   //创建时间
	UpdatedAt           time.Time   //更新时间
}

func ConnectToDB(db *gorm.DB) {
	// 连接数据库
	if err := db.AutoMigrate(&Users{}, &AuthSession{}, &Knowledge{}, &Conversation{}, &Message{}, &Problems{}, &Examples{}); err != nil {
		panic(err)
	}
}
