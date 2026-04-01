// src/KnowledgeGraphPage.tsx
import React, { useCallback, useEffect, useState, useRef } from 'react';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import MarkdownLatexRenderer from './MarkdownLatexRenderer';
import { forceManyBody, forceLink, forceCenter, forceCollide } from 'd3-force';

// 导入类型
import type {
    Subject,
    MasteryStatus,
    KnowledgeNode,
    Link,
    GraphData,
    KnowledgePoint,
    SectionData,
    ChapterData,
    ExampleProblem, 
    BackendExampleProblem 
} from './KnowledgeGraphTypes'; 

// 导入悬浮窗组件
import NodePopover from './NodePopover'; 

// --- 2. 共享常量 (保持不变) ---
const SUBJECT_CHAPTER_COUNTS: Record<Subject, number> = {
  calculus: 12,
  linear_algebra: 6,
  probability: 8,
};
const SUBJECT_ORIGIN_MAP: Record<Subject, string> = {
    calculus: '微积分',
    linear_algebra: '线性代数',
    probability: '概率论'
};

const SUBJECT_CHAPTER_NAMES: Record<Subject, Record<number, string>> = {
  calculus: {
    1: '第一章：函数与极限',
    2: '第二章：导数与微分',
    3: '第三章：中值定理与导数的应用',
    4: '第四章：不定积分',
    5: '第五章：定积分',
    6: '第六章：定积分的应用',
    7: '第七章：微分方程',
    8: '第八章：空间解析几何与向量代数',
    9: '第九章：多元函数微分法及其应用',
    10: '第十章：重积分',
    11: '第十一章：曲线积分与曲面积分',
    12: '第十二章：无穷级数',
    
  },
  linear_algebra: {
    1: '第一章：行列式',
    2: '第二章：矩阵',
    3: '第三章：向量',
    4: '第四章：线性方程组',
    5: '第五章：特征值与特征向量',
    6: '第六章：二次型',
    
  },
  probability: {
    1: '第一章：随机事件与概率',
    2: '第二章：随机变量及其分布',
    3: '第三章：多维随机变量及其分布',
    4: '第四章：随机变量的数字特征',
    5: '第五章：大数定律与中心极限定理',
    6: '第六章：样本及抽样分布',
    7: '第七章：参数估计',
    8: '第八章：假设检验',
    
  }
};
interface KnowledgeGraphPageProps {
  onAuthFailure: () => void;
}

// --- 3. 辅助组件 (保持不变, 代码折叠) ---
// 3.1. SubjectButton
const SubjectButton: React.FC<{
  onClick: () => void;
  isActive: boolean;
  children: React.ReactNode;
}> = ({ onClick, isActive, children }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 ${
            isActive
            ? 'bg-blue-600 text-white shadow-md'
            : 'bg-white text-gray-600 hover:bg-gray-100'
        }`}
    >
        {children}
    </button>
);
// 3.2. CollapseIcon
const CollapseIcon: React.FC<{ isExpanded: boolean }> = ({ isExpanded }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(180deg)' }}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
);
// 3.3. ChevronIcon
const ChevronIcon: React.FC<{ isExpanded: boolean }> = ({ isExpanded }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    className="h-4 w-4 text-gray-500 transition-transform duration-200" 
    fill="none" 
    viewBox="0 0 24 24" 
    stroke="currentColor" 
    strokeWidth={2}
    style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);


// --- 4. 章节侧边栏组件 (保持不变, 代码折叠) ---
const ChapterSidebar: React.FC<{ 
  currentSubject: Subject;
  onNodeClick: (point: KnowledgePoint) => void;
  onChapterClick: (chapter: number) => void;
  onAuthFailure: () => void;
}> = ({ currentSubject, onNodeClick , onChapterClick,onAuthFailure}) => {
  
  const [chapters, setChapters] = useState<ChapterData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchChapterData = async () => {
      setIsLoading(true);
      setError(null);
      
      const numChapters = SUBJECT_CHAPTER_COUNTS[currentSubject];
      const origin = SUBJECT_ORIGIN_MAP[currentSubject];
      
      try {
        const chapterPromises = [];
        // 为每一章创建一个 fetch promise
        for (let i = 1; i <= numChapters; i++) {
          chapterPromises.push(
            fetch('https://agent.231017.xyz/api/v1/knowledge/list', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              credentials: 'include',
              body: JSON.stringify({
                id: "", // 根据您的截图
                keyword: "",
                origin: origin,
                chapter: i,
                section: 0 // 0 似乎是获取整章
              })
            })
          );
        }
        
        const responses = await Promise.all(chapterPromises);
        
        // 检查所有响应是否 OK
        for (const res of responses) {
          if (!res.ok) {
            if (res.status === 401) {
              onAuthFailure();
              return; // 立即停止执行
            }
            throw new Error(`无法加载章节数据 (status: ${res.status})`);
          }
        }

        // 解析所有 JSON 并合并
        const allPoints: KnowledgePoint[] = (await Promise.all(responses.map(res => res.json()))).flat();

        // --- 数据处理: 将扁平列表转换为 章节 -> 小节 -> 知识点 ---
        const chapterMap = new Map<number, Map<number, SectionData>>();
        
        for (const point of allPoints) {
            if (!chapterMap.has(point.Chapter)) {
                chapterMap.set(point.Chapter, new Map<number, SectionData>());
            }
            const sectionMap = chapterMap.get(point.Chapter)!;
            
            if (!sectionMap.has(point.Section)) {
                sectionMap.set(point.Section, {
                    section: point.Section,
                    title: point.SectionTitle,
                    points: []
                });
            }
            // 按 Number 排序知识点
            sectionMap.get(point.Section)!.points.push(point);
            sectionMap.get(point.Section)!.points.sort((a, b) => a.Number.localeCompare(b.Number));
        }

        // 将 Map 转换为排序后的数组
        const processedData: ChapterData[] = Array.from(chapterMap.entries())
            .sort(([chapA], [chapB]) => chapA - chapB)
            .map(([chapterNum, sectionMap]) => ({
                chapter: chapterNum,
                // 您可以修改这里的标题，例如从 API 获取
                title: SUBJECT_CHAPTER_NAMES[currentSubject]?.[chapterNum],
                sections: Array.from(sectionMap.entries())
                    .sort(([secA], [secB]) => secA - secB)
                    .map(([_, sectionData]) => sectionData)
            }));
            
        setChapters(processedData);
        // 默认展开第一章
        if(processedData.length > 0) {
          setExpandedItems(new Set([`c-${processedData[0].chapter}`]));
        } else {
          setExpandedItems(new Set());
        }

      } catch (err: any) {
        console.error("加载章节数据时出错:", err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchChapterData();
  }, [currentSubject,onAuthFailure]); // 当学科改变时重新获取

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (isLoading) return <div className="p-4 text-center text-gray-500">正在加载章节...</div>;
  if (error) return <div className="p-4 text-center text-red-500">错误: {error}</div>;

  return (
    <div className="w-full h-full p-4 space-y-2">
      <h2 className="text-xl font-bold text-gray-800 mb-3">{SUBJECT_ORIGIN_MAP[currentSubject]}</h2>
      {chapters.map(chapter => {
        const chapterId = `c-${chapter.chapter}`;
        const isChapterExpanded = expandedItems.has(chapterId);
        return (
          <div key={chapterId}>
            {/* 章节标题 */}
            <div 
              className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-gray-100 cursor-pointer"
              // ★ 修改: 增加 onChapterClick
              onClick={() => {
                toggleExpand(chapterId);
                onChapterClick(chapter.chapter);
              }}
            >
              <span className="font-semibold text-gray-700">{chapter.title}</span>
              <ChevronIcon isExpanded={isChapterExpanded} />
            </div>
            
            {/* 小节列表 (可折叠) */}
            {isChapterExpanded && (
              <div className="ml-3 mt-1 space-y-1 border-l-2 border-gray-200 pl-3">
                {chapter.sections.map(section => {
                  const sectionId = `s-${chapter.chapter}-${section.section}`;
                  const isSectionExpanded = expandedItems.has(sectionId);
                  return (
                    <div key={sectionId}>
                      {/* 小节标题 */}
                      <div 
                        className="flex items-center justify-between px-3 py-1.5 rounded-md hover:bg-gray-100 cursor-pointer"
                        onClick={() => toggleExpand(sectionId)}
                      >
                        <span className="text-sm font-medium text-gray-600">{section.title}</span>
                        <ChevronIcon isExpanded={isSectionExpanded} />
                      </div>
                      
                      {/* 知识点列表 (可折叠) */}
                      {isSectionExpanded && (
                        <div className="ml-3 mt-1 space-y-1 border-l-2 border-blue-200 pl-3">
                          {section.points.map(point => (
                            <div 
                              key={point.ID}
                              className="text-sm text-gray-500 hover:text-blue-600 hover:font-medium cursor-pointer py-1 px-3 rounded"
                              // ★ 修改: 传递完整的 point 对象
                              onClick={() => onNodeClick(point)}
                            >
                              {point.Title}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};


// --- 5. 例题页面组件 (保持不变, 代码折叠) ---
const KnowledgeExamplesPage: React.FC<{
  tag: KnowledgeNode; 
  onBack: () => void;
  onAuthFailure: () => void;
}> = ({ tag, onBack ,onAuthFailure}) => {
    const [examples, setExamples] = useState<ExampleProblem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchExamples = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const url = 'https://agent.231017.xyz/api/v1/example/byknowledge';
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        knowledge_id: tag.id,
                        knowledge_title: tag.name
                    })
                });

                if (!response.ok) {
                    if (response.status === 401) {
                         onAuthFailure();
                         return; // 停止执行
                    }
                    throw new Error(`网络请求失败: ${response.status}`);
                }

                const data: BackendExampleProblem[] = await response.json();

                const formattedExamples: ExampleProblem[] = data.map((item, index) => ({
                    id: item.ID,
                    title: `例题 ${index + 1}`,
                    content: item.Content.replaceAll("\\n","\n\n"),
                    solution: item.Answer.replaceAll("\\n","\n\n"),
                }));
                
                setExamples(formattedExamples);

            } catch (err: any) {
                setError(err.message || "无法加载例题。");
            } finally {
                setIsLoading(false);
            }
        };

        if (tag?.id) {
          fetchExamples();
        }
    }, [tag]);

    return (
        <div className="w-full h-full flex-1 p-6 md:p-8 bg-gray-100 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <button onClick={onBack} className="flex items-center text-sm font-medium text-blue-600 hover:text-blue-800 mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    返回知识图谱
                </button>
                <h2 className="text-2xl font-bold text-slate-800 mb-1">
                    知识点例题: <span className="text-blue-700">{tag.name}</span>
                </h2>
                <p className="text-slate-500 mb-6">以下是关于 "{tag.name}" 的一些典型例题和解析。</p>

                {isLoading && <div className="text-center py-8">加载中...</div>}
                {error && <div className="text-center py-8 text-red-500">{error}</div>}

                {!isLoading && !error && (
                    <div className="space-y-6">
                        {examples.length > 0 ? (
                            examples.map(ex => (
                                <div key={ex.id} className="bg-white rounded-xl shadow-md p-6 border border-slate-200 transition-all hover:shadow-lg">
                                    <h3 className="text-lg font-semibold text-slate-900 mb-3">{ex.title}</h3>
                                    <div className="prose prose-slate max-w-none mb-4">
                                        <MarkdownLatexRenderer>{ex.content}</MarkdownLatexRenderer>
                                    </div>
                                    <details className="group">
                                        <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800 list-none flex items-center">
                                            查看解析
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                            </svg>
                                        </summary>
                                        <div className="mt-3 pt-4 border-t border-slate-200 prose prose-sm max-w-none text-slate-600">
                                            <MarkdownLatexRenderer>{ex.solution}</MarkdownLatexRenderer>
                                        </div>
                                    </details>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-8 text-slate-500">
                                暂无关于此知识点的例题。
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

type ViewState = {
  level: 'overview';
  subject: Subject;
} | {
  level: 'chapter';
  subject: Subject;
  chapter: number;
};


// --- 6. 页面主组件 (★ 修改: 移除所有计时器逻辑) ---
const KnowledgeGraphPage: React.FC<KnowledgeGraphPageProps> = ({onAuthFailure}) => {
    // --- Refs ---
    const graphRef = useRef<ForceGraphMethods | undefined>(undefined); 
    const wrapperRef = useRef<HTMLDivElement>(null); 
    const isDraggingCanvas = useRef<boolean>(false);
    const hoveredNode = useRef<KnowledgeNode | null>(null);
    // ★ 修改: 移除 hidePopoverTimer ref
    const lastMousePosition = useRef({ x: 0, y: 0 });

    // --- State ---
    const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
    const [masteryData, setMasteryData] = useState<{ [key: string]: MasteryStatus }>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentSubject, setCurrentSubject] = useState<Subject>('calculus');

    const [currentView, setCurrentView] = useState<ViewState>({
      level: 'overview',
      subject: 'calculus'
    });
    const [pendingNodeFocus, setPendingNodeFocus] = useState<string | null>(null);
    const [isOverlayExpanded, setIsOverlayExpanded] = useState(true);
    const [hoveredGraphNode, setHoveredGraphNode] = useState<KnowledgeNode | null>(null);
    const [popoverPosition, setPopoverPosition] = useState<{ x: number; y: number } | null>(null);
    const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
    const [graphDimensions, setGraphDimensions] = useState({ width: 0, height: 0 });
    
    // ★ 新增: 视图切换状态
    const [viewNode, setViewNode] = useState<KnowledgeNode | null>(null);

    // const [savedCameraPosition, setSavedCameraPosition] = useState<{ position: { x: number, y: number, z: number }, lookAt: { x: number, y: number, z: number } } | null>(null);
    // useEffect(() => {
    //     // 当图谱数据加载完成 (isLoading: false) 且有保存的相机位置时
    //     if (!isLoading && savedCameraPosition && graphRef.current) {
            
    //         // 1. 恢复相机位置
    //         graphRef.current.cameraPosition(
    //             savedCameraPosition.position,
    //             savedCameraPosition.lookAt,
    //             800 // 800ms 动画
    //         );
            
    //         // 2. 清除保存的位置，防止在下次数据刷新时意外触发
    //         setSavedCameraPosition(null);
    //     }
    // }, [isLoading, savedCameraPosition]); // 依赖: 加载状态和保存的位置
    
    // --- 美化常量 ---
    const BASE_NODE_SCALE = 14; 
    const MAX_SCALE_FACTOR = 1.8; 
    
    // 缓存节点度数
    const nodeDegreeMap = useRef<{ [key: string]: number }>({});

    // ★ 修改: 删除了 startHidePopoverTimer 和 cancelHidePopoverTimer
    
    // --- 图谱数据加载 ---
    const loadOverviewGraph = useCallback((subject: Subject) => {
            setIsLoading(true);
            setError(null);
            
            const numChapters = SUBJECT_CHAPTER_COUNTS[subject];
            const origin = SUBJECT_ORIGIN_MAP[subject];

            // 1. 创建学科中心节点
            const subjectNode: KnowledgeNode = {
                id: subject,
                name: origin,
                type: 'subject',
                degree: numChapters
            };
            
            // 2. 创建章节节点
            const chapterNodes: KnowledgeNode[] = [];
            for (let i = 1; i <= numChapters; i++) {
                chapterNodes.push({
                    id: `c-${i}`, // 使用 'c-' 前缀避免 ID 冲突
                    name: SUBJECT_CHAPTER_NAMES[subject]?.[i],
                    type: 'chapter',
                    degree: 1 // 只连接到学科节点
                });
            }
            
            // 3. 创建链接
            const links: Link[] = chapterNodes.map(cn => ({
                source: subjectNode.id,
                target: cn.id
            }));

            const nodes = [subjectNode, ...chapterNodes];
            
            // 4. 更新图谱
            setGraphData({ nodes, links });
            setMasteryData({}); // 总览视图没有掌握状态
            
            // 5. 更新度数映射
            const newDegreeMap: { [key: string]: number } = {};
            nodes.forEach(n => { newDegreeMap[n.id] = n.degree; });
            nodeDegreeMap.current = newDegreeMap;

            setIsLoading(false);
        }, []); // 依赖为空，这是一个纯函数

        // ★ 新增: 加载特定章节的图
        const loadChapterGraph = useCallback(async (subject: Subject, chapter: number) => {
            setIsLoading(true);
            setError(null);
            
            try {
                // 1. 获取 API 路径 (同旧逻辑)
                const subjectApiPaths = {
                    calculus: {
                        nodes: 'https://agent.231017.xyz/api/v1/data/nodes_calculus.json',
                        edges: 'https://agent.231017.xyz/api/v1/data/calculus.json'
                    },
                    linear_algebra: {
                        nodes: 'https://agent.231017.xyz/api/v1/data/nodes_linear_algebra.json',
                        edges: 'https://agent.231017.xyz/api/v1/data/linear_algebra.json'
                    },
                    probability: {
                        nodes: 'https://agent.231017.xyz/api/v1/data/nodes_probability.json',
                        edges: 'https://agent.231017.xyz/api/v1/data/probability.json' 
                    }
                };
                const currentPaths = subjectApiPaths[subject];
                const origin = SUBJECT_ORIGIN_MAP[subject];

                // 2. 获取本章节的 *所有知识点* (复用侧边栏逻辑)
                const nodesResponse = await fetch('https://agent.231017.xyz/api/v1/knowledge/list', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({
                        id: "", 
                        keyword: "",
                        origin: origin,
                        chapter: chapter,
                        section: 0 // 0 表示获取整章
                    })
                });
                if (!nodesResponse.ok) {
                    if (nodesResponse.status === 401) {
                        onAuthFailure();
                        return;
                    }
                    throw new Error(`无法加载第 ${chapter} 章的节点数据`);
                }
                
                const chapterPoints: KnowledgePoint[] = await nodesResponse.json();
                
                if (chapterPoints.length === 0) {
                    // 如果本章没有知识点
                    setGraphData({ nodes: [], links: [] });
                    setMasteryData({});
                    nodeDegreeMap.current = {};
                    setIsLoading(false);
                    return;
                }
                
                // 3. 创建一个本章所有节点 ID 的 Set，用于快速过滤链接
                const chapterNodeIds = new Set(chapterPoints.map(p => p.ID));
                
                // 4. 获取 *所有* 链接 (同旧逻辑)
                const edgesResponse = await fetch(currentPaths.edges, { credentials: 'include' });
                if (!edgesResponse.ok) {
                        if (edgesResponse.status === 401) {
                            onAuthFailure();
                            return;
                        }
                        throw new Error('无法加载图谱结构文件。');
                    }
                const allEdges: Link[] = await edgesResponse.json();

                // 5. ★ 核心: 过滤链接，只保留 source 和 target都在本章的链接
                const chapterLinks = allEdges.filter(link => {
                    const sourceId = typeof link.source === 'object' ? (link.source as KnowledgeNode).id : link.source as string;
                    const targetId = typeof link.target === 'object' ? (link.target as KnowledgeNode).id : link.target as string;
                    return chapterNodeIds.has(sourceId) && chapterNodeIds.has(targetId);
                });

                // 6. 计算度数 (只基于本章的链接)
                const degreeCounts: { [key: string]: number } = {};
                chapterLinks.forEach(link => {
                    const sourceId = typeof link.source === 'object' ? (link.source as KnowledgeNode).id : link.source as string;
                    const targetId = typeof link.target === 'object' ? (link.target as KnowledgeNode).id : link.target as string;
                    degreeCounts[sourceId] = (degreeCounts[sourceId] || 0) + 1;
                    degreeCounts[targetId] = (degreeCounts[targetId] || 0) + 1;
                });
                nodeDegreeMap.current = degreeCounts;

                // 7. 格式化节点 (同旧逻辑，但使用新类型)
                const chapterNodes: KnowledgeNode[] = chapterPoints.map(p => ({
                    id: p.ID,
                    name: p.Title,
                    content: p.Content,
                    type: 'knowledgePoint', // ★ 设置类型
                    degree: degreeCounts[p.ID] || 0
                }));
                
                // 8. 设置图谱数据
                setGraphData({ nodes: chapterNodes, links: chapterLinks });

                // 9. 加载掌握数据 (同旧逻辑)
                const masteryResponse = await fetch('https://agent.231017.xyz/api/v1/knowledge/status', { credentials: 'include' });
                if (!masteryResponse.ok) {
                    if (masteryResponse.status === 401) {
                        onAuthFailure();
                        return;
                    }
                    throw new Error('获取用户数据失败。');
                }
                const userMastery: { mastered_knowledge: string[], mastering_knowledge: string[] } = await masteryResponse.json();
                const newMasteryData: { [key: string]: MasteryStatus } = {};
                userMastery.mastered_knowledge.forEach(id => { newMasteryData[id] = 'mastered'; });
                userMastery.mastering_knowledge.forEach(id => { newMasteryData[id] = 'in_progress'; });
                setMasteryData(newMasteryData);

            } catch (err: any) {
                console.error("加载数据时出错:", err);
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        }, [onAuthFailure]); // 依赖为空

        // ★ 修改: 主 effect，根据 currentView 加载数据
        useEffect(() => {
            let isMounted = true; // 处理组件卸载

        const loadData = async () => {
            if (currentView.level === 'overview') {
                // loadOverviewGraph 是同步的
                loadOverviewGraph(currentView.subject);
                if (isMounted && graphRef.current) {
                    // ★ 新增: "重新加热"模拟，使其自动排列
                    graphRef.current.d3ReheatSimulation();
                }
            } else {
                // loadChapterGraph 是异步的
                await loadChapterGraph(currentView.subject, currentView.chapter);
                if (isMounted && graphRef.current) {
                    // ★ 新增: "重新加热"模拟，使其自动排列
                    graphRef.current.d3ReheatSimulation();
                }
            }
        };
            
            loadData();
            
            return () => { isMounted = false; };
            
        }, [currentView, loadOverviewGraph, loadChapterGraph]);

    // --- 2D 图谱渲染回调 ---
    // getMasteryColor
    const getMasteryColor = (status: MasteryStatus): string => {
        switch (status) {
            case 'mastered': return '#16a34a';
            case 'in_progress': return '#2563eb';
            case 'not_mastered': return '#4b5563';
        }
    };
    // 2D 节点绘制
    const nodeCanvasObject = useCallback((node: any, ctx: CanvasRenderingContext2D, _globalScale: number) => {
        const actualNode = node as KnowledgeNode;
        const isHovered = actualNode.id === hoveredNodeId;
        const x = actualNode.x || 0;
        const y = actualNode.y || 0;

        // 颜色：知识点用掌握程度，其它类型用固定色
        let fillColor: string;
        if (actualNode.type === 'knowledgePoint') {
            const status: MasteryStatus = masteryData[actualNode.id] || 'not_mastered';
            fillColor = getMasteryColor(status);
        } else if (actualNode.type === 'chapter') {
            fillColor = '#2bab29ba';
        } else if (actualNode.type === 'subject') {
            fillColor = '#58aaff';
        } else {
            fillColor = '#4b5563';
        }

        const degree = actualNode.degree || 1;
        const maxDegreeVal = Object.values(nodeDegreeMap.current).reduce((max, val) => Math.max(max, val), 1);
        const maxDegree = maxDegreeVal > 0 ? maxDegreeVal : 1;
        const scaleFactor = 1 + (MAX_SCALE_FACTOR - 1) * (degree / maxDegree);
        const radius = BASE_NODE_SCALE * scaleFactor;

        ctx.save();
        
        // 创建渐变底色
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, fillColor);  // 中心颜色
        gradient.addColorStop(1, adjustColor(fillColor, 0.8));  // 边缘颜色稍暗

        // 绘制主体圆形和发光效果
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
        
        // 发光效果
        ctx.shadowColor = adjustColor(fillColor, 1.2);
        ctx.shadowBlur = 15;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        
        // 填充渐变
        ctx.fillStyle = gradient;
        ctx.fill();

        // 添加边缘光晕
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.95, 0, 2 * Math.PI, false);
        ctx.strokeStyle = adjustColor(fillColor, 1.3);
        ctx.lineWidth = radius * 0.1;
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // 悬浮状态特效
        if (isHovered) {
            // 外发光
            ctx.beginPath();
            ctx.arc(x, y, radius * 1.1, 0, 2 * Math.PI, false);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.5;
            ctx.stroke();
            
            // 内发光
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.85, 0, 2 * Math.PI, false);
            const innerGlow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius);
            innerGlow.addColorStop(0, 'rgba(255,255,255,0.2)');
            innerGlow.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = innerGlow;
            ctx.fill();
        }

        // 绘制文本
        const label = actualNode.name || '';
        let fontSize = radius * 0.28;
        const minFontSize = 10;
        const maxWidth = radius * 1.6;
        const maxHeight = radius * 1.8;

        // 文本换行处理函数
        function wrapText(text: string): string[] {
            const chars = Array.from(text);
            const lines: string[] = [];
            let current = '';
            for (const ch of chars) {
                const test = current + ch;
                if (ctx.measureText(test).width > maxWidth && current) {
                    lines.push(current);
                    current = ch;
                } else {
                    current = test;
                }
            }
            if (current) lines.push(current);
            return lines;
        }

        // 动态调整字体大小
        let lines: string[] = [];
        let lineHeight: number;
        while (true) {
            ctx.font = `600 ${fontSize}px Sans-Serif`;
            lineHeight = fontSize * 1.15;
            lines = wrapText(label);
            const totalHeight = lines.length * lineHeight;
            const widest = Math.max(...lines.map(l => ctx.measureText(l).width), 0);
            if ((widest <= maxWidth && totalHeight <= maxHeight) || fontSize <= minFontSize) {
                break;
            }
            fontSize -= 1;
        }

        // 绘制文本
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const startY = y - ((lines.length - 1) * lineHeight) / 2;
        
        ctx.fillStyle = '#ffffff';
        
        lines.forEach((ln, i) => {
            const lineY = startY + i * lineHeight;
            // 绘制文本描边以确保在任何背景上都清晰可见
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 0.5;
            ctx.strokeText(ln, x, lineY);
            // 绘制文本
            ctx.fillText(ln, x, lineY);
        });

        ctx.restore();
    }, [hoveredNodeId, masteryData]);

    // 颜色调整工具函数
    const adjustColor = (color: string, factor: number): string => {
        // 处理十六进制颜色
        if (color.startsWith('#')) {
            const hex = color.slice(1);
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            return `rgb(${Math.min(255, Math.floor(r * factor))}, ${Math.min(255, Math.floor(g * factor))}, ${Math.min(255, Math.floor(b * factor))})`;
        }
        // 处理 rgb/rgba 颜色
        const match = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)$/);
        if (match) {
            const r = parseInt(match[1]);
            const g = parseInt(match[2]);
            const b = parseInt(match[3]);
            return `rgb(${Math.min(255, Math.floor(r * factor))}, ${Math.min(255, Math.floor(g * factor))}, ${Math.min(255, Math.floor(b * factor))})`;
        }
        return color;
    };

    // 尺寸监听 (保持不变, 代码折叠)
    useEffect(() => {
        const container = wrapperRef.current;
        if (!container) return;

        // 设置初始尺寸
        setGraphDimensions({
            width: container.clientWidth,
            height: container.clientHeight
        });

        // 使用 ResizeObserver 监视容器尺寸变化
        const resizeObserver = new ResizeObserver(entries => {
            if (!entries || entries.length === 0) return;
            const { width, height } = entries[0].contentRect;
            setGraphDimensions({ width, height });
        });

        resizeObserver.observe(container);

        // 清理
        return () => {
            resizeObserver.unobserve(container);
        };
    }, [wrapperRef]); 

    // --- 交互回调 ---

    // ★ 处理从悬浮窗跳转的函数
    const handleViewFullExamples = (node: KnowledgeNode) => {
    //     if (graphRef.current) {
    //     const { x, y, z } = graphRef.current.cameraPosition();
    //     const lookAt = graphRef.current.controls().target;
    //     setSavedCameraPosition({ position: { x, y, z }, lookAt });
    // }
        setViewNode(node);
        // 立即隐藏悬浮窗
        // ★ 修改: 移除了 cancelHidePopoverTimer()
        setHoveredGraphNode(null);
        setPopoverPosition(null);
        setHoveredNodeId(null);
    };

    // 侧边栏交互回调（2D 镜头移动）
    const focusOnNode = (nodeId: string) => {
        const node = graphData.nodes.find(n => n.id === nodeId);
        
        if (node && graphRef.current) {
            if (typeof node.x === 'number' && typeof node.y === 'number') {
                graphRef.current.centerAt(node.x, node.y, 1000);
                graphRef.current.zoom(3, 1000);
            }
            // 高亮节点
            setHoveredNodeId(nodeId);
            // 显示 popover (仅知识点)
            // if (node.type === 'knowledgePoint') {
            //     setHoveredGraphNode(node);
            //     setPopoverPosition(lastMousePosition.current); 
            // }
        } else {
            console.warn(`节点 ${nodeId} 在图谱中未找到。`);
        }
    };

    // ★ 新增: 处理侧边栏聚焦请求的 Effect
    useEffect(() => {
        // 当有待聚焦节点，且图谱已加载完毕
        if (pendingNodeFocus && !isLoading && graphData.nodes.length > 0) {
            // 检查节点是否真的在当前图谱中
            if (graphData.nodes.find(n => n.id === pendingNodeFocus)) {
                focusOnNode(pendingNodeFocus);
            }
            // 无论如何都清除标记
            setPendingNodeFocus(null);
        }
    }, [pendingNodeFocus, isLoading, graphData]); // 依赖
    useEffect(() => {
        // 确保 graphRef.current 已经存在
        if (graphRef.current) {
            const graph = graphRef.current;
            
            // 1. 设置节点间的斥力 (charge)
            graph.d3Force('charge', forceManyBody().strength(-150));
            
            // 2. 设置链接的"弹簧"力 (link)
            // (使用 as any 避免 d3-force 版本间的类型冲突)
            graph.d3Force('link', (forceLink() as any).distance(60));
            
            // 3. 将图谱拉向中心 (center)
            graph.d3Force('center', forceCenter());

            // 4. 新增: 碰撞力，基于节点大小防止重叠
            graph.d3Force('collide', forceCollide()
                .radius((d: any) => {
                    const degree = d.degree || 1;
                    const maxDegree = Object.values(nodeDegreeMap.current).reduce((m, v) => Math.max(m, v), 1) || 1;
                    const scaleFactor = 1 + (MAX_SCALE_FACTOR - 1) * (degree / maxDegree);
                    return BASE_NODE_SCALE * scaleFactor + 8; // 额外留白
                })
                .strength(1)
            );

            graph.d3ReheatSimulation();
        }
    }, [graphRef.current]); // ★ 依赖: 当 graphRef.current 首次可用时运行

    // 根据节点数量动态调整力参数，增强分散效果
    useEffect(() => {
        if (!graphRef.current) return;
        const graph = graphRef.current;
        const count = graphData.nodes.length;
        let chargeStrength = -160;
        if (count < 25) chargeStrength = -450; // 少量节点更强分散
        else if (count > 150) chargeStrength = -80; // 太多时减弱避免抖动
        else if (count > 80) chargeStrength = -120;

        graph.d3Force('charge', forceManyBody().strength(chargeStrength));
        // 针对章节视图（只有知识点）可以让链接距离稍大
        if (currentView.level === 'chapter') {
            graph.d3Force('link', (forceLink() as any).distance(90));
        } else {
            graph.d3Force('link', (forceLink() as any).distance(60));
        }
        graph.d3ReheatSimulation();
    }, [graphData, currentView]);
    // ★ 修改: 侧边栏知识点点击回调
    const handleNodeSelect = (point: KnowledgePoint) => {
        // 检查是否在正确的章节视图
        if (currentView.level !== 'chapter' || currentView.chapter !== point.Chapter) {
            // 不在, 切换视图
            setCurrentView({
                level: 'chapter',
                subject: currentSubject,
                chapter: point.Chapter
            });
            // 标记此节点为“待聚焦”
            setPendingNodeFocus(point.ID);
        } else {
            // 已经在正确的视图, 直接聚焦
            focusOnNode(point.ID);
        }
    };

    // ★ 新增: 侧边栏章节点击回调
    const handleChapterSelect = (chapter: number) => {
        if (currentView.level !== 'chapter' || currentView.chapter !== chapter) {
            setCurrentView({
                level: 'chapter',
                subject: currentSubject,
                chapter: chapter
            });
            // 切换章节时，清除待聚焦节点
            setPendingNodeFocus(null);
        }
    };

    // ★ 新增: 学科切换回调
    const handleSubjectChange = (subject: Subject) => {
        setCurrentSubject(subject);
        // 切换学科时，重置回总览视图
        setCurrentView({ level: 'overview', subject: subject });
        // 清除例题视图
        setViewNode(null); 
        // 清除待聚焦
        setPendingNodeFocus(null);
    };



    return (
        <div className="flex w-full h-screen bg-gray-100 overflow-hidden">
            
            {/* --- 7.1. 左侧栏 (保持不变) --- */}
            <div className="flex-shrink-0 w-80 h-full bg-white shadow-lg overflow-y-auto z-20 border-r border-gray-200">
                <ChapterSidebar 
                    currentSubject={currentSubject}
                    onNodeClick={handleNodeSelect}
                    onChapterClick={handleChapterSelect} // ★ 新增
                    onAuthFailure={onAuthFailure}
                />
            </div>
            
            {/* --- 7.2. 右侧 2D 图谱 --- */}
            <div 
                ref={wrapperRef} 
                className="flex-1 h-full relative overflow-hidden" 
                onMouseDown={() => { if (!hoveredNode.current) isDraggingCanvas.current = true; }}
                onMouseMove={e => {
                  lastMousePosition.current = { x: e.clientX, y: e.clientY };
                  // ★ 修改: 移除了 cancelHidePopoverTimer()
                }}
                onMouseUp={() => { isDraggingCanvas.current = false; }}
                onMouseLeave={() => { 
                    isDraggingCanvas.current = false; 
                    // ★ 修改: 移除了 startHidePopoverTimer()
                }}
            >
                {/* 2D 图谱画布 */}
                <ForceGraph2D
                    ref={graphRef}
                    width={graphDimensions.width}
                    height={graphDimensions.height}
                    graphData={graphData}
                    backgroundColor="#f3f4f6" 
                    // ★ 新增: 使用 d3-force 引擎 (默认)
                    // ★ 新增: 节点间的斥力 (设置负值防止重叠)
                // d3Force('charge', forceManyBody().strength(-150))
                //     d3Force('link', (forceLink() as any).distance(60))
                //     d3Force('center', forceCenter())
                    nodeLabel="name"
                    nodeCanvasObject={nodeCanvasObject}
                    
                    // ★ 修改: onNodeHover 只处理高亮和光标
                    onNodeHover={node => {
                      setHoveredNodeId(node ? (node as KnowledgeNode).id : null);
                      
                      hoveredNode.current = node as KnowledgeNode | null;
                      if (wrapperRef.current) {
                          wrapperRef.current.style.cursor = node ? 'pointer' : 'grab';
                      }
                    }}

                    // ★ 新增: onNodeClick 负责显示悬浮窗
                    onNodeClick={node => {
                      const clickedNode = node as KnowledgeNode;
                      if (!clickedNode) return;

                      // 如果是章节节点, 切换视图
                      if (clickedNode.type === 'chapter') {
                        // 从 id "c-1" 中提取章节号
                        const chapterNum = parseInt(clickedNode.id.split('-')[1]);
                        if (!isNaN(chapterNum)) {
                            handleChapterSelect(chapterNum);
                        }
                        // 不显示悬浮窗
                        setHoveredGraphNode(null);
                        setPopoverPosition(null);
                      }
                      // 如果是知识点节点, 显示悬浮窗
                      else if (clickedNode.type === 'knowledgePoint') {
                        setHoveredGraphNode(clickedNode);
                        setPopoverPosition(lastMousePosition.current);
                      }
                      // 点击学科节点无操作
                    }}
                    onNodeDragEnd={node => { 
                        if(typeof node.x === 'number' && typeof node.y === 'number') { 
                            node.fx = node.x; 
                            node.fy = node.y; 
                        } 
                        isDraggingCanvas.current = false; 
                        if (wrapperRef.current && !hoveredNode.current) {
                            wrapperRef.current.style.cursor = 'grab';
                        }
                    }}

                    // ★ 修改: onBackgroundClick 移除计时器调用
                    onBackgroundClick={() => { 
                        setHoveredGraphNode(null); 
                        setPopoverPosition(null); 
                        setHoveredNodeId(null);
                    }}
                    
                    // (链接线样式... 保持不变, 代码折叠)
                    linkColor={link => { 
                        const sourceNode = link.source as KnowledgeNode;
                        if (sourceNode && sourceNode.id) {
                            const status = masteryData[sourceNode.id] || 'not_mastered';
                            return getMasteryColor(status);
                        }
                        return getMasteryColor('not_mastered');
                    }}
                    linkWidth={1} 
                    linkCurvature={0.1}
                    linkDirectionalParticles={1} 
                    linkDirectionalParticleWidth={4} 
                    linkDirectionalParticleColor={link => {
                        const sourceNode = link.source as KnowledgeNode;
                        if (sourceNode && sourceNode.id) {
                            const status = masteryData[sourceNode.id] || 'not_mastered';
                            return getMasteryColor(status);
                        }
                        return getMasteryColor('not_mastered');
                    }}
                    warmupTicks={0}
                />
                
                {/* 图谱的加载/错误状态 */}
                {isLoading && <div className="absolute inset-0 flex items-center justify-center bg-gray-100/50 text-gray-600 z-10">正在加载图谱...</div>}
                {error && <div className="absolute inset-0 flex items-center justify-center bg-gray-100/50 text-red-500 z-10">图谱错误: {error}</div>}


                {/* UI 浮层 (保持不变, 代码折叠) */}
                <div className="absolute top-4 bottom-13 right-4 left-4 z-10 flex flex-col justify-end items-end space-y-2 overflow-y-auto pointer-events-none">
                    {currentView.level === 'chapter' && (
                        <div className="pointer-events-auto">
                            <button
                                onClick={() => setCurrentView({ level: 'overview', subject: currentSubject })}
                                className="px-4 py-2 text-sm font-medium rounded-md transition-colors bg-white text-gray-600 hover:bg-gray-100 shadow-md"
                            >
                                ‹ 返回 {SUBJECT_ORIGIN_MAP[currentSubject]} 总览
                            </button>
                        </div>
                    )}
                    <div className="pointer-events-auto">
                        <div className="flex flex-wrap justify-end gap-2 p-1 bg-gray-100/80 backdrop-blur-sm rounded-lg shadow-md">
                            {/* ★ 修改: 使用 handleSubjectChange */}
                            <SubjectButton onClick={() => handleSubjectChange('calculus')} isActive={currentSubject === 'calculus'}>微积分</SubjectButton>
                            <SubjectButton onClick={() => handleSubjectChange('linear_algebra')} isActive={currentSubject === 'linear_algebra'}>线性代数</SubjectButton>
                            <SubjectButton onClick={() => handleSubjectChange('probability')} isActive={currentSubject === 'probability'}>概率论</SubjectButton>
                        </div>
                    </div>
                    <div className="w-72 max-w-full bg-gray-100/80 backdrop-blur-sm p-3 rounded-lg shadow-lg transition-all duration-300 pointer-events-auto">
                        <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsOverlayExpanded(!isOverlayExpanded)}>
                            <h2 className="text-lg font-bold text-gray-800">图谱指南</h2>
                            <CollapseIcon isExpanded={isOverlayExpanded} />
                        </div>
                        {isOverlayExpanded && (
                            <div className="mt-2 animate-fade-in">
                                <p className="text-sm text-gray-700 mb-2">这是您的知识网络。图谱已按重要性进行初始排序。</p>
                                <div className="flex flex-col space-y-1">
                                    <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-600 mr-2"></span><span className="text-xs font-medium text-gray-700">已掌握</span></div>
                                    <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-blue-600 mr-2"></span><span className="text-xs font-medium text-gray-700">正在掌握</span></div>
                                    <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-gray-600 mr-2"></span><span className="text-xs font-medium text-gray-700">未掌握</span></div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
    
                {/* ★ 修改: 悬浮窗移除了 onMouseEnter/onMouseLeave */}
                <NodePopover 
                  node={hoveredGraphNode} 
                  position={popoverPosition} 
                  onViewFullExamples={handleViewFullExamples}
                />
            </div>

                {viewNode && (
                <div className="absolute inset-0 w-full h-full z-50">
                    <KnowledgeExamplesPage 
                        tag={viewNode} 
                        onBack={() => {
                            setViewNode(null);
                        }} 
                        onAuthFailure={onAuthFailure}
                    />
                </div>
            )}
        </div>
    );
};

export default KnowledgeGraphPage;