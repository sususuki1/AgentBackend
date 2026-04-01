// src/GeoGebraRenderer.tsx

import React, { useEffect, useRef, useId } from 'react';

// 扩展 window 类型以包含 GGBApplet
declare global {
    interface Window { 
        GGBApplet: new (params: any, use3D: boolean) => any; 
    }
}

interface GeoGebraRendererProps {
    expression: string;
}

// --- 已删除 ---
// 整个 'convertLatexToGebra' 函数已不再需要，
// 因为我们找到了正确的 API：evalLaTeX()

const GeoGebraRenderer: React.FC<GeoGebraRendererProps> = ({ expression }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const appletContainerId = `ggb-container-${useId()}`;

    useEffect(() => {
        const currentContainer = containerRef.current;
        if (!currentContainer) return;

        if (typeof window.GGBApplet === 'undefined') {
            console.error("GeoGebra script (deployggb.js) 未加载。");
            currentContainer.innerHTML = `<div class="text-red-500 font-bold p-4 bg-red-50 border border-red-200 rounded-lg">GeoGebra 脚本未加载。无法渲染函数图像。</div>`;
            return;
        }

        currentContainer.innerHTML = ''; 

        const params = {
            // "graphing" 仍然是最好的 appName，因为它默认隐藏了列表
            "appName": "classic", 
            "width": 600,
            "height": 400,
            perspective: "G",
            "showToolBar": false,
            "showAlgebraInput": false,
            "showMenuBar": false,
            "enableLabelDrags": false,
            "language": "zh",
            "useBrowserForJS": true,
            "showResetIcon": false,
            "showAlgebraView": false, // 我们保留这个参数以防万一
            
            "appletOnLoad": (api: any) => {
                 try {
                    const rawExpression = expression.trim();

                    if(rawExpression) {
                        
                       // 1. 按 '\n' 字符分割字符串，得到一个表达式数组
                        const latexExpressions = rawExpression.split('\\n');

                        // 2. 循环遍历数组中的每一个 LaTeX 表达式
                        for (const latexString of latexExpressions) {
                            const trimmedString = latexString.trim(); // 清理多余空格
                            
                            // 3. 确保字符串不是空的，然后单独评估它
                            if (trimmedString) {
                                const success = api.evalLaTeX(trimmedString);
                                if (!success) {
                                    console.warn(`GeoGebra 无法评估 LaTeX: ${trimmedString}`);
                                }
                            }
                        }
                        // --- 关键修改结束 ---
                    }
                } catch (e) {
                    // 如果 evalLaTeX 不存在 (例如 GGB 版本 < 5.0)，
                    // 它可能会在这里抛出错误
                    console.error("GeoGebra 执行 evalLaTeX 时出错:", e);
                }
            }
        };
        
        const applet = new window.GGBApplet(params, true);
        applet.inject(currentContainer);
        
        return () => {
             if (currentContainer) {
                 currentContainer.innerHTML = '';
             }
        };

    }, [expression, appletContainerId]); 

    return (
        <div 
            ref={containerRef} 
            id={appletContainerId} 
            className="my-4 bg-white border border-slate-300 rounded-lg shadow-sm overflow-hidden" 
            style={{ width: '600px', height: '400px', maxWidth: '100%' }} 
        />
    );
};

export default GeoGebraRenderer;