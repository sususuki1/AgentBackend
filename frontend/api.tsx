// -------------------
// 1. 类型定义 (TypeScript Interfaces)
// 描述了应用所需的核心数据结构
// -------------------

// 用户信息
interface User {
  id: string;
  name: string;
  avatarUrl?: string;
}

// 关联知识点的数据结构
interface KnowledgeTag {
  id: string; // 知识点的唯一ID
  name: string; // 知识点的名称
}

// 单次查询历史记录
interface QueryHistory {
  id: string;
  userId: string;
  query: string; // 用户输入的问题
  answer: string; // LLM返回的解答 (支持Markdown/LaTeX)
  knowledgeTags: KnowledgeTag[]; // 关联的知识点
  timestamp: string; // 查询时间
}

// 推荐的题目 
interface RecommendedProblem {
  id: string;
  title: string;
  description: string;
  knowledgeTags: KnowledgeTag[]; // 关联的知识点
}

// 知识图谱节点 (用于高级阶段)
interface KnowledgeGraphNode {
  id: string;
  name: string;
  dependencies: string[]; // 前置知识点ID
}


// -------------------
// 2. 模拟数据 (Mock Data)
// 在后端API开发完成前，用于前端展示和测试
// -------------------

const mockUser: User = {
  id: 'user-001',
  name: '张三',
  avatarUrl: 'https://placehold.co/100x100/E2E8F0/4A5568?text=Avatar',
};

const mockHistory: QueryHistory[] = [
  {
    id: 'q-123',
    userId: 'user-001',
    query: '求函数 f(x) = x^3 - 3x + 2 的极值。',
    answer: '解：首先求导数 f\'(x) = 3x^2 - 3。令 f\'(x) = 0，解得 x = 1 或 x = -1。当 x < -1 时，f\'(x) > 0，函数单调递增。当 -1 < x < 1 时，f\'(x) < 0，函数单调递减。当 x > 1 时，f\'(x) > 0，函数单调递增。因此，在 x = -1 处取得极大值 f(-1) = 4，在 x = 1 处取得极小值 f(1) = 0。',
    knowledgeTags: [
        { id: 'tag-01', name: '导数' },
        { id: 'tag-02', name: '函数极值' },
        { id: 'tag-03', name: '单调性' }
    ],
    timestamp: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'q-124',
    userId: 'user-001',
    query: '证明勾股定理 a^2 + b^2 = c^2',
    answer: '证明：考虑一个边长为 (a+b) 的正方形... (此处省略详细证明过程)。最终可以推导出 a^2 + b^2 = c^2。',
    knowledgeTags: [
        { id: 'tag-04', name: '平面几何' },
        { id: 'tag-05', name: '勾股定理' },
        { id: 'tag-06', name: '面积法' }
    ],
    timestamp: new Date(Date.now() - 172800000).toISOString(),
  },
];

// 已更新以匹配新的数据结构
const mockRecommendations: RecommendedProblem[] = [
    { 
        id: 'p-001', 
        title: '洛必达法则应用', 
        description: '练习使用洛必达法则求解不定式极限。', 
        knowledgeTags: [{ id: 'tag-07', name: '洛必达法则' }, { id: 'tag-08', name: '极限' }] 
    },
    { 
        id: 'p-002', 
        title: '定积分的几何应用', 
        description: '计算旋转体的体积。', 
        knowledgeTags: [{ id: 'tag-09', name: '定积分' }, { id: 'tag-10', name: '几何应用' }] 
    },
    { 
        id: 'p-003', 
        title: '矩阵的秩', 
        description: '求解不同矩阵的秩。', 
        knowledgeTags: [{ id: 'tag-11', name: '线性代数' }, { id: 'tag-12', name: '矩阵' }] 
    },
];