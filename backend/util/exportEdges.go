package util

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

type Edge struct {
	Source string `json:"source"`
	Target string `json:"target"`
}

type chapterFile struct {
	Concepts []rawConcept `json:"concepts"`
}

// rawConcept 用于兼容 dependencies 与误写的 denpendencies
type rawConcept struct {
	ID            string `json:"id"`
	Dependencies  string `json:"dependencies"`
	Denpendencies string `json:"denpendencies"` // 兼容误拼字段
}

func (c rawConcept) deps() []string {
	val := c.Dependencies
	if strings.TrimSpace(val) == "" {
		val = c.Denpendencies
	}
	val = strings.TrimSpace(val)
	if val == "" {
		return nil
	}
	// 逗号与任意空白分隔
	splitter := regexp.MustCompile(`[,\s]+`)
	parts := splitter.Split(val, -1)
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

func ExportEdges(dir string, out string) {

	// 收集匹配文件
	var files []string
	err := filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		base := filepath.Base(path)
		// 以 chapter_ 开头且后缀为 .json
		if strings.HasPrefix(base, "chapter_") && strings.HasSuffix(strings.ToLower(base), ".json") {
			files = append(files, path)
		}
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "扫描目录失败: %v\n", err)
		os.Exit(1)
	}

	if len(files) == 0 {
		fmt.Fprintln(os.Stderr, "未找到任何 chapter_*.json 文件")
		os.Exit(2)
	}

	// 为了“从头至尾”稳定处理，按文件名字典序
	sort.Strings(files)

	edgeSet := make(map[string]Edge) // 去重：key = source+"->"+target
	for _, f := range files {
		data, err := os.ReadFile(f)
		if err != nil {
			fmt.Fprintf(os.Stderr, "读取失败 %s: %v\n", f, err)
			os.Exit(1)
		}
		var cf chapterFile
		if err := json.Unmarshal(data, &cf); err != nil {
			fmt.Fprintf(os.Stderr, "解析 JSON 失败 %s: %v\n", f, err)
			os.Exit(1)
		}
		for _, c := range cf.Concepts {
			target := strings.TrimSpace(c.ID)
			if target == "" {
				continue
			}
			for _, dep := range c.deps() {
				key := dep + "->" + target
				edgeSet[key] = Edge{Source: dep, Target: target}
			}
		}
	}

	// 输出为稳定顺序
	edges := make([]Edge, 0, len(edgeSet))
	for _, e := range edgeSet {
		edges = append(edges, e)
	}
	sort.Slice(edges, func(i, j int) bool {
		if edges[i].Source == edges[j].Source {
			return edges[i].Target < edges[j].Target
		}
		return edges[i].Source < edges[j].Source
	})

	outBytes, err := json.MarshalIndent(edges, "", "  ")
	if err != nil {
		fmt.Fprintf(os.Stderr, "序列化结果失败: %v\n", err)
		os.Exit(1)
	}

	// 确保输出目录存在
	if err := os.MkdirAll(filepath.Dir(out), 0o755); err != nil {
		fmt.Fprintf(os.Stderr, "创建输出目录失败: %v\n", err)
		os.Exit(1)
	}

	if err := os.WriteFile(out, outBytes, 0o644); err != nil {
		fmt.Fprintf(os.Stderr, "写入文件失败: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("已生成依赖边列表，共 %d 条：%s\n", len(edges), out)
}
