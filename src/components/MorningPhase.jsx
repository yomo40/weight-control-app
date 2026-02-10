import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useGameContext } from '../context/GameContext';
import StableInput from './StableInput';

const MorningPhase = () => {
    const { gameState, updateGameState, updateCurrentDayData, Utils } = useGameContext();

    // 获取前一天的数据
    const previousDayData = useMemo(() => {
        const byField = gameState.dailyData.find(day => day.day === gameState.currentDay - 1);
        const byIndex = gameState.dailyData[gameState.currentDay - 2];
        const previousDay = byField || byIndex || null;

        return {
            afterUrineWeight: previousDay ? previousDay.afterUrineWeight : 0,
            morningUrineValid: previousDay ? previousDay.morningUrineValid : 1,
            weightControlValid: previousDay ? previousDay.weightControlValid : 1,
            tValue: previousDay ? previousDay.tValue : 0,
            avValue: previousDay ? previousDay.avValue : 0
        };
    }, [gameState.dailyData, gameState.currentDay]);

    // 获取当前天数据
    const currentDayData = useMemo(() => {
        return gameState.dailyData.find(day => day.day === gameState.currentDay) || {};
    }, [gameState.dailyData, gameState.currentDay]);

    // 膀胱容量本地状态
    const [bladderCapacityLocal, setBladderCapacityLocal] = useState(
        gameState.userProfile.bladderCapacity.toString()
    );

    // 表单数据状态
    const [formData, setFormData] = useState({
        morningWeight: currentDayData.morningWeight || '',
        afterUrineWeight: currentDayData.afterUrineWeight || '',
        morningLeakCount: currentDayData.morningLeakCount || 0,
        morningClimaxCount: currentDayData.morningClimaxCount || 0,
        task1Completed: currentDayData.task1Completed || false,
        task2Completed: currentDayData.task2Completed || false
    });

    // 计算结果状态
    const [results, setResults] = useState(null);

    // 同步膀胱容量
    useEffect(() => {
        setBladderCapacityLocal(gameState.userProfile.bladderCapacity.toString());
    }, [gameState.userProfile.bladderCapacity]);

    // 恢复已保存的计算结果
    useEffect(() => {
        if (currentDayData.morningWeight && currentDayData.afterUrineWeight &&
            currentDayData.urineAmount && !results) {
            // 从保存的数据中恢复计算结果
            const savedResults = {
                urineAmount: currentDayData.urineAmount,
                morningUrineValid: currentDayData.morningUrineValid,
                weightControlValid: currentDayData.weightControlValid,
                weightChange: currentDayData.weightChange || '0.00',
                task1CompletionRate: currentDayData.task1Completed ? 1 : 0,
                task2CompletionRate: currentDayData.task2Completed ? 1 : 0,
                overallTaskCompletion: currentDayData.overallTaskCompletion || 0,
                // 评分系统数据
                tValue: currentDayData.tValue,
                c1Value: currentDayData.c1Value,
                eValue: currentDayData.eValue,
                c2Value: currentDayData.c2Value,
                c3Value: currentDayData.c3Value
            };
            setResults(savedResults);
        }
    }, [currentDayData, results]);

    // 膀胱容量更新
    const updateBladderCapacity = useCallback((value) => {
        const newCapacity = parseFloat(value) || 1.1;
        const validCapacity = Math.max(0.5, Math.min(3.0, newCapacity));
        setBladderCapacityLocal(validCapacity.toString());
        updateGameState({
            userProfile: {
                ...gameState.userProfile,
                bladderCapacity: validCapacity
            }
        });
    }, [updateGameState, gameState.userProfile]);

    // 计算早间任务要求
    const morningTaskRequirements = useMemo(() => {
        const currentDay = gameState.currentDay;

        return {
            task1Count: Utils.calculateMorningTask1Count(
                currentDay,
                previousDayData.avValue
            ),
            task2Count: Utils.calculateMorningTask2Count(
                currentDay,
                previousDayData.avValue
            )
        };
    }, [gameState.currentDay, previousDayData, Utils]);

    // 处理表单输入
    const handleInputChange = useCallback((field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    }, []);

    // 计算早间结果
    const calculateMorningResults = () => {
        const morningWeight = parseFloat(formData.morningWeight);
        const afterUrineWeight = parseFloat(formData.afterUrineWeight);

        if (!morningWeight || !afterUrineWeight) {
            alert('请填写完整的体重数据！');
            return;
        }

        if (morningWeight <= afterUrineWeight) {
            alert('晨尿后体重应该小于起床体重！');
            return;
        }

        // 执行所有计算
        const urineAmount = morningWeight - afterUrineWeight;

        // 计算t值 (O列)
        const newTValue = Utils.calculateTValue(
            gameState.currentDay,
            previousDayData.tValue,
            Utils.calculateMorningUrineValid(morningWeight, afterUrineWeight, previousDayData.tValue)
        );

        // 计算晨尿合格情况 (J列)
        const morningUrineValid = Utils.calculateMorningUrineValid(morningWeight, afterUrineWeight, newTValue);

        // 计算体重控制合格情况 (K列)
        const weightControlValid = Utils.calculateWeightControlValid(
            gameState.currentDay,
            afterUrineWeight,
            previousDayData.afterUrineWeight
        );

        // 计算c1值 (L列)
        const c1Value = Utils.calculateC1Value(gameState.currentDay, previousDayData.avValue);

        // 计算e值 (M列)
        const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);

        // 计算c2值 (N列)
        const c2Value = Utils.calculateC2Value(morningUrineValid, weightControlValid, c1Value);

        // 计算c3值 (R列)
        const c3Value = Utils.calculateC3Value(
            c2Value,
            parseInt(formData.morningLeakCount, 10) || 0,
            parseInt(formData.morningClimaxCount, 10) || 0
        );

        // 计算任务完成率
        const task1CompletionRate = formData.task1Completed ? 1 : 0;
        const task2CompletionRate = formData.task2Completed ? 1 : 0;
        const overallTaskCompletion = (task1CompletionRate + task2CompletionRate) / 2;

        // 计算体重变化
        const weightChange = previousDayData.afterUrineWeight > 0 ?
            (morningWeight - previousDayData.afterUrineWeight).toFixed(2) : '0.00';

        const calculatedResults = {
            urineAmount: urineAmount.toFixed(2),
            morningUrineValid,
            weightControlValid,
            weightChange,
            task1CompletionRate,
            task2CompletionRate,
            overallTaskCompletion,
            // 新的评分系统数据
            tValue: newTValue,
            c1Value,
            eValue,
            c2Value,
            c3Value
        };

        setResults(calculatedResults);

        // 保存到每日数据
        const dailyData = {
            // 基础数据
            bladderCapacity: gameState.userProfile.bladderCapacity,
            morningWeight,
            afterUrineWeight,
            morningLeakCount: parseInt(formData.morningLeakCount, 10) || 0,
            morningClimaxCount: parseInt(formData.morningClimaxCount, 10) || 0,

            // 任务数据
            morningTask1Count: morningTaskRequirements.task1Count,
            morningTask2Count: morningTaskRequirements.task2Count,
            task1Completed: formData.task1Completed,
            task2Completed: formData.task2Completed,

            // 计算结果
            ...calculatedResults,

            // 早间阶段完成标记
            morningCompleted: true
        };

        updateCurrentDayData(dailyData);

        alert('早间阶段数据已保存！您可以继续进行白天阶段。');
    };

    return (
        <div className="space-y-6">
            <div className="card">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    🌅 早间阶段
                    <span className="text-sm font-normal text-gray-500">第 {gameState.currentDay} 天</span>
                    {currentDayData.morningCompleted && (
                        <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                            ✅ 已完成
                        </span>
                    )}
                </h2>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <div>
                        <h3 className="text-lg font-semibold mb-4">基础数据设置</h3>

                        {/* 膀胱容量设置 */}
                        <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                膀胱容量 (L) <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={bladderCapacityLocal}
                                    onChange={(e) => setBladderCapacityLocal(e.target.value)}
                                    onBlur={(e) => updateBladderCapacity(e.target.value)}
                                    step="0.1"
                                    min="0.5"
                                    max="3.0"
                                    className="w-full px-4 py-3 border-2 rounded-xl text-gray-900 bg-gradient-to-r from-white to-blue-50 border-gray-300 hover:border-blue-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 text-right font-mono focus:outline-none"
                                />
                                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs pointer-events-none">
                                    小数
                                </div>
                            </div>
                            <div className="mt-1 text-xs text-gray-500 flex justify-between">
                                <span>最小值: 0.5</span>
                                <span>最大值: 3.0</span>
                            </div>
                        </div>

                        {/* 体重数据 */}
                        <StableInput
                            label="早起称量体重 (kg)"
                            value={formData.morningWeight}
                            onChange={(value) => handleInputChange('morningWeight', value)}
                            step="0.1"
                            min="30"
                            max="200"
                            placeholder="请输入起床后的体重"
                        />

                        <StableInput
                            label="排空晨尿后体重 (kg)"
                            value={formData.afterUrineWeight}
                            onChange={(value) => handleInputChange('afterUrineWeight', value)}
                            step="0.1"
                            min="30"
                            max="200"
                            placeholder="请输入排空晨尿后的体重"
                        />

                        {/* 前一天数据提示 */}
                        {previousDayData.afterUrineWeight > 0 && (
                            <div className="bg-gray-50 rounded-lg p-3 mb-2">
                                <span className="text-sm text-gray-600">
                                    📋 前一天排尿后体重: <span className="font-medium text-gray-800">{previousDayData.afterUrineWeight}kg</span>
                                </span>
                            </div>
                        )}
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold mb-4">早间任务要求</h3>

                        {/* 系统计算的任务要求 */}
                        <div className="bg-blue-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-blue-800 mb-3">🎯 今日任务要求（系统计算）</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">按压小腹及仰卧起坐:</span>
                                    <span className="font-medium text-blue-600">{morningTaskRequirements.task1Count} 次</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">需 edge 次数:</span>
                                    <span className="font-medium text-blue-600">{morningTaskRequirements.task2Count} 次</span>
                                </div>

                                {/* 跨天影响调试信息 */}
                                {gameState.currentDay > 1 && (
                                    <div className="mt-3 p-2 bg-white rounded border text-xs">
                                        <div className="font-medium text-gray-700 mb-1">📊 跨天影响计算 (第{gameState.currentDay}天)</div>
                                        <div className="space-y-1 text-gray-600">
                                            <div>前一天AV值→当前L列: {previousDayData.avValue || 0}</div>
                                            <div>F列计算: L列({previousDayData.avValue || 0}) × 5 = {morningTaskRequirements.task1Count}</div>
                                            <div>H列计算: L列({previousDayData.avValue || 0}) + 1 = {morningTaskRequirements.task2Count}</div>
                                            {gameState.currentDay === 1 && <div className="text-blue-600">第1天：任务数固定为0</div>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 任务完成确认 */}
                        <div className="bg-yellow-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-yellow-800 mb-3">✅ 任务完成确认</h4>
                            <div className="space-y-3">
                                <label className="flex items-center p-2 rounded-lg hover:bg-yellow-100 transition-colors cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="mr-3 w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                                        checked={formData.task1Completed}
                                        onChange={(e) => handleInputChange('task1Completed', e.target.checked)}
                                    />
                                    <div className="flex-1">
                                        <span className="text-sm font-medium text-yellow-800">
                                            已完成按压小腹及仰卧起坐 {morningTaskRequirements.task1Count} 次
                                        </span>
                                        <div className="text-xs text-yellow-600">
                                            请在完成后勾选此项
                                        </div>
                                    </div>
                                </label>

                                <label className="flex items-center p-2 rounded-lg hover:bg-yellow-100 transition-colors cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="mr-3 w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                                        checked={formData.task2Completed}
                                        onChange={(e) => handleInputChange('task2Completed', e.target.checked)}
                                    />
                                    <div className="flex-1">
                                        <span className="text-sm font-medium text-yellow-800">
                                            已完成 edge {morningTaskRequirements.task2Count} 次
                                        </span>
                                        <div className="text-xs text-yellow-600">
                                            请在完成后勾选此项
                                        </div>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* 其他记录 */}
                        <h4 className="font-semibold text-gray-700 mb-3">📝 其他记录</h4>
                        <StableInput
                            label="早上漏尿次数"
                            value={formData.morningLeakCount}
                            onChange={(value) => handleInputChange('morningLeakCount', parseInt(value, 10) || 0)}
                            min="0"
                            max="50"
                            placeholder="如实记录，默认为0"
                        />
                        <StableInput
                            label="早上高潮次数"
                            value={formData.morningClimaxCount}
                            onChange={(value) => handleInputChange('morningClimaxCount', parseInt(value, 10) || 0)}
                            min="0"
                            max="20"
                            placeholder="如实记录，默认为0"
                        />
                    </div>
                </div>

                {/* 计算按钮 */}
                <div className="text-center mb-6">
                    <button
                        onClick={calculateMorningResults}
                        className="btn-primary text-lg"
                    >
                        {results ? '🔄 重新计算早间结果' : '🧮 计算早间结果'}
                    </button>
                    <p className="text-sm text-gray-500 mt-2">
                        {results
                            ? '数据已计算完成，可以重新计算或进入下一阶段'
                            : '请确保填写完整的体重数据后再点击计算'}
                    </p>
                </div>

                {/* 数据恢复提示 */}
                {currentDayData.morningCompleted && !results && (
                    <div className="bg-blue-50 rounded-lg p-4 mb-6 border border-blue-200">
                        <div className="flex items-center gap-2 text-blue-800">
                            <span className="text-lg">📄</span>
                            <div>
                                <div className="font-semibold">数据恢复中...</div>
                                <div className="text-sm text-blue-600">正在加载您之前保存的早间阶段数据</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 结果显示 */}
                {results && (
                    <div className="bg-blue-50 rounded-lg p-6">
                        <h3 className="text-lg font-semibold mb-4 text-blue-800">📊 早间阶段结果</h3>

                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                            <div className="space-y-3">
                                <h4 className="font-medium text-blue-700">🚰 晨尿表现</h4>
                                <div className="flex justify-between">
                                    <span className="font-medium">晨尿量:</span>
                                    <span className="text-blue-600">{results.urineAmount} kg</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-medium">晨尿合格:</span>
                                    <span className={results.morningUrineValid ? 'text-green-600' : 'text-red-600'}>
                                        {results.morningUrineValid ? '✅ 合格' : '❌ 不合格'}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                    公式: (排尿量 + t值) &gt; 0.6kg
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h4 className="font-medium text-blue-700">⚖️ 体重控制</h4>
                                <div className="flex justify-between">
                                    <span className="font-medium">体重变化:</span>
                                    <span className="text-blue-600">{results.weightChange > 0 ? '+' : ''}{results.weightChange} kg</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-medium">体重控制:</span>
                                    <span className={results.weightControlValid ? 'text-green-600' : 'text-red-600'}>
                                        {results.weightControlValid ? '✅ 合格' : '❌ 不合格'}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                    {gameState.currentDay === 1 ? '第1天默认合格' : '前天排尿体重-今天排尿体重≥0.2kg'}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h4 className="font-medium text-blue-700">🎯 任务完成</h4>
                                <div className="flex justify-between">
                                    <span className="font-medium">按压小腹:</span>
                                    <span className={results.task1CompletionRate ? 'text-green-600' : 'text-red-600'}>
                                        {results.task1CompletionRate ? '✅ 已完成' : '❌ 未完成'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-medium">Edge任务:</span>
                                    <span className={results.task2CompletionRate ? 'text-green-600' : 'text-red-600'}>
                                        {results.task2CompletionRate ? '✅ 已完成' : '❌ 未完成'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-medium">任务完成率:</span>
                                    <span className="text-blue-600">{(results.overallTaskCompletion * 100).toFixed(0)}%</span>
                                </div>
                            </div>
                        </div>

                        {/* 评分系统显示 */}
                        <div className="mt-4 pt-4 border-t border-blue-200">
                            <h4 className="font-medium text-blue-700 mb-3">📊 评分系统详情</h4>
                            <div className="grid md:grid-cols-5 gap-4 mb-4">
                                <div className="bg-white rounded p-3">
                                    <div className="text-sm text-gray-600">t值(历史奖励)</div>
                                    <div className="text-lg font-bold text-purple-600">{results.tValue?.toFixed(2) || '0.00'}</div>
                                    <div className="text-xs text-gray-500">累积表现修正</div>
                                </div>
                                <div className="bg-white rounded p-3">
                                    <div className="text-sm text-gray-600">c1值</div>
                                    <div className="text-lg font-bold text-green-600">{results.c1Value || 0}</div>
                                    <div className="text-xs text-gray-500">前日表现评估</div>
                                </div>
                                <div className="bg-white rounded p-3">
                                    <div className="text-sm text-gray-600">e值</div>
                                    <div className="text-lg font-bold text-blue-600">{results.eValue?.toFixed(1) || '0.0'}</div>
                                    <div className="text-xs text-gray-500">膀胱容量修正</div>
                                </div>
                                <div className="bg-white rounded p-3">
                                    <div className="text-sm text-gray-600">c2值</div>
                                    <div className="text-lg font-bold text-orange-600">{results.c2Value || 0}</div>
                                    <div className="text-xs text-gray-500">早间违规分</div>
                                </div>
                                <div className="bg-white rounded p-3">
                                    <div className="text-sm text-gray-600">c3值</div>
                                    <div className="text-lg font-bold text-red-600">{results.c3Value || 0}</div>
                                    <div className="text-xs text-gray-500">总早间违规分</div>
                                </div>
                            </div>
                        </div>

                        {/* 综合评价 */}
                        <div className="mt-4 pt-4 border-t border-blue-200">
                            <div className="text-center">
                                <span className="font-medium text-blue-800">综合评价: </span>
                                <span className={`font-bold ${
                                    results.morningUrineValid && results.weightControlValid && results.overallTaskCompletion >= 1
                                        ? 'text-green-600'
                                        : results.morningUrineValid || results.weightControlValid || results.overallTaskCompletion > 0
                                        ? 'text-orange-600'
                                        : 'text-red-600'
                                }`}>
                                    {results.morningUrineValid && results.weightControlValid && results.overallTaskCompletion >= 1
                                        ? '🌟 优秀表现'
                                        : results.morningUrineValid || results.weightControlValid || results.overallTaskCompletion > 0
                                        ? '⚠️ 部分达标'
                                        : '❌ 需要改进'}
                                </span>
                            </div>

                            {/* 改进建议 */}
                            <div className="mt-3 text-sm text-blue-700">
                                {!results.morningUrineValid && (
                                    <div>💡 建议：增加夜间饮水量或提高憋尿能力</div>
                                )}
                                {!results.weightControlValid && (
                                    <div>💡 建议：调整饮食计划或增加体重控制措施</div>
                                )}
                                {results.overallTaskCompletion < 1 && (
                                    <div>💡 建议：按要求完成所有早间任务</div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 使用说明 */}
            <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-2">💡 早间阶段说明</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                    <li>• <strong>憋尿要求</strong>：夜间尽可能忍耐晨尿，即使被尿意憋醒也需忍耐至天亮</li>
                    <li>• <strong>操作流程</strong>：起床后先称重 → 完成早间任务 → 排空晨尿后称重</li>
                    <li>• <strong>任务计算</strong>：系统根据天数和前一天表现自动计算任务数</li>
                    <li>• <strong>合格标准</strong>：晨尿合格 (排尿量+t值)&gt;0.6kg，体重控制 前一天排尿体重-今天排尿体重≥0.2kg</li>
                    <li>• <strong>评分系统</strong>：基于实际表现计算t值、c1-c3等评分，影响后续难度</li>
                    <li>• <strong>记录要求</strong>：如实记录漏尿和高潮次数，影响综合评价和后续奖励</li>
                </ul>
            </div>
        </div>
    );
};

export default MorningPhase;
