package main

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"io/ioutil"
	"log"
	"path/filepath"
	"strings"

	// "time"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"AgentBackend/model"
)

// ID 首字母到 Origin 的映射
var originMap = map[byte]string{
	'C': "高等数学",
	'L': "线性代数",
	'P': "概率论",
}

var (
	conceptDeps      = make(map[string][]string)
	conceptExercises = make(map[string][]string)
	conceptExamples  = make(map[string][]string)
)

func importData(db *gorm.DB) {
	// 遍历 ./data 目录，深度限制为 3
	root := "./data"
	if err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel, _ := filepath.Rel(root, path)
		depth := strings.Count(rel, string(filepath.Separator))
		if depth > 3 && d.IsDir() {
			return filepath.SkipDir
		}
		if d.IsDir() {
			return nil
		}
		base := filepath.Base(path)
		lower := strings.ToLower(base)
		switch {
		case strings.HasPrefix(lower, "chapter") && strings.HasSuffix(lower, ".json"):
			importChapters(db, path)
		case strings.HasPrefix(lower, "example") && strings.HasSuffix(lower, ".json"):
			importExamples(db, path)
		case strings.HasPrefix(lower, "exercise") && strings.HasSuffix(lower, ".json"):
			importProblems(db, path)
		}
		return nil
	}); err != nil {
		log.Fatalf("遍历目录出错：%v", err)
	}
	fmt.Println("开始建立知识点依赖关系...")
	linkDependenciesTransitive(db)
	linkExampleKnowledge(db)
	linkProblemKnowledge(db)
	fmt.Println("知识点依赖关系已建立。")
	fmt.Println("全部导入完成。")
}

// 导入知识点（chapter_*.json）
func importChapters(db *gorm.DB, path string) {
	data, err := ioutil.ReadFile(path)
	if err != nil {
		log.Printf("读取 %s 失败：%v", path, err)
		return
	}
	var file struct {
		Concepts []struct {
			ID           string `json:"id"`
			ConceptType  string `json:"concept_type"`
			Chapter      int    `json:"chapter"`
			Section      int    `json:"section"`
			SectionTitle string `json:"section_title"`
			Number       string `json:"number"`
			Title        string `json:"title"`
			Content      string `json:"content"`
			Keywords     string `json:"keywords"`
			Dependencies string `json:"dependencies"`
			Examples     string `json:"examples"`
			Exercise     string `json:"exercise"`
		} `json:"concepts"`
	}
	if err := json.Unmarshal(data, &file); err != nil {
		log.Printf("解析 %s 失败：%v", path, err)
		return
	}
	for _, c := range file.Concepts {
		conceptDeps[c.ID] = splitIDs(c.Dependencies)
		conceptExercises[c.ID] = splitIDs(c.Exercise)
		conceptExamples[c.ID] = splitIDs(c.Examples)
		origin := originMap[c.ID[0]]
		k := model.Knowledge{
			ID:           c.ID,
			Title:        c.Title,
			Content:      c.Content,
			Category:     c.ConceptType,
			Origin:       origin,
			Chapter:      c.Chapter,
			Section:      c.Section,
			SectionTitle: c.SectionTitle,
			Number:       c.Number,
			Keywords:     c.Keywords,
		}
		if err := db.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "id"}},
			DoUpdates: clause.AssignmentColumns([]string{"title", "content", "category", "origin", "chapter", "section", "section_title", "number", "keywords"}),
		}).Create(&k).Error; err != nil {
			log.Printf("插入知识点 %s 失败：%v", c.ID, err)
		}
	}
}

// 导入例题（example_*.json）
func importExamples(db *gorm.DB, path string) {
	data, err := ioutil.ReadFile(path)
	if err != nil {
		log.Printf("读取 %s 失败：%v", path, err)
		return
	}
	var file struct {
		Examples []struct {
			ID               string `json:"id"`
			Content          string `json:"content"`
			SolutionMethod   string `json:"solution_method"`
			DetailedSolution string `json:"detailed_solution"`
		} `json:"examples"`
	}
	if err := json.Unmarshal(data, &file); err != nil {
		log.Printf("解析 %s 失败：%v", path, err)
		return
	}
	for _, e := range file.Examples {
		origin := originMap[e.ID[0]]
		ex := model.Examples{
			ID:             e.ID,
			Content:        e.Content,
			SolutionMethod: e.SolutionMethod,
			Answer:         e.DetailedSolution,
			Origin:         origin,
		}
		if err := db.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "id"}},
			DoUpdates: clause.AssignmentColumns([]string{"content", "solution_method", "answer", "origin"}),
		}).Create(&ex).Error; err != nil {
			log.Printf("插入例题 %s 失败：%v", e.ID, err)
		}
	}
}

// 导入习题（exercise_*.json）
func importProblems(db *gorm.DB, path string) {
	data, err := ioutil.ReadFile(path)
	if err != nil {
		log.Printf("读取 %s 失败：%v", path, err)
		return
	}
	var file struct {
		Exercises []struct {
			ID               string `json:"id"`
			QuestionType     string `json:"question_type"`
			Chapter          int    `json:"chapter"`
			Section          int    `json:"section"`
			Title            string `json:"title"`
			ProblemStatement string `json:"problem_statement"`
			CorrectAnswer    string `json:"correct_answer"`
			DifficultyLevel  string `json:"difficulty_level"`
			ChoiceA          string `json:"options_A"`
			ChoiceB          string `json:"options_B"`
			ChoiceC          string `json:"options_C"`
			ChoiceD          string `json:"options_D"`
			SolutionMethod   string `json:"solution_method"`
			DetailedSolution string `json:"detailed_solution"`
		} `json:"exercises"`
	}
	if err := json.Unmarshal(data, &file); err != nil {
		log.Printf("解析 %s 失败：%v", path, err)
		return
	}
	for _, p := range file.Exercises {
		origin := originMap[p.ID[0]]
		pr := model.Problems{
			ID:               p.ID,
			Title:            p.Title,
			Content:          p.ProblemStatement,
			Answer:           p.CorrectAnswer,
			Category:         p.QuestionType,
			Origin:           origin,
			Level:            p.DifficultyLevel,
			Chapter:          p.Chapter,
			Section:          p.Section,
			ChoiceA:          p.ChoiceA,
			ChoiceB:          p.ChoiceB,
			ChoiceC:          p.ChoiceC,
			ChoiceD:          p.ChoiceD,
			SolutionMethod:   p.SolutionMethod,
			DetailedSolution: p.DetailedSolution,
		}
		if err := db.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "id"}},
			DoUpdates: clause.AssignmentColumns([]string{"title", "content", "answer", "category", "origin", "level", "chapter", "section", "choice_a", "choice_b", "choice_c", "choice_d", "solution_method", "detailed_solution"}),
		}).Create(&pr).Error; err != nil {
			log.Printf("插入习题 %s 失败：%v", p.ID, err)
		}
	}
}

func linkProblemKnowledge(db *gorm.DB) {
	for cid, probs := range conceptExercises {
		k := model.Knowledge{ID: cid}
		for _, pid := range probs {
			// Check if problem exists before linking
			var count int64
			db.Model(&model.Problems{}).Where("id = ?", pid).Count(&count)
			if count == 0 {
				log.Printf("跳过不存在的习题 %s (关联到知识点 %s)", pid, cid)
				continue
			}

			pr := model.Problems{ID: pid}
			db.Model(&pr).Association("AssociatedKnowledge").Append(&k)
		}
	}
}

func linkExampleKnowledge(db *gorm.DB) {
	for cid, exs := range conceptExamples {
		k := model.Knowledge{ID: cid}
		for _, eid := range exs {
			// Check if example exists before linking
			var count int64
			db.Model(&model.Examples{}).Where("id = ?", eid).Count(&count)
			if count == 0 {
				log.Printf("跳过不存在的例题 %s (关联到知识点 %s)", eid, cid)
				continue
			}

			ex := model.Examples{ID: eid}
			db.Model(&ex).Association("AssociatedKnowledge").Append(&k)
		}
	}
}

func splitIDs(s string) []string {
	var out []string
	for _, id := range strings.Split(s, ",") {
		id = strings.TrimSpace(id)
		if id != "" {
			out = append(out, id)
		}
	}
	return out
}

func linkDependenciesTransitive(db *gorm.DB) {
	for cid := range conceptDeps {
		visited := make(map[string]bool)
		var allDeps []string
		// 深度优先收集
		var dfs func(string)
		dfs = func(cur string) {
			for _, dep := range conceptDeps[cur] {
				if !visited[dep] {
					visited[dep] = true
					allDeps = append(allDeps, dep)
					dfs(dep)
				}
			}
		}
		dfs(cid)

		// 转成 model.Knowledge 列表
		var depsModels []model.Knowledge
		for _, did := range allDeps {
			depsModels = append(depsModels, model.Knowledge{ID: did})
		}
		// 写入关联表：knowledge_dependencies
		k := model.Knowledge{ID: cid}
		db.Model(&k).Association("Dependencies").Replace(depsModels)
	}
}
