// src/hooks/useVoiceChat.ts (集成了服务器端 /stop API)
import { useState, useRef, useCallback } from 'react';
// 1. 导入火山引擎 SDK (根据您 index.d.ts 的正确导入方式)
import RTC, { MediaType, ConnectionState } from '@volcengine/rtc';

// 1. ❗ 确认 API 端点
const API_HOST = 'https://agent.231017.xyz';
const API_ENDPOINT_INIT = `${API_HOST}/api/v1/voicechat/init`; 
// ❗ 新增: 停止会话的端点 (来自您的新截图)
const API_ENDPOINT_STOP = `${API_HOST}/api/v1/voicechat/stop`;

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
// 3. RtcInfo (与您的后端响应一致)
interface RtcInfo {
    app_id: string;
    room_id: string;
    user_id: string;
    token: string;
    expire_at?: number;
}

export const useVoiceChat = () => {
    const [status, setStatus] = useState<ConnectionStatus>('disconnected');
    const [error, setError] = useState<string | null>(null);
    const [rtcInfo, setRtcInfo] = useState<RtcInfo | null>(null);

    // 4. SDK 引擎引用
    const rtcEngine = useRef<any>(null); // IRTCEngine
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

    // ❗ stopSession 必须在 startSession 之前定义，因为它被 startSession 的 catch 块引用
    const stopSession = useCallback(async () => {
        console.log('Stopping voice chat session...');
        if (status === 'disconnected') return; // 防止重复停止
        
        const currentRoomId = rtcInfo?.room_id; // 在清理 rtcInfo 之前先保存 room_id

        // --- ❗ 1. 新增: 调用服务器端 STOP API ---
        if (currentRoomId) {
            const stopUrl = `${API_ENDPOINT_STOP}?room_id=${currentRoomId}`;
            console.log(`[${new Date().toISOString()}] 调用服务器端 STOP: ${stopUrl}`);
            try {
                const response = await fetch(stopUrl, {
                    method: 'GET',
                    credentials: 'include',
                });
                if (response.ok) {
                    console.log(`[${new Date().toISOString()}] 服务器端 STOP 调用成功。`);
                } else {
                    console.warn(`[${new Date().toISOString()}] 服务器端 STOP 调用失败 (Status: ${response.status})。`);
                }
            } catch (serverErr: any) {
                // 仅记录错误，无论如何都要继续执行客户端清理
                console.error('服务器端 STOP 调用失败，但仍将继续清理客户端:', serverErr.message);
            }
        } else {
            console.warn("无法调用服务器端 STOP: rtcInfo 或 room_id 丢失。");
        }
        // --- 结束新增部分 ---


        // --- 2. 现有的客户端清理逻辑 ---
        try {
            if (rtcEngine.current) {
                // ❗ API 更新：unpublishStream 传入 MediaType
                await rtcEngine.current.unpublishStream(MediaType.AUDIO);
                
                // ❗ API 更新：localStream.close() -> stopAudioCapture()
                await rtcEngine.current.stopAudioCapture(); // 停止麦克风

                await rtcEngine.current.leaveRoom();
                
                // ❗ API 更新：RTC.destroyClient -> RTC.destroyEngine
                RTC.destroyEngine(rtcEngine.current); // 销毁引擎
                rtcEngine.current = null;
            }
        } catch (err) {
            console.error('Error stopping client session:', err);
        }

        if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = null;
            remoteAudioRef.current.remove();
            remoteAudioRef.current = null;
        }

        setStatus('disconnected');
        setRtcInfo(null); // 清理凭证
        console.log('Session stopped and cleaned up.');
    }, [status, rtcInfo]); // ❗ 依赖数组中必须包含 rtcInfo

    
    const startSession = useCallback(async () => {
        if (status === 'connecting' || status === 'connected') return;

        console.log('Starting voice chat session...');
        setStatus('connecting');
        setError(null);
        setRtcInfo(null);

        try {
            // 5. 调用您的后端 GET /init 获取凭证
            console.log(`[${new Date().toISOString()}] GET ${API_ENDPOINT_INIT} 获取凭证...`);
            const response = await fetch(API_ENDPOINT_INIT, {
                method: 'GET',
                credentials: 'include',
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Server error: ${response.status}`);
            }

            // 6. 解析凭证
            const serverResponse = await response.json(); 
            const credentials = serverResponse.rtc as RtcInfo;

            if (!credentials || !credentials.app_id || !credentials.token || !credentials.room_id || !credentials.user_id) {
                throw new Error("从服务器获取的凭证无效。");
            }
            console.log('成功获取凭证:', credentials);
            setRtcInfo(credentials); // ❗ 在此处设置 rtcInfo，以便 stopSession 可以使用它

            // 7. ❗ 关键变化: 使用 SDK 初始化 (createEngine)
            console.log(`[${new Date().toISOString()}] 初始化火山引擎 RTC 引擎...`);
            const engine = RTC.createEngine(credentials.app_id); 
            rtcEngine.current = engine;

            // --- SDK 事件监听 (使用枚举) ---

            // 8. 监听远端流
            // ❗ 事件更新： 使用 RTC.events 枚举
            engine.on(RTC.events.onUserPublishStream, (event: { userId: string, mediaType: MediaType }) => {
                console.log(`[${new Date().toISOString()}] 收到远端流 (来自 AIGC)。UserID: ${event.userId}`);
                if (event.mediaType === MediaType.AUDIO || event.mediaType === MediaType.AUDIO_AND_VIDEO) {
                    engine.subscribeStream(event.userId, MediaType.AUDIO);
                    console.log(`[${new Date().toISOString()}] 尝试订阅 ${event.userId} 的音频流...`);
                }
            });

            // 9. 订阅成功后播放
            // ❗ 事件更新： 使用 RTC.events 枚举
            engine.on(RTC.events.onRemoteAudioFirstFrame, (event: { userId: string, isScreen: boolean }) => {
                console.log(`[${new Date().toISOString()}] 订阅成功，播放远端音频 ${event.userId}。`);
                if (!remoteAudioRef.current) {
                    const audioEl = document.createElement('audio');
                    audioEl.autoplay = true;
                    document.body.appendChild(audioEl);
                    remoteAudioRef.current = audioEl;
                }
                
                // 假设 0 = STREAM_INDEX_MAIN
                const audioTrack = engine.getRemoteStreamTrack(event.userId, 0, 'audio'); 
                
                if (audioTrack) {
                    const remoteMediaStream = new MediaStream();
                    remoteMediaStream.addTrack(audioTrack);
                    remoteAudioRef.current.srcObject = remoteMediaStream;
                    remoteAudioRef.current.play().catch(playErr => {
                        console.error("音频播放失败:", playErr);
                    });
                } else {
                    console.warn(`[${new Date().toISOString()}] 收到 onRemoteAudioFirstFrame，但 getRemoteStreamTrack 未找到音轨。`);
                }
            });

            // 10. 处理连接状态
            // ❗ 事件更新： 使用 RTC.events 枚举
            engine.on(RTC.events.onConnectionStateChanged, (event: { state: ConnectionState }) => {
                console.log(`[${new Date().toISOString()}] 连接状态改变: ${event.state}`);
                if (event.state === ConnectionState.CONNECTION_STATE_CONNECTED) {
                     setStatus('connected');
                } else if (event.state === ConnectionState.CONNECTION_STATE_DISCONNECTED ||
                           event.state === ConnectionState.CONNECTION_STATE_LOST) {
                    stopSession();
                }
            });

            // 11. 远端流移除
            // ❗ 事件更新： 使用 RTC.events 枚举
             engine.on(RTC.events.onUserUnpublishStream, (event: { userId: string, mediaType: MediaType, reason: any }) => {
                console.log(`[${new Date().toISOString()}] 远端流 ${event.userId} 已移除。`);
                stopSession(); // AIGC 挂断，停止会话
            });
            // --- SDK 事件监听结束 ---


            // 12. 加入房间
            console.log(`[${new Date().toISOString()}] 加入 RTC 房间...`);
            await engine.joinRoom(
                credentials.token, 
                credentials.room_id, 
                { userId: credentials.user_id },
                { isAutoPublish: false, isAutoSubscribeAudio: false, isAutoSubscribeVideo: false } 
            );
            console.log(`[${new Date().toISOString()}] 成功加入房间。`);

            // 13. 创建并发布本地音频流
            console.log(`[${new Date().toISOString()}] 开启本地音频采集...`);
            await engine.startAudioCapture(); // 开启麦克风
            
            console.log(`[${new Date().toISOString()}] 发布本地音频流...`);
            await engine.publishStream(MediaType.AUDIO);
            console.log(`[${new Date().toISOString()}] 发布成功。`);
        
            return credentials;

        } catch (err: any) {
            console.error('Failed to start voice session:', err);
            setError(err.message || 'An unknown error occurred.');
            setStatus('error');
            stopSession(); // ❗ 出错时清理 (现在会调用服务器 /stop)
            throw err; 
        }
    }, [status, stopSession]); // ❗ 依赖数组中必须包含 stopSession

    return { status, error, rtcInfo, startSession, stopSession };
};