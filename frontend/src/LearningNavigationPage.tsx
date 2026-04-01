// src/LearningNavigationPage.tsx

import React, { useState } from 'react';
// 为了绘制雷达图，你需要安装并导入 recharts
// 在你的项目终端运行: npm install recharts
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

// --- 模拟数据 ---
type RadarDataPoint = {
    subject: string;
    mastery: number;
    practice: number;
    error: number;  // 题型覆盖率
    fullMark: number;
};
// -- 雷达图数据 --
const mockRadarData: Record<string, RadarDataPoint[]> = {
    calculus: [
        { subject: '多元函数微分', mastery: 46, practice: 89, error: 21, fullMark: 100 },
        { subject: '级数收敛性', mastery: 39, practice: 56, error: 73, fullMark: 100 },
        { subject: '三重积分', mastery: 95, practice: 70, error: 3, fullMark: 100 },
        { subject: '导数应用', mastery: 34, practice: 17, error: 20, fullMark: 100 },
        { subject: '定积分', mastery: 80, practice: 90, error: 32, fullMark: 100 },
        { subject: '微分方程', mastery: 47, practice: 28, error: 75, fullMark: 100 },
        { subject: '泰勒展开', mastery: 16, practice: 40, error: 60, fullMark: 100 },
    ],
    probability: [
        { subject: '随机变量分布', mastery: 21, practice: 14, error: 25, fullMark: 100 },
        { subject: '条件概率', mastery: 92, practice: 62, error: 16, fullMark: 100 },
        { subject: '数字特征', mastery: 37, practice: 10, error: 47, fullMark: 100 },
        { subject: '大数定律', mastery: 62, practice: 74, error: 31, fullMark: 100 },
        { subject: '中心极限定理', mastery: 79, practice: 66, error: 43, fullMark: 100 },
        { subject: '概率密度', mastery: 7, practice: 2, error: 50, fullMark: 100 },
        { subject: '期望方差', mastery: 83, practice: 67, error: 24, fullMark: 100 },
    ],
    linearAlgebra: [
        { subject: '特征值与特征向量', mastery: 84, practice: 63, error: 51, fullMark: 100 },
        { subject: '矩阵的秩', mastery: 95, practice: 54, error: 13, fullMark: 100 },
        { subject: '线性方程组', mastery: 73, practice: 81, error: 68, fullMark: 100 },
        { subject: '向量相关性', mastery: 26, practice: 8, error: 60, fullMark: 100 },
        { subject: '二次型', mastery: 62, practice: 44, error: 24, fullMark: 100 },
        { subject: '正交变换', mastery: 13, practice: 28, error: 50, fullMark: 100 },
        { subject: '矩阵分解', mastery: 4, practice: 0, error: 0, fullMark: 100 },
    ],
};

// -- 练习掌握率数据 --
const mockPracticeMastery = [
    { name: '定积分', mastered: 8, total: 10 },
    { name: '微分方程', mastered: 3, total: 7 }, // 修改数据以展示不同颜色
    { name: '矩阵运算', mastered: 12, total: 12 },
];

// -- 提问频率数据 --
const mockQueryFrequency = [
    { name: '泰勒展开', count: 12 },
    { name: '拉格朗日中值定理', count: 9 },
    { name: '条件概率', count: 7 },
    { name: '线性相关性', count: 5 },
];

// --- 学习路径数据 (已更新为更丰富的数据结构) ---

// 定义新的数据类型
type LearningPathStep = {
    id: string;
    title: string;
    description: string;
    status: 'completed' | 'in_progress' | 'locked'; // 已完成, 进行中, 未解锁
};

// 使用新的数据结构
const mockLearningPaths: Record<string, LearningPathStep[]> = {
    calculus: [
        { id: 'calc_1', title: '函数极限', description: '理解极限的概念，掌握求极限的基本方法。', status: 'completed' },
        { id: 'calc_2', title: '导数与微分', description: '掌握导数的定义、几何意义及基本求导法则。', status: 'completed' },
        { id: 'calc_3', title: '中值定理与导数应用', description: '学习罗尔、拉格朗日、柯西中值定理。', status: 'in_progress' },
        { id: 'calc_4', title: '不定积分', description: '理解原函数概念，掌握基本积分表和积分方法。', status: 'locked' },
        { id: 'calc_5', title: '定积分及其应用', description: '掌握定积分的几何意义、性质和牛顿-莱布尼茨公式。', status: 'locked' },
        { id: 'calc_6', title: '微分方程', description: '了解微分方程的基本概念，掌握可分离变量的解法。', status: 'locked' },
    ],
    probability: [
        { id: 'prob_1', title: '随机事件与概率', description: '理解样本空间、随机事件，掌握概率的公理化定义。', status: 'completed' },
        { id: 'prob_2', title: '随机变量及其分布', description: '掌握离散型和连续型随机变量的分布函数和概率密度。', status: 'in_progress' },
        { id: 'prob_3', title: '多维随机变量', description: '理解二维随机变量的联合分布、边缘分布和条件分布。', status: 'locked' },
        { id: 'prob_4', title: '数字特征', description: '掌握期望、方差、协方差和相关系数。', status: 'locked' },
    ],
    linearAlgebra: [
        { id: 'la_1', title: '行列式', description: '掌握行列式的性质和计算方法。', status: 'completed' },
        { id: 'la_2', title: '矩阵', description: '掌握矩阵的运算、逆矩阵和分块矩阵。', status: 'completed' },
        { id: 'la_3', title: '向量', description: '理解向量的线性相关性，掌握向量组的秩。', status: 'in_progress' },
        { id: 'la_4', title: '特征值与特征向量', description: '掌握特征值和特征向量的计算与性质。', status: 'locked' },
    ],
};


// --- 子组件 ---

// 雷达图组件
const MasteryRadarChart: React.FC = () => {
    // 1. 添加状态来管理激活的选项卡和指标
    const [activeTab, setActiveTab] = useState('calculus');
    const [activeMetric, setActiveMetric] = useState<'all' | 'mastery' | 'practice' | 'error'>('all');

    // 2. 根据激活的选项卡获取对应的数据
    const activeData = mockRadarData[activeTab as keyof typeof mockRadarData] || [];

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 h-full flex flex-col transition-all duration-300 hover:shadow-xl">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">近期知识点掌握程度</h3>

            {/* 3. 添加选项卡导航 (样式参考 LearningPathView) */}
            <div className="border-b border-gray-200 mb-4">
                <nav className="-mb-px flex space-x-6">
                    <button
                        onClick={() => setActiveTab('calculus')}
                        className={`py-2 px-1 border-b-2 font-medium text-sm ${
                            activeTab === 'calculus'
                                ? 'border-blue-500 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        微积分
                    </button>
                    <button
                        onClick={() => setActiveTab('probability')}
                        className={`py-2 px-1 border-b-2 font-medium text-sm ${
                            activeTab === 'probability'
                                ? 'border-blue-500 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        概率论
                    </button>
                    <button
                        onClick={() => setActiveTab('linearAlgebra')}
                        className={`py-2 px-1 border-b-2 font-medium text-sm ${
                            activeTab === 'linearAlgebra'
                                ? 'border-blue-500 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        线性代数
                    </button>
                </nav>
            </div>

            {/* 4. 雷达图容器 */}
            <div className="flex-grow min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                    {/* 添加 key={activeTab} 是一个重要技巧
                      它能确保在切换数据时，recharts 组件会完全重新渲染，
                      避免旧数据残留或动画错误的问题。
                    */}
                    <RadarChart 
                        key={activeTab} 
                        cx="50%" 
                        cy="50%" 
                        outerRadius="80%" 
                        data={activeData}
                    >
                        <PolarGrid gridType="circle" />
                        <PolarAngleAxis 
                            dataKey="subject" 
                            tick={{ fill: '#4B5563', fontSize: 12 }}
                            axisLine={{ stroke: '#E5E7EB' }}
                        />
                        <PolarRadiusAxis 
                            angle={30} 
                            domain={[0, 100]}
                            axisLine={false}
                            tick={{ fill: '#4B5563', fontSize: 10 }}
                        />
                        {(activeMetric === 'all' || activeMetric === 'mastery') && (
                            <Radar 
                                name="掌握度" 
                                dataKey="mastery" 
                                stroke="#3B82F6" 
                                fill="#60A5FA" 
                                fillOpacity={activeMetric === 'all' ? 0.3 : 0.6}
                                dot={true}
                            />
                        )}
                        {(activeMetric === 'all' || activeMetric === 'practice') && (
                            <Radar 
                                name="练习量" 
                                dataKey="practice" 
                                stroke="#10B981" 
                                fill="#34D399" 
                                fillOpacity={activeMetric === 'all' ? 0.3 : 0.6}
                                dot={true}
                            />
                        )}
                        {(activeMetric === 'all' || activeMetric === 'error') && (
                            <Radar 
                                name="练习错误率" 
                                dataKey="error" 
                                stroke="#d73939ff" 
                                fill="#e83b3bff"
                                fillOpacity={activeMetric === 'all' ? 0.3 : 0.6}
                                dot={true}
                            />
                        )}
                        
                        {/* 自定义图例按钮 */}
                        <g>
                            <foreignObject x="0" y="90%" width="100%" height="50">
                                <div className="flex justify-center items-center gap-4 px-4"
                                     style={{ fontFamily: 'inherit' }}>
                                    <div
                                        onMouseEnter={() => setActiveMetric('mastery')}
                                        onMouseLeave={() => setActiveMetric('all')}
                                        className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm transition-all cursor-pointer ${
                                            activeMetric === 'all' || activeMetric === 'mastery'
                                                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                                                : 'bg-gray-100 text-gray-500 opacity-50 hover:opacity-75'
                                        }`}
                                    >
                                        <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                                        掌握度
                                    </div>
                                    <div
                                        onMouseEnter={() => setActiveMetric('practice')}
                                        onMouseLeave={() => setActiveMetric('all')}
                                        className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm transition-all cursor-pointer ${
                                            activeMetric === 'practice'
                                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                : activeMetric === 'all'
                                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                : 'bg-gray-100 text-gray-500 opacity-50 hover:opacity-75'
                                        }`}
                                    >
                                        <span className="w-3 h-3 rounded-full bg-green-500"></span>
                                        练习量
                                    </div>
                                    <div
                                        onMouseEnter={() => setActiveMetric('error')}
                                        onMouseLeave={() => setActiveMetric('all')}
                                        className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm transition-all cursor-pointer ${
                                            activeMetric === 'error'
                                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                                : activeMetric === 'all'
                                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                                : 'bg-gray-100 text-gray-500 opacity-50 hover:opacity-75'
                                        }`}
                                    >
                                        <span className="w-3 h-3 rounded-full bg-red-500"></span>
                                        练习错误率
                                    </div>
                                </div>
                            </foreignObject>
                        </g>
                        <Tooltip 
                            contentStyle={{
                                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                borderRadius: '6px',
                                border: '1px solid #E5E7EB',
                                padding: '8px'
                            }}
                        />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

// 练习掌握率组件
const PracticeMasteryView: React.FC = () => {

    // 根据百分比返回不同颜色的帮助函数
    const getProgressBarColor = (percentage: number) => {
        if (percentage < 40) return 'bg-red-500';
        if (percentage < 80) return 'bg-yellow-400';
        return 'bg-green-500';
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">练习推荐掌握率</h3>
            <ul className="space-y-4">
                {mockPracticeMastery.map(item => {
                    const percentage = (item.mastered / item.total) * 100;
                    return (
                        <li key={item.name}>
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-sm font-medium text-gray-700">{item.name}</span>
                                <span className="text-sm font-medium text-gray-500">{item.mastered} / {item.total}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                    className={`${getProgressBarColor(percentage)} h-2.5 rounded-full transition-all duration-500`}
                                    style={{ width: `${percentage}%` }}
                                ></div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

// 提问频率组件
const QueryFrequencyView: React.FC = () => {
    
    // 按降序排序
    const sortedData = [...mockQueryFrequency].sort((a, b) => b.count - a.count);
    
    // 找到最大值，用于计算条形图的相对百分比
    const maxCount = sortedData.length > 0 ? sortedData[0].count : 1;

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl flex flex-col">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">高频提问知识点</h3>
            
            <ul className="space-y-4">
                {sortedData.map(item => {
                    // 计算当前项占最大项的百分比
                    const percentage = (item.count / maxCount) * 100;
                    
                    return (
                        <li key={item.name}>
                            {/* 顶部：标签和次数 */}
                            <div className="flex justify-between items-center mb-1 text-sm">
                                <span className="font-medium text-gray-800">{item.name}</span>
                                <span className="font-semibold text-gray-600">{item.count}次</span>
                            </div>
                            {/* 底部：微型条形图 */}
                            <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                    className="bg-blue-400 h-2 rounded-full transition-all duration-500"
                                    style={{ width: `${percentage}%` }}
                                ></div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

// --- 学习路径组件 (美化增强版) ---
const LearningPathView: React.FC = () => {
    const [activeTab, setActiveTab] = useState('calculus');

    // 帮助函数：根据状态获取时间轴圆点的样式
    const getDotClasses = (status: LearningPathStep['status']) => {
        switch (status) {
            case 'completed':
                return 'bg-green-500 ring-green-500'; // 已完成
            case 'in_progress':
                return 'bg-blue-500 ring-blue-500'; // 进行中
            case 'locked':
                return 'bg-gray-400 ring-gray-400'; // 未解锁
        }
    };

    // 帮助函数：根据状态获取卡片的样式
    const getCardClasses = (status: LearningPathStep['status']) => {
        switch (status) {
            case 'completed':
                return 'bg-white border-gray-200 opacity-80 hover:opacity-100';
            case 'in_progress':
                return 'bg-white border-blue-300 shadow-lg'; // 高亮进行中
            case 'locked':
                return 'bg-gray-50 border-gray-200 opacity-60';
        }
    };
    
    // 帮助函数：根据状态获取按钮
    const getButton = (status: LearningPathStep['status']) => {
        switch (status) {
            case 'completed':
                return (
                    <button className="text-sm font-medium text-blue-600 hover:text-blue-800">
                        复习知识点 &rarr;
                    </button>
                );
            case 'in_progress':
                return (
                    <button className="text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 px-3 py-1 rounded-md shadow-sm">
                        继续学习 &rarr;
                    </button>
                );
            case 'locked':
                return (
                     <button className="text-sm font-medium text-gray-500 cursor-not-allowed" disabled>
                        (未解锁)
                    </button>
                );
        }
    }

    // 渲染学习路径
    const renderPath = (path: LearningPathStep[]) => (
        <div className="relative pl-10">
            {/* 垂直时间线 */}
            <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-200" />
            
            <ul className="space-y-6">
                {path.map((point, index) => (
                    <li key={point.id} className="relative flex items-start">
                        {/* 时间轴上的圆点 */}
                        <div className={`absolute left-[-20px] z-10 flex h-10 w-10 items-center justify-center rounded-full ring-8 ring-white ${getDotClasses(point.status)}`}>
                            <span className="font-bold text-white">{index + 1}</span>
                        </div>
                        
                        {/* 路径节点卡片 */}
                        <div className={`flex-1 p-4 pl-10 rounded-lg border transition-all duration-300 ${getCardClasses(point.status)}`}>
                            <div className="flex justify-between items-center">
                                <h4 className={`font-semibold ${point.status === 'locked' ? 'text-gray-600' : 'text-gray-900'}`}>
                                    {point.title}
                                </h4>
                                {point.status === 'completed' && <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-0.5 rounded-full">已掌握</span>}
                            </div>
                            <p className={`mt-2 text-sm ${point.status === 'locked' ? 'text-gray-500' : 'text-gray-700'}`}>
                                {point.description}
                            </p>
                            <div className="mt-3 text-right">
                                {getButton(point.status)}
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
    
    // 获取当前激活的路径数据
    const activePath = mockLearningPaths[activeTab as keyof typeof mockLearningPaths] || [];
    // 计算进度
    const completedCount = activePath.filter(p => p.status === 'completed').length;
    const totalCount = activePath.length;
    const percentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 col-span-1 lg:col-span-3 transition-all duration-300 hover:shadow-xl">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">推荐学习路径</h3>
            
            {/* 1. 标签页 */}
            <div className="border-b border-gray-200 mb-4">
                <nav className="-mb-px flex space-x-6">
                    <button onClick={() => setActiveTab('calculus')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'calculus' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>微积分</button>
                    <button onClick={() => setActiveTab('probability')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'probability' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>概率论</button>
                    <button onClick={() => setActiveTab('linearAlgebra')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'linearAlgebra' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>线性代数</button>
                </nav>
            </div>
            
            {/* 2. 整体进度条 */}
            <div className="mb-6">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">路径完成度</span>
                    <span className="text-sm font-medium text-blue-600">{completedCount} / {totalCount} 章节</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className="bg-blue-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${percentage}%` }}></div>
                </div>
            </div>

            {/* 3. 路径内容 */}
            <div>
                {activeTab === 'calculus' && renderPath(mockLearningPaths.calculus)}
                {activeTab === 'probability' && renderPath(mockLearningPaths.probability)}
                {activeTab === 'linearAlgebra' && renderPath(mockLearningPaths.linearAlgebra)}
            </div>
        </div>
    );
};

// --- 学习导航主页面组件 ---
const LearningNavigationPage: React.FC = () => {
    return (
        <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-gradient-to-br from-sky-50 to-slate-50">
            <div className="max-w-7xl mx-auto">
                {/* <h2 className="text-3xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500">
                    学习导航
                </h2>
                */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <MasteryRadarChart />
                    </div>
                    <div className="space-y-6">
                        <PracticeMasteryView />
                        <QueryFrequencyView />
                    </div>
                    <div className="lg:col-span-3">
                       <LearningPathView />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LearningNavigationPage;