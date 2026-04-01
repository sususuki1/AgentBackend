import React, { useState, useEffect } from 'react';
import { useVoiceChat } from './hooks/useVoiceChat'; 
import { VoiceChatPanel } from './VoiceChatPanel'; 
// --- 1. 数据类型定义 ---

interface CourseVideo {
  id: string;
  title: string;
  thumbnailUrl: string; 
  duration: string; 
  knowledgePoint: string;
  bvid: string; // 用于Bilibili播放器
  p?: number;
}

// --- 2. 模拟数据 ---
const mockRecommendedVideos: CourseVideo[] = [
    { id: 'v001', title: '【宋浩老师】泰勒公式', thumbnailUrl: 'https://i2.hdslb.com/bfs/archive/24a248a56e1b73efb7dea74789d42274994ea63c.jpg', duration: '18:30', knowledgePoint: '泰勒公式', bvid: 'BV1CAxaeHEeH',p:31 },
    { id: 'v002', title: '【宋浩老师】牛顿-莱布尼兹公式', thumbnailUrl: 'https://img.youtube.com/vi/T-c2ss-iOqE/hqdefault.jpg', duration: '09:15', knowledgePoint: '牛顿-莱布尼兹公式', bvid: 'BV1CAxaeHEeH' , p:48},
    { id: 'v003', title: '【宋浩老师】定积分的定义', thumbnailUrl: 'https://img.youtube.com/vi/b_Cg-GGg-m8/hqdefault.jpg', duration: '22:05', knowledgePoint: '定积分', bvid: 'BV1CAxaeHEeH' ,p:45},
];

const allMockVideos: CourseVideo[] = [
    ...mockRecommendedVideos,
    { id: 'v004', title: '格林公式及其应用', thumbnailUrl: 'https://img.youtube.com/vi/Zxm4_1yY3Yk/hqdefault.jpg', duration: '14:50', knowledgePoint: '格林公式', bvid: 'BV1CAxaeHEeH' , p:142},
    { id: 'v005', title: '洛必达法则', thumbnailUrl: 'https://img.youtube.com/vi/G-IElv_bgeA/hqdefault.jpg', duration: '11:20', knowledgePoint: '矩阵的秩', bvid: 'BV1CAxaeHEeH' ,p:30},
    { id: 'v006', title: '定积分的几何应用：求面积', thumbnailUrl: 'https://img.youtube.com/vi/yoL-TIEW9m0/hqdefault.jpg', duration: '13:00', knowledgePoint: '定积分', bvid: 'BV18x411M7xL' },
    { id: 'v007', title: '泰勒公式的终极奥义', thumbnailUrl: 'https://img.youtube.com/vi/4a1-UoNzuuI/hqdefault.jpg', duration: '35:10', knowledgePoint: '泰勒展开', bvid: 'BV1vb411W76E' },
];


// --- 4. 可重用的视频卡片子组件 ---

const VideoCard: React.FC<{ video: CourseVideo }> = ({ video }) => {
    const partNumber = video.p || 1;
    const embedUrl = `//player.bilibili.com/player.html?bvid=${video.bvid}&isOutside=true&p=${partNumber}&danmaku=0&autoplay=0`;
 
    return (
        <div 
            className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden transition-all duration-300 hover:shadow-lg"
        >
            <div className="flex justify-between items-center px-4 pt-4 pb-2 gap-2">
                <h4 className="font-semibold text-gray-800 truncate min-w-0" title={video.title}>
                    {video.title}
                </h4>
                <span className="flex-shrink-0 text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
                    {video.knowledgePoint}
                </span>
            </div>
            
            <div className="w-full aspect-video">
                <iframe 
                  src={embedUrl}
                  style={{ border: 'none' }} 
                  allowFullScreen={true}
                  allow="encrypted-media"
                  width="100%"
                  height="100%"
                >
                </iframe>
            </div>
        </div>
    );
};


// --- 搜索图标 ---
const SearchIcon: React.FC<{ className: string }> = ({ className }) => (
    <img
        src="./icon/search.png" 
        alt="检索"
        className={className} 
    />
);

// --- 关闭图标 ---
const CloseIcon: React.FC<{ className: string }> = ({ className }) => (
    <img
        src="./icon/close.png" 
        alt="关闭"
        className={className} 
    />
);

// --- 定义 Props 接口 ---
interface SmartClassroomPageProps {
  onAuthFailure: () => void;
}


// --- 5. 智慧课堂主页面组件 ---

const SmartClassroomPage: React.FC<SmartClassroomPageProps> = ({ onAuthFailure }) => {
    
    const [recommendedVideos, setRecommendedVideos] = useState<CourseVideo[]>([]);
    const [isLoadingRecs, setIsLoadingRecs] = useState(true);
    const [errorRecs, setErrorRecs] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchedVideos, setSearchedVideos] = useState<CourseVideo[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    
    
    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    
    const { status, error, startSession, stopSession } = useVoiceChat(); //
    
    // --- 监听语音助手的错误状态 ---
    useEffect(() => {
        // 检查状态是否为 'error' 并且 'error' 消息存在
        if (status === 'error' && error) { //
            // 检查错误消息是否表明认证失败
            if (error.includes('401') || error.includes('认证') || error.includes('未登录')) {
                // 调用从 App.tsx 传入的函数, 触发登录弹窗
                onAuthFailure();
            }
        }
    }, [status, error, onAuthFailure]); // 依赖项数组

    
    
    useEffect(() => {
        setIsLoadingRecs(true);
        const timer = setTimeout(() => {
            try {
                setRecommendedVideos(mockRecommendedVideos);
                setErrorRecs(null);
            } catch (err) {
                setErrorRecs("无法加载推荐视频。");
            } finally {
                setIsLoadingRecs(false);
            }
        }, 1000); 

        return () => clearTimeout(timer);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedQuery = searchQuery.trim();
        if (!trimmedQuery) return;
        setIsSearching(true);
        setHasSearched(true); 
        const searchTimer = setTimeout(() => {
            const query = trimmedQuery.toLowerCase();
            const results = allMockVideos.filter(video => 
                video.knowledgePoint.toLowerCase().includes(query) ||
                video.title.toLowerCase().includes(query)
            );
            setSearchedVideos(results);
            setIsSearching(false);
        }, 500);
        return () => clearTimeout(searchTimer);
    };

    const handleBackToRecommendations = () => {
        setHasSearched(false);
        setSearchedVideos([]);
        setSearchQuery('');
    };

    const videosToDisplay = hasSearched ? searchedVideos : recommendedVideos;
    return (
        // --- 1. Main Scrollable Container ---
        // 整个页面现在是一个可滚动区域
        <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-transparent">
            
           {/* --- 2. 悬浮搜索栏 --- */}
            <div className="fixed bottom-24 right-5 z-50 p-2">
                
                {/* 2. Flex 容器 (用于对齐按钮和表单) */}
                <div className={`
                    flex items-center gap-2 h-14 
                    transition-all duration-300 ease-in-out
                    ${isSearchExpanded 
                        ? 'p-2 bg-gradient-to-br from-sky-50 to-slate-50 border border-gray-200 shadow-lg rounded-lg' 
                        : 'bg-transparent'
                    }
                `}>
                    
                    

                    {/* 2. 动画容器 */}
                    <div 
                        className={`
                            transition-all duration-300 ease-in-out overflow-hidden
                            ${isSearchExpanded ? 'max-w-xl opacity-100' : 'max-w-0 opacity-0'}
                        `}
                    >
                        {/* 3. 搜索表单 */}
                        <div className="flex flex-col">
                            <form onSubmit={handleSearch} className="flex gap-2">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="请搜索您需要的知识点"
                                    className="w-96 p-2 text-sm border border-gray-300 bg-white rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    type="submit"
                                    disabled={isSearching}
                                    className="bg-blue-600 text-white font-semibold py-2 px-4 text-sm rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:bg-gray-400"
                                >
                                    {isSearching ? '检索中...' : '检索'}
                                </button>
                            </form>
                            {isSearching && <p className="text-gray-500 text-sm mt-1 ml-1">正在检索视频...</p>}
                        </div>
                    </div>
                    {/* 3. 切换按钮 (核心) */}
                    <button 
                        onClick={() => setIsSearchExpanded(!isSearchExpanded)}
                        className={`
                            p-3 rounded-full transition-all duration-300
                            flex-shrink-0 flex items-center justify-center
                            ${isSearchExpanded 
                                ? 'hover:bg-gray-200' 
                                : 'w-14 h-14 bg-white shadow-lg border border-gray-200 hover:bg-gray-100'
                            }
                        `}
                        title={isSearchExpanded ? "关闭检索" : "打开检索"}
                    >
                        {isSearchExpanded ? (
                            <CloseIcon className="h-5 w-5 text-gray-700" />
                        ) : (
                            <SearchIcon className="h-5 w-5 text-gray-700" />
                        )}
                    </button>
                </div>
            </div>

            {/* --- 3. 主内容区 (可滚动) --- */}
            <div className="max-w-7xl mx-auto space-y-10">
                <section>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-bold text-gray-800">
                            {hasSearched ? `关于 “${searchQuery}” 的检索结果` : "根据您近期学习情况推荐"}
                        </h2>
                        
                        {hasSearched && (
                            <button 
                                onClick={handleBackToRecommendations} 
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
                            >
                                <span>&larr;</span> 返回推荐列表
                            </button>
                        )}
                    </div>

                    {!hasSearched && isLoadingRecs && <p className="text-gray-500">正在加载个性化推荐...</p>}
                    {!hasSearched && errorRecs && <p className="text-red-500">{errorRecs}</p>}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
                        {videosToDisplay.map(video => (
                            <VideoCard 
                                key={video.id} 
                                video={video} 
                            />
                        ))}
                    </div>

                    {hasSearched && !isSearching && videosToDisplay.length === 0 && (
                        <div className="text-center py-10 bg-white rounded-lg shadow-sm border border-gray-200">
                            <p className="text-gray-500">未找到关于 “{searchQuery}” 的相关视频。</p>
                        </div>
                    )}
                </section>
            </div>

            <VoiceChatPanel
                status={status}
                error={error}
                onStart={startSession}
                onStop={stopSession}
                onClose={() => {}}
            />
        </div>
    );
};

export default SmartClassroomPage;