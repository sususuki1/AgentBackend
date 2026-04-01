// src/RecommendationsPage.tsx

import React, { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import MarkdownLatexRenderer from './MarkdownLatexRenderer';

// -------------------
// 1. 类型定义
// -------------------
interface PracticeProblem {
    ID: string;
    Content: string;
    Answer: string;
    Category: 'choice' | 'fill' | 'judgment' | '解答题' | string;
    Level: string;
    ChoiceA?: string;
    ChoiceB?: string;
    ChoiceC?: string;
    ChoiceD?: string;
    DetailedSolution: string;
    AssociatedKnowledge?: { ID: string; Title: string; }[];
    isMastered: boolean;
}

interface LocalKnowledgePoint {
    ID: string;
    Title: string;
    Content:string;
    problems?: PracticeProblem[];
    isLoadingProblems?: boolean;
}

interface ProblemStatus {
    mastered: boolean;
    problem_id: string;
}


type MasteryStatusResponse = ProblemStatus[];


// -------------------
// 2. API 调用函数
// -------------------

const fetchKnowledgePoints = async (keyword: string,onAuthFailure: () => void): Promise<LocalKnowledgePoint[]> => {
    const apiEndpoint = 'https://agent.231017.xyz/api/v1/knowledge/list';
    if (!keyword.trim()) return [];
    const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: "", keyword: keyword, origin: "" }),
    });
    if (!response.ok) {
        if (response.status === 401) {
            onAuthFailure();
            return []; // 返回空数组以停止执行
        }
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `网络响应错误: ${response.statusText}`);
    }
    return await response.json();
};

const fetchProblemsByKnowledge = async (knowledgeId: string, knowledgeTitle: string, onAuthFailure: () => void): Promise<Omit<PracticeProblem, 'isMastered'>[]> => {
    const apiEndpoint = 'https://agent.231017.xyz/api/v1/problem/byknowledge';
    const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
            knowledge_id: knowledgeId,
            knowledge_title: knowledgeTitle,
        }),
    });
    if (!response.ok) {
        if (response.status === 401) {
            onAuthFailure();
            return [];
        }
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `获取习题失败: ${response.statusText}`);
    }
    return await response.json();
};

const markProblemAsSolved = async (problemId: string, onAuthFailure: () => void) => {
    const apiEndpoint = 'https://agent.231017.xyz/api/v1/problem/solve';
    const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
            problem_id: problemId,
        }),
    });
    if (!response.ok) {
        if (response.status === 401) {
            onAuthFailure();
            return { success: false };
        }
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `标记已掌握失败: ${response.statusText}`);
    }
    return { success: true };
};

const fetchMasteryStatus = async (knowledgeId: string, onAuthFailure: () => void): Promise<MasteryStatusResponse> => {
    const apiEndpoint = `https://agent.231017.xyz/api/v1/knowledge/${knowledgeId}/status`;
    const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
    });
    if (!response.ok) {
        if (response.status === 401) {
            onAuthFailure();
            return [];
        }
        if (response.status === 404) {
            return [];
        }
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `获取掌握状态失败: ${response.statusText}`);
    }
    return await response.json();
};

const fetchRecommendedProblems = async (onAuthFailure: () => void): Promise<Omit<PracticeProblem, 'isMastered'>[]> => {
    const apiEndpoint = 'https://agent.231017.xyz/api/v1/problem/recommend';
    const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
    });
    if (!response.ok) {
        if (response.status === 401) {
            onAuthFailure();
            return [];
        }
        throw new Error(`获取推荐题目失败: ${response.statusText}`);
    }
    const data = await response.json();
    return data.problems || [];
};

// -------------------
// 3. 独立的习题卡片子组件
// -------------------
interface ProblemCardProps {
    problem: PracticeProblem;
    isSubmitting: boolean;
    onMarkAsMastered: (problemId: string) => void;
}

const ProblemCard: React.FC<ProblemCardProps> = ({ problem, isSubmitting, onMarkAsMastered }) => {


    const renderQuestionStem = () => {
        const content = <MarkdownLatexRenderer >{problem.Content}</MarkdownLatexRenderer>;

        if (problem.Category === 'choice') {
            return (
                <>
                    {content}
                    <div className="mt-4 space-y-1 text-gray-800">
                        {problem.ChoiceA && (
                            <div className="flex items-start p-2 rounded-md hover:bg-gray-200/50">
                                <span className="font-semibold mr-2 mt-1">A.</span>
                                <div className="prose prose-slate max-w-none">
                                    <MarkdownLatexRenderer >{problem.ChoiceA}</MarkdownLatexRenderer>
                                </div>
                            </div>
                        )}
                        {problem.ChoiceB && (
                            <div className="flex items-start p-2 rounded-md hover:bg-gray-200/50">
                                <span className="font-semibold mr-2 mt-1">B.</span>
                                <div className="prose prose-slate max-w-none">
                                    <MarkdownLatexRenderer >{problem.ChoiceB}</MarkdownLatexRenderer>
                                </div>
                            </div>
                        )}
                        {problem.ChoiceC && (
                            <div className="flex items-start p-2 rounded-md hover:bg-gray-200/50">
                                <span className="font-semibold mr-2 mt-1">C.</span>
                                <div className="prose prose-slate max-w-none">
                                    <MarkdownLatexRenderer >{problem.ChoiceC}</MarkdownLatexRenderer>
                                </div>
                            </div>
                        )}
                        {problem.ChoiceD && (
                            <div className="flex items-start p-2 rounded-md hover:bg-gray-200/50">
                                <span className="font-semibold mr-2 mt-1">D.</span>
                                <div className="prose prose-slate max-w-none">
                                    <MarkdownLatexRenderer >{problem.ChoiceD}</MarkdownLatexRenderer>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            );
        }
        
        return content;
    };

    return (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <div className="flex items-start justify-between mb-4">
                <div className="prose prose-slate max-w-none">{renderQuestionStem()}</div>
                <button
                    onClick={() => onMarkAsMastered(problem.ID)}
                    disabled={problem.isMastered || isSubmitting}
                    className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ml-4 mt-1 whitespace-nowrap ${
                        problem.isMastered ? 'bg-green-100 text-green-700 cursor-default'
                        : isSubmitting ? 'bg-gray-200 text-gray-500 cursor-wait'
                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                >
                    {problem.isMastered ? '已掌握' : isSubmitting ? '提交中...' : '标记为已掌握'}
                </button>
            </div>
            <details className="group mb-2">
                <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800 list-none flex items-center">
                    查看答案
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </summary>
                <div className="mt-3 pt-4 border-t border-gray-200 prose prose-sm max-w-none text-gray-600">
                    <div className="flex items-center gap-x-2">
                        <h4 className="font-semibold text-sm text-blue-700 flex-shrink-0">正确答案:</h4>
                        <div className="prose prose-slate max-w-none text-blue-700 font-bold">
                            <MarkdownLatexRenderer >{`$${problem.Answer}$`}</MarkdownLatexRenderer>
                        </div>
                    </div>
                    <div>
                        <h4 className="font-semibold text-sm text-gray-700 mb-2">详细解析:</h4>
                        <div className="prose prose-slate max-w-none">
                            <MarkdownLatexRenderer >{problem.DetailedSolution.replaceAll("\\n","\n\n")}</MarkdownLatexRenderer>
                        </div>
                    </div>
                </div>
            </details>
        </div>
    );
};


// -------------------
// 4. 推荐页面主组件
// -------------------
interface RecommendationsPageProps {
    isLoggedIn: boolean;
    onRequestLogin: () => void;
    onAuthFailure: () => void;
}

const RecommendationsPage: React.FC<RecommendationsPageProps> = ({ isLoggedIn, onRequestLogin, onAuthFailure }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LocalKnowledgePoint[] | null>(null);
    const [submittingProblemId, setSubmittingProblemId] = useState<string | null>(null);
    const [suggestions, setSuggestions] = useState<LocalKnowledgePoint[]>([]);
    const [isSuggestionsVisible, setIsSuggestionsVisible] = useState(false);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const [recommendedProblems, setRecommendedProblems] = useState<PracticeProblem[]>([]);
    const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
    const [showRecommendations, setShowRecommendations] = useState(true);

    useEffect(() => {
        if (isLoggedIn) {
            setIsLoadingRecommendations(true);
            fetchRecommendedProblems(onAuthFailure)
                .then(async (problems) => {
                    if (problems.length === 0) return;
                    const knowledgeIds = new Set<string>();
                    problems.forEach(p => {
                        p.AssociatedKnowledge?.forEach(k => knowledgeIds.add(k.ID));
                    });

                    const statusPromises = Array.from(knowledgeIds).map(id => fetchMasteryStatus(id,onAuthFailure));
                    const statusResults = await Promise.all(statusPromises);

                    const allSolvedIds = new Set<string>();
                    statusResults.forEach(statusList => {
                        statusList.forEach(status => {
                            if (status.mastered) {
                                allSolvedIds.add(status.problem_id);
                            }
                        });
                    });

                    const problemsWithStatus: PracticeProblem[] = problems.map(p => ({
                        ...p,
                        isMastered: allSolvedIds.has(p.ID),
                    }));

                    setRecommendedProblems(problemsWithStatus);
                })
                .catch(() => {
                    console.error("无法加载推荐题目。");
                })
                .finally(() => {
                    setIsLoadingRecommendations(false);
                });
        }
    }, [isLoggedIn,onAuthFailure]);

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setSuggestions([]);
            return;
        }
        const timerId = setTimeout(() => {
            if (isLoggedIn) {
                 fetchKnowledgePoints(searchTerm,onAuthFailure)
                    .then(data => setSuggestions(data))
                    .catch(() => setSuggestions([]));
            }
        }, 300);
        return () => clearTimeout(timerId);
    }, [searchTerm, isLoggedIn,onAuthFailure]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setIsSuggestionsVisible(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const performSearch = async (query: string) => {
        if (!isLoggedIn) {
            setError("请先登录后再进行搜索。");
            onRequestLogin();
            return;
        }
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);
        setResults(null);
        setSuggestions([]);
        setIsSuggestionsVisible(false);
        setShowRecommendations(false);

        try {
            const resultData = await fetchKnowledgePoints(query, onAuthFailure); // <-- 传递 onAuthFailure
            if (resultData.length === 0 && !error) { // 检查是否因 401 返回空
                 setResults([]);
                 if (!error) setError(`没有找到与 "${query}" 相关的知识点。`);
            } else {
                setResults(resultData);
            }
            if (!resultData || resultData.length === 0) {
                setError(`没有找到与 "${query}" 相关的知识点。`);
            }
        } catch (err: any) {
            setError(err.message || '发生未知错误');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFetchProblems = async (knowledgeId: string) => {
        if (!isLoggedIn) {
            setError("请先登录后再获取习题。");
            onRequestLogin();
            return;
        }
        if (!results) return;

        setResults(prev => prev!.map(item => item.ID === knowledgeId ? { ...item, isLoadingProblems: true } : item));

        try {
            const targetKnowledge = results.find(item => item.ID === knowledgeId)!;
            
            const [problemsData, masteryStatusData] = await Promise.all([
                fetchProblemsByKnowledge(knowledgeId, targetKnowledge.Title,onAuthFailure),
                fetchMasteryStatus(knowledgeId,onAuthFailure)
            ]);

            const solvedStatusMap = new Map(masteryStatusData.map(status => [status.problem_id, status.mastered]));

            const problemsWithStatus: PracticeProblem[] = problemsData.map(p => ({
                ...p,
                isMastered: solvedStatusMap.get(p.ID) || false
            }));
            
            setResults(prev => prev!.map(item =>
                item.ID === knowledgeId
                    ? { ...item, problems: problemsWithStatus, isLoadingProblems: false }
                    : item
            ));

        } catch (err: any) {
            alert(err.message);
            setResults(prev => prev!.map(item => item.ID === knowledgeId ? { ...item, isLoadingProblems: false } : item));
        }
    };

    const handleMarkProblemAsMastered = (problemId: string) => {
        setSubmittingProblemId(problemId);
        markProblemAsSolved(problemId,onAuthFailure)
            .then((response) => {
                if (!response.success) return; // 如果因 401 失败，则不更新状态
                setResults(prevResults =>
                    prevResults?.map(kPoint => ({
                        ...kPoint,
                        problems: kPoint.problems?.map(prob =>
                            prob.ID === problemId ? { ...prob, isMastered: true } : prob
                        ),
                    })) ?? null
                );
                setRecommendedProblems(prevRecs =>
                    prevRecs.map(prob =>
                        prob.ID === problemId ? { ...prob, isMastered: true } : prob
                    )
                );
            })
            .catch(err => alert(err.message))
            .finally(() => setSubmittingProblemId(null));
    };

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        performSearch(searchTerm);
    };

    const handleSuggestionClick = (suggestionTitle: string) => {
        setSearchTerm(suggestionTitle);
        setIsSuggestionsVisible(false);
        performSearch(suggestionTitle);
    };

    const handleBackToRecommendations = () => {
        setResults(null);
        setError(null);
        setShowRecommendations(true);
    };

    return (
        <div className="flex-1 p-6 md:p-8 bg-gradient-to-br from-sky-50 to-slate-50 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">知识点查询 & 练习</h2>
                <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
                    <div className="relative" ref={searchContainerRef}>
                        <form onSubmit={handleFormSubmit}>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onFocus={() => setIsSuggestionsVisible(true)}
                                placeholder={isLoggedIn ? "输入“二阶”或“极限”等关键字试试" : "请先登录以使用查询功能"}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-shadow"
                                autoComplete="off"
                                disabled={!isLoggedIn}
                            />
                            {isSuggestionsVisible && suggestions.length > 0 && (
                                <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                    {suggestions.map(suggestion => (
                                        <li
                                            key={suggestion.ID}
                                            className="px-4 py-2 text-gray-700 cursor-pointer hover:bg-blue-50"
                                            onClick={() => handleSuggestionClick(suggestion.Title)}
                                        >
                                            {suggestion.Title}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </form>
                    </div>
                </div>
                {/* 搜索结果时显示返回推荐练习按钮 */}
                {!showRecommendations && (
                    <button
                        onClick={handleBackToRecommendations}
                        className="mb-6 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                    >返回推荐练习</button>
                )}
                {/* 推荐练习区域，仅在 showRecommendations=true 时显示 */}
                {isLoggedIn && showRecommendations && (
                    <div className="mb-8">
                        <h3 className="text-xl font-semibold text-gray-800 mb-4">根据知识点掌握程度为您推荐</h3>
                        {isLoadingRecommendations ? (
                            <div className="text-center py-5">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                            </div>
                        ) : recommendedProblems.length > 0 ? (
                            <div className="space-y-4">
                                {recommendedProblems.map(problem => (
                                    <ProblemCard
                                        key={`rec-${problem.ID}`}
                                        problem={problem}
                                        isSubmitting={submittingProblemId === problem.ID}
                                        onMarkAsMastered={handleMarkProblemAsMastered}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center text-gray-500 py-5 bg-white rounded-xl shadow-md">
                                暂无推荐练习，先去搜索一些知识点学习吧！
                            </div>
                        )}
                    </div>
                )}
                {/* 搜索结果区域，仅在 showRecommendations=false 时显示 */}
                {results && results.length > 0 && !showRecommendations && (
                    <div className="space-y-6">
                        {results.map((item) => (
                             <div key={item.ID} className="bg-white rounded-xl shadow-lg p-6 animate-fade-in">
                                <h3 className="text-xl font-bold text-blue-800 mb-3">{item.Title}</h3>
                                <div className="prose prose-slate max-w-none text-gray-700 mb-6">
                                    <MarkdownLatexRenderer >{item.Content}</MarkdownLatexRenderer>
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-200">
                                    {!item.problems && (
                                        <button
                                            onClick={() => handleFetchProblems(item.ID)}
                                            disabled={item.isLoadingProblems}
                                            className="w-full text-center px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-wait"
                                        >
                                            {item.isLoadingProblems ? '正在加载习题...' : '去练习'}
                                        </button>
                                    )}
                                    {item.problems && (
                                        <div className="mt-4 space-y-4">
                                            <h4 className="text-lg font-semibold text-gray-800">相关练习</h4>
                                            {item.problems.map(problem => (
                                                <ProblemCard
                                                    key={problem.ID}
                                                    problem={problem}
                                                    isSubmitting={submittingProblemId === problem.ID}
                                                    onMarkAsMastered={() => handleMarkProblemAsMastered(problem.ID)}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                {/* 错误和加载提示保持原有逻辑 */}
                {isLoading && (
                    <div className="text-center py-10">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="mt-4 text-gray-600">正在努力寻找中...</p>
                    </div>
                )}
                {error && !isLoading && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">
                        <strong className="font-bold">提示：</strong>
                        <span className="block sm:inline ml-2">{error}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecommendationsPage;