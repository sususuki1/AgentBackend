// src/components/VoiceChatPanel.tsx
import React from 'react';

// 定义 props 接口 (保持不变)
interface VoiceChatButtonProps {
    status: 'disconnected' | 'connecting' | 'connected' | 'error';
    error: string | null;
    onStart: () => void;
    onStop: () => void;
    onClose: () => void; 
}


const MyIconBeforeDial: React.FC<{ className: string }> = ({ className }) => (
    <img
        src="./icon/call.png" 
        alt="拨打"
        className={className} 
    />
);


const MyIconConnected: React.FC<{ className: string }> = ({ className }) => (
    <img
        src="./icon/hang.png"
        alt="挂断"
        className={className}
    />
);

export const VoiceChatPanel: React.FC<VoiceChatButtonProps> = ({
    status,
    onStart,
    onStop,
}) => {
    
    let iconContent: React.ReactNode;
    let onClickAction = () => {};
    let isDisabled = false;
    
    const iconSize = "w-10 h-10";

    // --- 跳动的气泡组件---
    const LoadingBubble: React.FC = () => (
        <>
            <style>{`
                @keyframes dot-bounce {
                    0%, 80%, 100% { transform: scale(0); }
                    40% { transform: scale(1.0); }
                }
                .dot-bounce {
                    animation: dot-bounce 1.4s infinite ease-in-out both;
                }
            `}</style>
            
            <div className="
                flex space-x-0.5 p-2
                bg-white rounded-lg shadow-md border border-gray-200
            ">
                <span 
                    className="block w-1.5 h-1.5 bg-gray-600 rounded-full dot-bounce" 
                    style={{ animationDelay: '0s' }}
                ></span>
                <span 
                    className="block w-1.5 h-1.5 bg-gray-600 rounded-full dot-bounce" 
                    style={{ animationDelay: '0.2s' }}
                ></span>
                <span 
                    className="block w-1.5 h-1.5 bg-gray-600 rounded-full dot-bounce" 
                    style={{ animationDelay: '0.4s' }}
                ></span>
            </div>
        </>
    );
    

    switch (status) {
        
        // 状态 3: "接通后" 
        case 'connected':
            iconContent = (
                
                <div className={`relative ${iconSize}`}>
                    
                    <div className="
                        absolute inset-0 rounded-full 
                        border-2 border-green-400 
                        border-t-transparent border-r-transparent border-b-transparent
                        animate-spin
                    "></div>
                    
                    
                    <MyIconConnected className={iconSize} />
                </div>
            );
            onClickAction = onStop;
            break;
        
        case 'connecting':
            iconContent = (
                <div className={`relative ${iconSize}`}>
                    <MyIconBeforeDial className={iconSize} />
                </div>
            );
            isDisabled = true;
            break;

        // 状态 1: "拨打前" 
        case 'error':
        case 'disconnected':
        default:
            iconContent = (
                <div className={`relative ${iconSize}`}>
                    <MyIconBeforeDial className={iconSize} />
                </div>
            );
            onClickAction = onStart;
            break;
    }

    return (
        // --- 整体布局  ---
        <div className={`
            fixed bottom-8 right-7 z-50
            flex items-center gap-2
        `}>
           
            {/* --- 条件渲染的状态提示  --- */}
            
            {/* 状态 2: 正在接通 (显示气泡) */}
            {status === 'connecting' && <LoadingBubble />}

            {/* 状态 3: 已接通 (显示绿色文字) */}
            {status === 'connected' && (
                <div className="
                    bg-white text-green-600 font-semibold text-sm
                    px-3 py-2 rounded-lg shadow-md border border-gray-200
                ">
                    正在对话
                </div>
            )}

            <button
                onClick={onClickAction}
                disabled={isDisabled}
                className={`
                    w-14 h-14 rounded-full flex items-center justify-center
                    transition-all duration-300 shadow-lg
                    bg-white  
                    ${isDisabled ? 'opacity-70 cursor-not-allowed' : ''} 
                `}
                aria-label="AI 语音助手"
            >
                {iconContent}
            </button>
        </div>
    );
};