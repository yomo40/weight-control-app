import React, { useMemo, useState } from 'react';
import { useGameContext } from '../context/GameContext';

const SpecialReliefRewardSystem = ({ reliefDrinkAmount }) => {
    const { gameState, updateGameState, Utils } = useGameContext();

    const specialReliefReward = useMemo(() => {
        const withAutoCounts = (gameState.dailyData || []).map(day => ({
            ...day,
            bcValue: day.bcValue ?? (Utils.calculateTodayEdgeCount ? Utils.calculateTodayEdgeCount(day) : 0),
            beValue: day.beValue ?? (Utils.calculateTodayClimaxCount ? Utils.calculateTodayClimaxCount(day) : 0),
        }));
        const hasCurrent = withAutoCounts.some(d => d.day === gameState.currentDay);
        const dailyData = hasCurrent ? withAutoCounts : [...withAutoCounts, { day: gameState.currentDay }];

        const cou = Utils.calculateCouValue(dailyData, gameState.currentDay);
        return Utils.calculateSpecialReliefReward(dailyData, gameState.currentDay, cou);
    }, [gameState.dailyData, gameState.currentDay, Utils]);
    
    // 救济奖励使用状态
    const [reliefState, setReliefState] = useState({
        currentReliefDrinking: 0, // 当前救济饮水量
        hasUsedReliefReward: false, // 是否已使用救济奖励
        reliefClimaxUsed: false, // 是否已使用救济高潮机会
        drinkingRecords: [], // 救济饮水记录
        showReliefInterface: false // 是否显示使用界面
    });

    if (specialReliefReward !== 1) {
        return null;
    }

    // 检查今日是否已使用过救济奖励
    const todayReliefRecord = gameState.reliefHistory.find(record => record.day === gameState.currentDay);
    const hasUsedToday = todayReliefRecord?.used || false;

    // 新增救济饮水记录
    const addReliefDrinking = (amount) => {
        const newRecord = {
            id: Date.now(),
            amount: parseFloat(amount),
            time: new Date().toLocaleTimeString(),
            timestamp: Date.now()
        };
        
        setReliefState(prev => ({
            ...prev,
            drinkingRecords: [...prev.drinkingRecords, newRecord],
            currentReliefDrinking: prev.currentReliefDrinking + parseFloat(amount)
        }));
    };

    // 使用救济奖励获得高潮机会
    const useReliefReward = () => {
        if (reliefState.currentReliefDrinking < reliefDrinkAmount) {
            alert(`❌ 饮水量不足！\n\n当前饮水: ${reliefState.currentReliefDrinking.toFixed(2)}L\n要求饮水: ${reliefDrinkAmount.toFixed(2)}L\n还需饮水: ${(reliefDrinkAmount - reliefState.currentReliefDrinking).toFixed(2)}L`);
            return;
        }

        const confirmUse = confirm(`🎁 确认使用特殊救济奖励？\n\n✅ 您已完成救济饮水 ${reliefState.currentReliefDrinking.toFixed(2)}L\n🎯 将获得一次高潮机会\n⚠️ 使用后本次奖励将被重置\n\n点击确定使用奖励`);
        
        if (confirmUse) {
            // 记录救济奖励使用
            const reliefRecord = {
                day: gameState.currentDay,
                date: new Date().toISOString(),
                drinkAmount: reliefState.currentReliefDrinking,
                requiredAmount: reliefDrinkAmount,
                used: true,
                usedAt: new Date().toISOString()
            };

            // 更新游戏状态
            updateGameState(prev => ({
                ...prev,
                reliefHistory: [...prev.reliefHistory, reliefRecord]
            }));

            setReliefState(prev => ({
                ...prev,
                hasUsedReliefReward: true,
                reliefClimaxUsed: true
            }));

            alert(`🎉 救济奖励使用成功！\n\n🔥 您获得了一次高潮机会\n💧 救济饮水: ${reliefState.currentReliefDrinking.toFixed(2)}L\n📝 本次奖励已重置，需重新满足条件解锁\n\n请享受您的奖励时光！`);
        }
    };

    return (
        <div className="bg-orange-100 rounded-lg p-4 border-2 border-orange-300 mb-4">
            <div className="text-lg font-semibold text-orange-800 mb-3 flex items-center gap-2">
                🎁 特殊救济奖励系统
                {hasUsedToday && (
                    <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                        ✅ 今日已使用
                    </span>
                )}
            </div>

            {!hasUsedToday ? (
                <div className="space-y-4">
                    {/* 奖励信息展示 */}
                    <div className="bg-white rounded-lg p-3">
                        <div className="text-orange-700 space-y-2">
                            <div>• <strong>救济饮水量(BK列):</strong> {reliefDrinkAmount.toFixed(2)}L</div>
                            <div>• <strong>计算公式:</strong> 膀胱容量({gameState.userProfile.bladderCapacity}L) ÷ 1.5 + 0.2L</div>
                            <div>• <strong>解锁条件:</strong> 连续4天edge超过30次且cou=1</div>
                            <div>• <strong>奖励内容:</strong> 完成救济饮水后获得一次高潮机会</div>
                        </div>
                    </div>

                    {/* 使用控制按钮 */}
                    <div className="text-center">
                        <button
                            onClick={() => setReliefState(prev => ({...prev, showReliefInterface: !prev.showReliefInterface}))}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200"
                        >
                            {reliefState.showReliefInterface ? '🔼 收起使用界面' : '🔽 展开使用界面'}
                        </button>
                    </div>

                    {/* 救济奖励使用界面 */}
                    {reliefState.showReliefInterface && (
                        <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                            <h4 className="font-semibold text-orange-800 mb-3">💧 救济饮水记录</h4>
                            
                            {/* 当前饮水状态 */}
                            <div className="bg-white rounded-lg p-3 mb-4">
                                <div className="grid grid-cols-3 gap-4 text-center">
                                    <div>
                                        <div className="text-sm text-gray-600">当前饮水</div>
                                        <div className="text-lg font-bold text-blue-600">
                                            {reliefState.currentReliefDrinking.toFixed(2)}L
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-600">要求饮水</div>
                                        <div className="text-lg font-bold text-orange-600">
                                            {reliefDrinkAmount.toFixed(2)}L
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-600">完成度</div>
                                        <div className={`text-lg font-bold ${reliefState.currentReliefDrinking >= reliefDrinkAmount ? 'text-green-600' : 'text-red-600'}`}>
                                            {((reliefState.currentReliefDrinking / reliefDrinkAmount) * 100).toFixed(1)}%
                                        </div>
                                    </div>
                                </div>
                                
                                {/* 进度条 */}
                                <div className="mt-3">
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div 
                                            className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                                            style={{
                                                width: `${Math.min((reliefState.currentReliefDrinking / reliefDrinkAmount) * 100, 100)}%`
                                            }}
                                        ></div>
                                    </div>
                                </div>
                            </div>

                            {/* 添加饮水记录 */}
                            <div className="space-y-3">
                                <div className="flex gap-3">
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0.1"
                                        max="2.0"
                                        placeholder="饮水量(L)"
                                        className="flex-1 px-3 py-2 border border-orange-300 rounded-lg text-center"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                const amount = parseFloat(e.target.value);
                                                if (amount > 0) {
                                                    addReliefDrinking(amount);
                                                    e.target.value = '';
                                                }
                                            }
                                        }}
                                        id="reliefDrinkInput"
                                    />
                                    <button
                                        onClick={() => {
                                            const input = document.getElementById('reliefDrinkInput');
                                            const amount = parseFloat(input.value);
                                            if (amount > 0) {
                                                addReliefDrinking(amount);
                                                input.value = '';
                                            } else {
                                                alert('请输入有效的饮水量');
                                            }
                                        }}
                                        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                                    >
                                        ➕ 添加
                                    </button>
                                </div>

                                {/* 快捷添加按钮 */}
                                <div className="flex gap-2 flex-wrap">
                                    {[0.1, 0.2, 0.3, 0.5].map(amount => (
                                        <button
                                            key={amount}
                                            onClick={() => addReliefDrinking(amount)}
                                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm"
                                        >
                                            +{amount}L
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 饮水记录列表 */}
                            {reliefState.drinkingRecords.length > 0 && (
                                <div className="mt-4">
                                    <h5 className="font-medium text-orange-700 mb-2">📋 饮水记录</h5>
                                    <div className="space-y-1 max-h-32 overflow-y-auto">
                                        {reliefState.drinkingRecords.map(record => (
                                            <div key={record.id} className="bg-white rounded p-2 text-sm flex justify-between">
                                                <span>{record.time} - {record.amount}L</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 使用奖励按钮 */}
                            <div className="text-center mt-4">
                                <button
                                    onClick={useReliefReward}
                                    disabled={reliefState.currentReliefDrinking < reliefDrinkAmount}
                                    className={`font-medium px-6 py-3 rounded-lg transition-all duration-200 ${
                                        reliefState.currentReliefDrinking >= reliefDrinkAmount
                                            ? 'bg-green-500 hover:bg-green-600 text-white'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                                >
                                    {reliefState.currentReliefDrinking >= reliefDrinkAmount 
                                        ? '🎁 使用救济奖励获得高潮机会' 
                                        : `💧 还需饮水 ${(reliefDrinkAmount - reliefState.currentReliefDrinking).toFixed(2)}L`
                                    }
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-green-100 rounded-lg p-3 border border-green-300">
                    <div className="text-green-700 space-y-2">
                        <div className="font-medium">✅ 今日救济奖励已使用</div>
                        <div className="text-sm">
                            <div>使用时间: {new Date(todayReliefRecord.usedAt).toLocaleString()}</div>
                            <div>饮水量: {todayReliefRecord.drinkAmount.toFixed(2)}L / {todayReliefRecord.requiredAmount.toFixed(2)}L</div>
                            <div className="text-green-600 mt-2">🎉 您已获得一次高潮机会，请尽情享受！</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SpecialReliefRewardSystem;
