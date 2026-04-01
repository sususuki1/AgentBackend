// src/KnowledgeGraphTypes.ts

// 1.1. 基础类型
export type Subject = 'calculus' | 'linear_algebra' | 'probability';
export type MasteryStatus = 'mastered' | 'in_progress' | 'not_mastered';
export type NodeType = 'subject' | 'chapter' | 'knowledgePoint';
// 1.2. 3D 图谱节点
export interface KnowledgeNode {
  id: string;
  name: string;
  type: NodeType;
  content?: string; 
  x?: number;
  y?: number;
  z?: number;
  fx?: number;
  fy?: number;
  fz?: number;
  degree: number;
}

// ★ 新增: KnowledgeTag 作为 KnowledgeNode 的别名 (它们结构相同)
export type KnowledgeTag = {
  id: string;
  name: string;
  content?: string; // content 是可选的
};

// ★ 新增: 知识点详情 (来自 KnowledgeTagPopover.tsx)
export interface KnowledgeDetail {
  ID: string;
  Title: string;
  Content: string;
  Category: string;
  Dependencies: string[];
}

export interface Link {
    source: string | KnowledgeNode;
    target: string | KnowledgeNode;
}

export interface GraphData {
    nodes: KnowledgeNode[];
    links: Link[];
}

// 1.3. 侧边栏 API 数据类型
export interface KnowledgePoint {
  ID: string;
  Title: string;
  Content: string;
  Category: string;
  Origin: string;
  Chapter: number;
  Section: number;
  SectionTitle: string;
  Number: string;
  Keywords: string;
  Dependencies: any[] | null; 
}

// 1.4. 侧边栏处理后数据类型
export interface SectionData {
  section: number;
  title: string;
  points: KnowledgePoint[];
}

export interface ChapterData {
  chapter: number;
  title: string;
  sections: SectionData[];
}

// 1.5. 例题类型
export interface BackendExampleProblem {
  ID: string;
  Content: string;
  Answer: string;
}

export interface ExampleProblem {
  id: string;
  title: string;
  content: string;
  solution: string;
}