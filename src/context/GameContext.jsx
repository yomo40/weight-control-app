import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { initialGameState, Utils, StorageManager } from '../utils';

export const GameContext = createContext();

export const useGameContext = () => useContext(GameContext);

export const GameProvider = ({ children }) => {
    const [gameState, setGameState] = useState(initialGameState);
    const [loading, setLoading] = useState(true);
    const loadingRef = useRef(true);

    useEffect(() => {
        loadingRef.current = loading;
    }, [loading]);

    // 初始化加载数据
    useEffect(() => {
        const savedData = StorageManager.load('weightControlGameData');
        if (savedData) {
            // 确保加载的数据包含所有必要的字段，特别是新增加的字段
            setGameState(prev => ({
                ...prev,
                history: savedData.history || prev.history,
                ...savedData,
                userProfile: { ...prev.userProfile, ...(savedData.userProfile || {}) }
            }));
        }
        setLoading(false);
    }, []);

    const persistState = (nextState) => {
        if (!loadingRef.current) {
            StorageManager.save('weightControlGameData', nextState);
        }
    };

    // 自动保存数据（无延迟，降低后台被杀时的数据丢失）
    useEffect(() => {
        if (!loading) {
            StorageManager.save('weightControlGameData', gameState);
        }
    }, [gameState, loading]);

    // 页面隐藏/关闭时强制落盘，确保草稿不丢
    useEffect(() => {
        if (loading) return;
        const flush = () => StorageManager.save('weightControlGameData', gameState);
        window.addEventListener('visibilitychange', flush);
        window.addEventListener('beforeunload', flush);
        window.addEventListener('pagehide', flush);
        return () => {
            window.removeEventListener('visibilitychange', flush);
            window.removeEventListener('beforeunload', flush);
            window.removeEventListener('pagehide', flush);
        };
    }, [gameState, loading]);

    // 从 dailyData 推导 history 供统计页使用
    useEffect(() => {
        const newHistory = (gameState.dailyData || []).map(day => {
            const drinkingRecords = day.drinkingRecords || [];
            const urineRecords = day.urineRecords || [];
            const totalWater = drinkingRecords.reduce((sum, r) => sum + (parseFloat(r.totalAmount ?? r.drinkAmount ?? 0) || 0), 0) + (parseFloat(day.eveningWater) || 0);
            const totalUrine = urineRecords.reduce((sum, r) => sum + (parseFloat(r.urineAmount) || 0), 0) + (parseFloat(day.eveningUrine) || 0);
            const totalEdge = Utils.calculateTodayEdgeCount ? Utils.calculateTodayEdgeCount(day) : (day.bcValue || 0);
            const totalClimax = Utils.calculateTodayClimaxCount ? Utils.calculateTodayClimaxCount(day) : (day.beValue || 0);
            return {
                day: day.day,
                morningWeight: day.morningWeight,
                totalWater,
                totalUrine,
                totalEdge,
                totalClimax,
                date: day.date || ''
            };
        });

        const prevHistory = gameState.history || [];
        if (JSON.stringify(prevHistory) !== JSON.stringify(newHistory)) {
            setGameState(prev => ({ ...prev, history: newHistory }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameState.dailyData]);

    // 更新游戏状态通用函数
    const updateGameState = (updates) => {
        setGameState(prev => {
            // 如果updates是函数，则传入prev
            const newValues = typeof updates === 'function' ? updates(prev) : updates;
            const nextState = { ...prev, ...newValues };
            if (newValues && newValues.userProfile) {
                nextState.userProfile = { ...prev.userProfile, ...newValues.userProfile };
            }
            persistState(nextState);
            return nextState;
        });
    };

    // 更新当前天数据
    const updateCurrentDayData = (dayUpdates) => {
        setGameState(prev => {
            const currentDayIndex = prev.dailyData.findIndex(d => d.day === prev.currentDay);
            let newDailyData = [...prev.dailyData];
            
            if (currentDayIndex >= 0) {
                newDailyData[currentDayIndex] = { ...newDailyData[currentDayIndex], ...dayUpdates };
            } else {
                newDailyData.push({
                    day: prev.currentDay,
                    date: new Date().toISOString(),
                    ...dayUpdates
                });
            }
            const nextState = { ...prev, dailyData: newDailyData };
            persistState(nextState);
            return nextState;
        });
    };

    // 开启新的一天
    const startNewDay = () => {
        const confirmStart = window.confirm(
            `确定要开启第 ${gameState.currentDay + 1} 天吗？\n\n这将会：\n• 天数递增 +1\n• 进入早间阶段\n• 保留历史记录与统计数据`
        );
        if (!confirmStart) return;

        updateGameState(prev => ({
            currentDay: prev.currentDay + 1,
            currentPhase: 'morning'
        }));
        alert(`🌅 第 ${gameState.currentDay + 1} 天开始！`);
    };

    // 清空所有数据（双重确认）
    const clearAllData = () => {
        const confirmMessage = `⚠️ 危险操作确认\n\n您即将清空所有游戏数据，包括：\n• 第 1-${gameState.currentDay} 天的所有记录\n• 所有早间、白天、晚间阶段数据\n• 所有任务完成记录\n• 所有违规和奖励记录\n• 膀胱容量等个人设置\n\n此操作无法撤销！\n确定要继续吗？`;
        if (!window.confirm(confirmMessage)) return;

        const finalConfirmMessage = `🔴 最终确认\n\n点击“确定”将立即删除所有数据，游戏将重置到第1天初始状态。\n\n如不确定，请点击“取消”。`;
        if (!window.confirm(finalConfirmMessage)) return;

        setGameState(initialGameState);
        StorageManager.remove('weightControlGameData');
        alert('✅ 数据清空成功！游戏已重置到第1天。');
    };

    // 重置游戏
    const resetGame = () => {
        clearAllData();
    };

    // 导出数据
    const exportData = () => {
        const exportDate = new Date();
        const dataToExport = {
            ...gameState,
            exportDate: exportDate.toISOString(),
            version: '2.0',
            exportInfo: {
                currentDay: gameState.currentDay,
                totalDays: gameState.dailyData.length,
                bladderCapacity: gameState.userProfile.bladderCapacity,
                exportTime: exportDate.toLocaleString()
            }
        };

        const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateStr = exportDate.toISOString().slice(0, 10);
        const fileName = `体重控制游戏-第${gameState.currentDay}天-${dateStr}.json`;
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        alert(`📤 导出成功！\n\n文件名：${fileName}\n当前进度：第 ${gameState.currentDay} 天\n数据记录：${gameState.dailyData.length} 天`);
    };

    // 导入数据
    const importData = (input) => {
        const file = input instanceof File ? input : input?.target?.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (!data || !data.userProfile || !data.dailyData) {
                    throw new Error('数据格式不完整');
                }

                setGameState({
                    ...initialGameState,
                    ...data,
                    currentPhase: 'morning',
                    userProfile: { ...initialGameState.userProfile, ...(data.userProfile || {}) }
                });
                alert('📥 数据导入成功！');
            } catch (error) {
                alert(`❌ 数据导入失败：${error.message || '格式错误'}`);
            }
        };
        reader.readAsText(file);
    };

    return (
        <GameContext.Provider value={{
            gameState,
            loading,
            updateGameState,
            updateCurrentDayData,
            startNewDay,
            clearAllData,
            resetGame,
            exportData,
            importData,
            currentPhase: gameState.currentPhase,
            Utils // 将Utils也提供给上下文，方便组件使用
        }}>
            {!loading && children}
        </GameContext.Provider>
    );
};
