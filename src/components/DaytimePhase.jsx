import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGameContext } from '../context/GameContext';
import StableInput from './StableInput';

const DaytimePhase = () => {
    const { gameState, updateCurrentDayData, Utils, loading } = useGameContext();
    
    // 获取当前天数据
    const currentDayData = useMemo(() => {
        return gameState.dailyData.find(day => day.day === gameState.currentDay) || {};
    }, [gameState.dailyData, gameState.currentDay]);

    // 喝水记录状态
    const [drinkingRecords, setDrinkingRecords] = useState(currentDayData.drinkingRecords || []);
    const [newDrinkRecord, setNewDrinkRecord] = useState(currentDayData.draftDrinkRecord || {
        time: '',
        weightBefore: '',
        weightAfter: '',
        weightAfterSupplement: '', // 补水后体重
        needsSupplementation: false, // 是否需要补水
        drinkAmount: '', // 自动计算
        supplementAmount: '', // 补水量
        totalAmount: '', // 总饮水量
        weighings: 2, // 默认2次称重
        mode: 'scale', // 'scale' or 'noScale'
        bottleCount: '', // 无体重秤模式瓶子数
        inLineRange: true // 无体重秤模式是否在三线内
    });

    // 排尿记录状态
    const [urineRecords, setUrineRecords] = useState(currentDayData.urineRecords || []);
    const [newUrineRecord, setNewUrineRecord] = useState(currentDayData.draftUrineRecord || {
        time: '',
        weightBefore: '',
        weightAfter: '',
        extraWeighings: 0,
        hasWeightScale: true,
        urineTime: '', // 具体排尿时间
        isInTimeRange: true, // 是否在时间范围内
        estimatedAmount: '', // 无体重秤模式估算量
        urineIntensity: 'medium' // 无体重秤模式排尿强度
    });

    // 白天违规记录
    const [daytimeViolations, setDaytimeViolations] = useState({
        leakCount: currentDayData.daytimeLeakCount || 0,
        climaxCount: currentDayData.daytimeClimaxCount || 0
    });

    // 无体重秤模式开关
    const [noScaleMode, setNoScaleMode] = useState(currentDayData.noScaleMode ?? false);

    // 当切换天数或重新载入存档时，刷新白天阶段的缓存/草稿
    const lastHydratedDayRef = useRef(null);
    useEffect(() => {
        if (loading) return;
        if (lastHydratedDayRef.current === gameState.currentDay) return;

        setDrinkingRecords(currentDayData.drinkingRecords || []);
        setUrineRecords(currentDayData.urineRecords || []);
        setDaytimeViolations({
            leakCount: currentDayData.daytimeLeakCount || 0,
            climaxCount: currentDayData.daytimeClimaxCount || 0
        });
        setNewDrinkRecord(currentDayData.draftDrinkRecord || {
            time: '',
            weightBefore: '',
            weightAfter: '',
            weightAfterSupplement: '',
            needsSupplementation: false,
            drinkAmount: '',
            supplementAmount: '',
            totalAmount: '',
            weighings: 2,
            mode: 'scale',
            bottleCount: '',
            inLineRange: true
        });
        setNewUrineRecord(currentDayData.draftUrineRecord || {
            time: '',
            weightBefore: '',
            weightAfter: '',
            extraWeighings: 0,
            hasWeightScale: true,
            urineTime: '',
            isInTimeRange: true,
            estimatedAmount: '',
            urineIntensity: 'medium'
        });
        setNoScaleMode(currentDayData.noScaleMode ?? false);
        lastHydratedDayRef.current = gameState.currentDay;
    }, [loading, gameState.currentDay, currentDayData]);

    // 当前状态统计（与源项目一致）
    const currentStats = useMemo(() => {
        const totalDrinkAmount = drinkingRecords.reduce((sum, record) => {
            return sum + parseFloat(record.totalAmount || record.drinkAmount || 0);
        }, 0);

        const totalUrineCount = urineRecords.length;
        const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);
        const currentE1Value = eValue + 0.1 * totalUrineCount;

        let totalWeighings;
        if (noScaleMode) {
            totalWeighings = Utils.calculateNoScaleWeighings(drinkingRecords, urineRecords);
        } else {
            const drinkWeighings = drinkingRecords.reduce((sum, record) => sum + (record.weighings || 0), 0);
            const urineWeighings = urineRecords.reduce((sum, record) => sum + (record.totalWeighings || record.weighings || 2), 0);
            totalWeighings = drinkWeighings + urineWeighings;
        }

        const previousDayData = gameState.dailyData.find(d => d.day === gameState.currentDay - 1)
            || gameState.dailyData[gameState.currentDay - 2]
            || {};
        const previousD6Value = previousDayData.ayValue || 0;
        const currentDValue = Utils.calculateDValue(gameState.currentDay, previousD6Value);
        const d1Value = totalWeighings - totalUrineCount * 2 - drinkingRecords.length * 2 + currentDValue;

        const minDrinkAmount = 2.0;
        const maxDrinkAmount = noScaleMode ? 6.0 : 7.0;
        const needsDrinkAmount = Math.max(minDrinkAmount - totalDrinkAmount, 0);
        const exceedsDrinkAmount = Math.max(totalDrinkAmount - maxDrinkAmount, 0);

        return {
            totalDrinkAmount,
            totalUrineCount,
            currentE1Value,
            totalWeighings,
            d1Value,
            dValue: currentDValue,
            needsDrinkAmount,
            maxDrinkAmount,
            exceedsDrinkAmount,
            noScaleMode
        };
    }, [drinkingRecords, urineRecords, noScaleMode, gameState.userProfile.bladderCapacity, gameState.currentDay, gameState.dailyData, Utils]);

    // 实时保存数据
    useEffect(() => {
        // 计算c4值
        const c4Value = Utils.calculateC4Value(
            currentDayData.c3Value || 0,
            daytimeViolations.leakCount,
            daytimeViolations.climaxCount
        );

        const totalDrinkCount = drinkingRecords.length;
        const totalUrineAmount = urineRecords.reduce((sum, r) => {
            return sum + (parseFloat(r.urineAmount) || 0);
        }, 0);

        updateCurrentDayData({
            drinkingRecords,
            urineRecords,
            daytimeLeakCount: daytimeViolations.leakCount,
            daytimeClimaxCount: daytimeViolations.climaxCount,
            c4Value,
            d1Value: currentStats.d1Value,
            e1Value: currentStats.currentE1Value,
            ajValue: currentStats.dValue,
            totalDrinkAmount: currentStats.totalDrinkAmount,
            totalUrineAmount,
            totalDrinkCount,
            totalUrineCount: currentStats.totalUrineCount,
            totalWeighings: currentStats.totalWeighings,
            draftDrinkRecord: newDrinkRecord,
            draftUrineRecord: newUrineRecord,
            noScaleMode
        });
    }, [drinkingRecords, urineRecords, daytimeViolations, newDrinkRecord, newUrineRecord, noScaleMode, currentStats, currentDayData.c3Value, updateCurrentDayData]);

    // 添加喝水记录
    const addDrinkingRecord = () => {
        if (noScaleMode) {
            // 无体重秤模式逻辑
            if (!newDrinkRecord.time || !newDrinkRecord.bottleCount) {
                alert('请填写完整喝水记录');
                return;
            }
            
            const bottleVolume = 0.5; // 500ml瓶子
            const drinkAmount = parseFloat(newDrinkRecord.bottleCount) * bottleVolume;
            
            const record = {
                id: Date.now(),
                time: newDrinkRecord.time,
                drinkAmount: drinkAmount,
                bottleCount: newDrinkRecord.bottleCount,
                weighings: newDrinkRecord.inLineRange ? 0 : 3, // 不在范围内惩罚3次称重
                mode: 'noScale',
                inLineRange: newDrinkRecord.inLineRange
            };
            
            setDrinkingRecords(prev => [...prev, record]);
            setNewDrinkRecord({
                time: '',
                bottleCount: '',
                inLineRange: true,
                mode: 'noScale',
                weighings: 0
            });
        } else {
            // 有体重秤模式逻辑
            if (!newDrinkRecord.time || !newDrinkRecord.weightBefore || !newDrinkRecord.weightAfter) {
                alert('请填写完整喝水记录');
                return;
            }

            // 验证0.2kg倍数规则
            const weightBefore = parseFloat(newDrinkRecord.weightBefore);
            const weightAfter = parseFloat(newDrinkRecord.weightAfter);
            const weightAfterSupplement = newDrinkRecord.needsSupplementation ? parseFloat(newDrinkRecord.weightAfterSupplement) : weightAfter;
            
            if (isNaN(weightBefore) || isNaN(weightAfter) || isNaN(weightAfterSupplement)) {
                alert('请输入有效的体重数值');
                return;
            }

            const initialIncrease = weightAfter - weightBefore;
            const finalIncrease = weightAfterSupplement - weightBefore;
            
            // 验证最终增量是否为0.2kg倍数
            // 使用toFixed(2)避免浮点数精度问题
            const roundedFinalIncrease = Math.round(finalIncrease * 100) / 100;
            const remainder = Math.round((roundedFinalIncrease * 10)) % 2;
            const isValidMultiple = remainder === 0;

            if (!isValidMultiple) {
                alert(`❌ 体重增量不符合0.2kg倍数要求！\n当前增量: ${finalIncrease.toFixed(2)}kg\n请通过补水调整到0.2kg的整数倍（如0.2, 0.4, 0.6...）`);
                return;
            }

            // 计算饮水量
            const initialDrinkAmount = weightAfter - weightBefore;
            if (initialDrinkAmount > 3.0) {
                alert('饮水量似乎过大(>3L)，请检查体重数据是否正确！');
                return;
            }
            if (initialDrinkAmount < 0.1) {
                alert('饮水量似乎过小(<0.1L)，请检查体重数据是否正确！');
                return;
            }
            const supplementAmount = newDrinkRecord.needsSupplementation ? (weightAfterSupplement - weightAfter) : 0;
            const totalAmount = initialDrinkAmount + supplementAmount;

            if (totalAmount <= 0) {
                alert('❌ 饮水量必须大于0');
                return;
            }

            const record = {
                id: Date.now(),
                time: newDrinkRecord.time,
                weightBefore: weightBefore,
                weightAfter: weightAfter,
                weightAfterSupplement: newDrinkRecord.needsSupplementation ? weightAfterSupplement : null,
                needsSupplementation: newDrinkRecord.needsSupplementation,
                drinkAmount: initialDrinkAmount,
                supplementAmount: supplementAmount,
                totalAmount: totalAmount,
                actualFinalIncrease: finalIncrease,
                targetIncrease: Math.ceil(finalIncrease / 0.2) * 0.2, // 目标增量
                weighings: newDrinkRecord.needsSupplementation ? 3 : 2, // 补水则3次称重，否则2次
                mode: 'scale'
            };

            setDrinkingRecords(prev => [...prev, record]);
            setNewDrinkRecord({
                time: '',
                weightBefore: '',
                weightAfter: '',
                weightAfterSupplement: '',
                needsSupplementation: false,
                drinkAmount: '',
                supplementAmount: '',
                totalAmount: '',
                weighings: 2,
                mode: 'scale'
            });
        }
    };

    // 添加排尿记录
    const addUrineRecord = () => {
        if (noScaleMode) {
            // 无体重秤模式逻辑
            if (!newUrineRecord.time) {
                alert('请填写排尿时间');
                return;
            }

            const estimatedAmount = parseFloat(newUrineRecord.estimatedAmount) || Utils.estimateUrineAmount(newUrineRecord.urineIntensity);
            const weighings = Utils.validateUrineTimeInFirstMinute(newUrineRecord.time) ? 3 : 6;
            const isInTimeRange = Utils.validateUrineTimeInFirstMinute(newUrineRecord.time);
            
            const record = {
                id: Date.now(),
                time: newUrineRecord.time,
                urineAmount: estimatedAmount,
                weighings: weighings,
                totalWeighings: weighings,
                mode: 'noScale',
                estimatedAmount: estimatedAmount,
                urineIntensity: newUrineRecord.urineIntensity,
                isInTimeRange: isInTimeRange,
                isMultipleValid: true // 无体重秤模式不验证倍数
            };
            
            setUrineRecords(prev => [...prev, record]);
            setNewUrineRecord({
                time: '',
                weightBefore: '',
                weightAfter: '',
                extraWeighings: 0,
                hasWeightScale: true,
                urineTime: '',
                isInTimeRange: true,
                estimatedAmount: '',
                urineIntensity: 'medium'
            });
        } else {
            // 有体重秤模式逻辑
            if (!newUrineRecord.time || !newUrineRecord.weightBefore || !newUrineRecord.weightAfter) {
                alert('请填写完整排尿记录');
                return;
            }

            const weightBefore = parseFloat(newUrineRecord.weightBefore);
            const weightAfter = parseFloat(newUrineRecord.weightAfter);
            const urineAmount = weightBefore - weightAfter;

            if (urineAmount <= 0) {
                alert('❌ 排尿量必须大于0（排尿后体重应小于排尿前）');
                return;
            }

            // 验证排尿前体重倍数要求
            // 规则：排尿前体重必须是 (e值 + 0.1 * 今日排尿次数) 的倍数
            const currentUrineCount = urineRecords.length;
            const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);
            const currentWeightMultiple = eValue + 0.1 * currentUrineCount;
            
            const remainder = (weightBefore % currentWeightMultiple).toFixed(3);
            // 允许0.01的误差
            const isMultipleValid = Math.abs(remainder) < 0.01 || Math.abs(remainder - currentWeightMultiple) < 0.01;

            if (!isMultipleValid) {
                const nearestLower = Math.floor(weightBefore / currentWeightMultiple) * currentWeightMultiple;
                const nearestUpper = Math.ceil(weightBefore / currentWeightMultiple) * currentWeightMultiple;
                alert(`❌ 排尿前体重不符合倍数要求！\n\n当前体重: ${weightBefore}kg\n要求倍数: ${currentWeightMultiple.toFixed(1)}kg (e=${eValue} + 0.1×${currentUrineCount})\n\n建议调整体重至:\n• ${nearestLower.toFixed(2)}kg 或\n• ${nearestUpper.toFixed(2)}kg\n\n请先通过喝水调整体重到符合倍数要求后再排尿。`);
                return;
            }

            // 验证排尿量合理性
            if (urineAmount > 2.0) {
                alert('排尿量似乎过大(>2L)，请检查体重数据是否正确！');
                return;
            }
            if (urineAmount < 0.1) {
                alert('排尿量似乎过小(<0.1L)，请检查体重数据是否正确！');
                return;
            }
            if (urineAmount > gameState.userProfile.bladderCapacity) {
                alert(`❌ 排尿量超出膀胱容量！\n\n实际排尿量: ${urineAmount.toFixed(2)}L\n膀胱容量: ${gameState.userProfile.bladderCapacity}L\n\n排尿量不能超过膀胱容量，请检查体重数据。`);
                return;
            }
            if (urineAmount > eValue) {
                const confirmResult = confirm(`⚠️ 排尿量警告！\n\n实际排尿量: ${urineAmount.toFixed(2)}L\n建议最大值: ${eValue}L（基于膀胱容量${gameState.userProfile.bladderCapacity}L）\n\n是否继续记录？`);
                if (!confirmResult) return;
            }

            // 计算总称重次数
            let totalWeighings = 2; // 基础2次
            totalWeighings += parseInt(newUrineRecord.extraWeighings) || 0;
            if (!newUrineRecord.hasWeightScale) totalWeighings += 3;
            if (newUrineRecord.urineTime && newUrineRecord.urineTime.trim()) {
                totalWeighings += newUrineRecord.isInTimeRange ? 3 : 6;
            }

            const record = {
                id: Date.now(),
                time: newUrineRecord.time,
                weightBefore: weightBefore,
                weightAfter: weightAfter,
                urineAmount: urineAmount,
                currentWeightMultiple: currentWeightMultiple,
                eValue: eValue,
                isMultipleValid: isMultipleValid,
                totalWeighings: totalWeighings,
                extraWeighings: newUrineRecord.extraWeighings,
                hasWeightScale: newUrineRecord.hasWeightScale,
                urineTime: newUrineRecord.urineTime,
                isInTimeRange: newUrineRecord.isInTimeRange,
                mode: 'scale',
                weighingDetails: [
                    '基础2次',
                    newUrineRecord.extraWeighings > 0 ? `额外${newUrineRecord.extraWeighings}次` : null,
                    !newUrineRecord.hasWeightScale ? '无秤+3次' : null,
                    newUrineRecord.urineTime ? (newUrineRecord.isInTimeRange ? '时间+3次' : '超时+6次') : null
                ].filter(Boolean)
            };

            setUrineRecords(prev => [...prev, record]);
            setNewUrineRecord({
                time: '',
                weightBefore: '',
                weightAfter: '',
                extraWeighings: 0,
                hasWeightScale: true,
                urineTime: '',
                isInTimeRange: true,
                estimatedAmount: '',
                urineIntensity: 'medium'
            });
        }
    };

    // 保存白天数据
    const saveDaytimeData = () => {
        if (drinkingRecords.length === 0 && urineRecords.length === 0) {
            alert('请至少添加一条喝水或排尿记录');
            return;
        }

        const c4Value = Utils.calculateC4Value(
            currentDayData.c3Value || 0,
            daytimeViolations.leakCount,
            daytimeViolations.climaxCount
        );

        const dailyData = {
            drinkingRecords,
            totalDrinkCount: drinkingRecords.length,
            totalDrinkAmount: currentStats.totalDrinkAmount,
            urineRecords,
            totalUrineCount: currentStats.totalUrineCount,
            daytimeLeakCount: daytimeViolations.leakCount,
            daytimeClimaxCount: daytimeViolations.climaxCount,
            totalWeighings: currentStats.totalWeighings,
            d1Value: currentStats.d1Value,
            e1Value: currentStats.currentE1Value,
            c4Value: c4Value,
            noScaleMode: noScaleMode,
            daytimeCompleted: true
        };

        updateCurrentDayData(dailyData);

        alert(`✅ 白天阶段数据已保存！\n\n📊 计算结果：\n• 喝水次数: ${drinkingRecords.length}次\n• 排尿次数: ${currentStats.totalUrineCount}次\n• 称重总次数: ${currentStats.totalWeighings}次\n• d1值(X列): ${currentStats.d1Value}\n• e1值(Y列): ${currentStats.currentE1Value.toFixed(1)}\n• C4累积违规分(AB列): ${c4Value}\n\n⚠️ C4值将影响晚间运动强度：\n• 仰卧起坐: ${40 + 20 * c4Value}个\n• 坐位体前屈: ${5 + c4Value * 2}分钟\n• 左右高抬腿: ${15 + 10 * c4Value}次\n• 卷腹: ${15 + 10 * c4Value + 5}个\n\n您可以继续进行晚间阶段。`);
    };

    return (
        <div className="card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                ☀️ 白天阶段
                <span className="text-sm font-normal text-gray-500">第 {gameState.currentDay} 天</span>
                {currentDayData.daytimeCompleted && (
                    <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                        ✅ 已完成
                    </span>
                )}
            </h2>

            {/* 模式选择器 */}
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold mb-3 text-blue-800">⚖️ 游戏模式选择</h3>
                <div className="grid md:grid-cols-2 gap-4">
                    <div className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                        !noScaleMode 
                            ? 'border-blue-500 bg-blue-100' 
                            : 'border-gray-300 bg-white hover:border-blue-300'
                    }`} onClick={() => setNoScaleMode(false)}>
                        <div className="flex items-center">
                            <input
                                type="radio"
                                name="gameMode"
                                checked={!noScaleMode}
                                onChange={() => setNoScaleMode(false)}
                                className="mr-3"
                            />
                            <div>
                                <div className="font-medium text-blue-800">⚖️ 有体重秤模式</div>
                                <div className="text-sm text-blue-600">饮水2L-7L，精确体重倍数控制</div>
                            </div>
                        </div>
                    </div>
                    <div className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                        noScaleMode 
                            ? 'border-orange-500 bg-orange-100' 
                            : 'border-gray-300 bg-white hover:border-orange-300'
                    }`} onClick={() => setNoScaleMode(true)}>
                        <div className="flex items-center">
                            <input
                                type="radio"
                                name="gameMode"
                                checked={noScaleMode}
                                onChange={() => setNoScaleMode(true)}
                                className="mr-3"
                            />
                            <div>
                                <div className="font-medium text-orange-800">🍼 无体重秤模式</div>
                                <div className="text-sm text-orange-600">饮水2L-6L，500ml瓶子+时间控制</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* 模式说明 */}
                {noScaleMode ? (
                    <div className="bg-orange-50 rounded-lg p-3 mt-3">
                        <div className="text-sm text-orange-800 space-y-1">
                            <div>🍼 <strong>500ml瓶子规则：</strong>中间位置画线，上下2cm各画线（共3线）</div>
                            <div>💧 <strong>饮水要求：</strong>盲饮到三线范围内，否则+3次称重</div>
                            <div>⏰ <strong>排尿时间：</strong>每小时前1分钟，范围内+3次，范围外+6次</div>
                            <div>📊 <strong>记录方式：</strong>估算饮水和排尿量</div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-blue-50 rounded-lg p-3 mt-3">
                        <div className="text-sm text-blue-800 space-y-1">
                            <div>⚖️ <strong>精确控制：</strong>饮水前后称重，保证0.2kg倍数</div>
                            <div>💧 <strong>排尿要求：</strong>体重必须为动态倍数(e值+0.1×排尿次数)</div>
                            <div>📊 <strong>饮水范围：</strong>2L-7L</div>
                        </div>
                    </div>
                )}
            </div>

            {/* 当前状态概览 */}
            <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">📊 当前状态概览</h3>
                <div className="grid md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg p-3">
                        <div className="text-sm text-gray-600">总饮水量</div>
                        <div className="text-xl font-bold text-blue-600">{currentStats.totalDrinkAmount.toFixed(1)}L</div>
                        <div className="text-xs text-gray-500">
                            <div>最少: 2.0L | 最大: {currentStats.maxDrinkAmount.toFixed(1)}L</div>
                            {currentStats.exceedsDrinkAmount > 0 && (
                                <div className="text-red-600 mt-1">⚠️ 超出{currentStats.exceedsDrinkAmount.toFixed(1)}L</div>
                            )}
                        </div>
                    </div>
                    <div className="bg-white rounded-lg p-3">
                        <div className="text-sm text-gray-600">排尿次数</div>
                        <div className="text-xl font-bold text-green-600">{currentStats.totalUrineCount}次</div>
                        <div className="text-xs text-gray-500">当前e1值: {currentStats.currentE1Value.toFixed(1)}</div>
                    </div>
                    <div className="bg-white rounded-lg p-3">
                        <div className="text-sm text-gray-600">总称重次数</div>
                        <div className="text-xl font-bold text-purple-600">{currentStats.totalWeighings}次</div>
                        <div className="text-xs text-gray-500">
                            <div>d1值: {currentStats.d1Value}</div>
                            <div className={`mt-1 ${noScaleMode ? 'text-orange-600' : 'text-blue-600'}`}>
                                {noScaleMode ? '🍼 无秤模式' : '⚖️ 有秤模式'}
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-lg p-3">
                        <div className="text-sm text-gray-600">还需饮水</div>
                        <div className="text-xl font-bold text-orange-600">{currentStats.needsDrinkAmount.toFixed(1)}L</div>
                        <div className="text-xs text-gray-500">
                            {currentStats.needsDrinkAmount <= 0 ? '✅ 已满足' : '⚠️ 未完成'}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* 喝水记录区域 */}
                <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        💧 喝水记录管理
                        <span className="text-sm font-normal text-blue-600">({drinkingRecords.length}次)</span>
                    </h3>
                    
                    {/* 添加喝水记录表单 */}
                    {noScaleMode ? (
                        /* 无体重秤模式：三线系统 */
                        <div className="bg-blue-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-blue-800 mb-3">🍼 添加新的喝水记录（无体重秤模式）</h4>
                            <div className="space-y-3">
                                <StableInput
                                    label="时间"
                                    type="time"
                                    value={newDrinkRecord.time}
                                    onChange={(value) => setNewDrinkRecord(prev => ({...prev, time: value}))}
                                />
                                <StableInput
                                    label="瓶子数量 (500ml/瓶)"
                                    value={newDrinkRecord.bottleCount}
                                    onChange={(value) => setNewDrinkRecord(prev => ({...prev, bottleCount: value}))}
                                    step="0.5"
                                    placeholder="例如: 1.5"
                                />
                                
                                <div className="bg-white p-3 rounded border border-blue-200">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">三线标记检查</label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center">
                                            <input
                                                type="radio"
                                                name="inLineRange"
                                                checked={newDrinkRecord.inLineRange === true}
                                                onChange={() => setNewDrinkRecord(prev => ({...prev, inLineRange: true}))}
                                                className="mr-2"
                                            />
                                            <span className="text-sm text-green-600">✅ 在三线范围内</span>
                                        </label>
                                        <label className="flex items-center">
                                            <input
                                                type="radio"
                                                name="inLineRange"
                                                checked={newDrinkRecord.inLineRange === false}
                                                onChange={() => setNewDrinkRecord(prev => ({...prev, inLineRange: false}))}
                                                className="mr-2"
                                            />
                                            <span className="text-sm text-red-600">❌ 超出范围 (+3次称重)</span>
                                        </label>
                                    </div>
                                </div>
                                
                                <button
                                    onClick={addDrinkingRecord}
                                    className="btn-primary w-full mt-4"
                                >
                                    ✅ 添加喝水记录
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* 有体重秤模式：原来的系统 */
                        <div className="bg-blue-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-blue-800 mb-3">➕ 添加新的喝水记录</h4>
                        <div className="space-y-3">
                            <StableInput
                                label="时间"
                                type="time"
                                value={newDrinkRecord.time}
                                onChange={(value) => setNewDrinkRecord(prev => ({...prev, time: value}))}
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <StableInput
                                    label="喝水前体重 (kg)"
                                    value={newDrinkRecord.weightBefore}
                                    onChange={(value) => setNewDrinkRecord(prev => ({...prev, weightBefore: value}))}
                                    step="0.1"
                                    placeholder="称重1"
                                />
                                <StableInput
                                    label="喝水后体重 (kg)"
                                    value={newDrinkRecord.weightAfter}
                                    onChange={(value) => setNewDrinkRecord(prev => ({...prev, weightAfter: value}))}
                                    step="0.1"
                                    placeholder="称重2"
                                />
                            </div>
                            
                            {/* 自动计算饮水量显示 */}
                            {newDrinkRecord.weightBefore && newDrinkRecord.weightAfter && (
                                <div className="mb-2">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        初始饮水量 (自动计算)
                                    </label>
                                    <div className="w-full px-3 py-2 border rounded bg-gray-50 text-gray-700">
                                        {(parseFloat(newDrinkRecord.weightAfter) - parseFloat(newDrinkRecord.weightBefore)).toFixed(2)} kg
                                        <span className="text-sm text-gray-500 ml-2">
                                            (≈ {(parseFloat(newDrinkRecord.weightAfter) - parseFloat(newDrinkRecord.weightBefore)).toFixed(2)} L)
                                        </span>
                                    </div>
                                    {(() => {
                                        const increase = parseFloat(newDrinkRecord.weightAfter) - parseFloat(newDrinkRecord.weightBefore);
                                        const roundedIncrease = Math.round(increase * 100) / 100;
                                        const remainder = Math.round((roundedIncrease * 10)) % 2;
                                        const isValidMultiple = remainder === 0;
                                        
                                        if (!isValidMultiple) {
                                            const nearestLower = Math.floor(increase / 0.2) * 0.2;
                                            const nearestUpper = Math.ceil(increase / 0.2) * 0.2;
                                            return (
                                                <div className="text-sm text-red-600 mt-1">
                                                    ❌ 增量不符合0.2kg倍数<br/>
                                                    建议: {nearestLower.toFixed(1)}kg 或 {nearestUpper.toFixed(1)}kg
                                                </div>
                                            );
                                        } else {
                                            return (
                                                <div className="text-sm text-green-600 mt-1">
                                                    ✅ 符合0.2kg倍数要求
                                                </div>
                                            );
                                        }
                                    })()}
                                </div>
                            )}

                            {/* 补水字段 */}
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    className="mr-2"
                                    checked={newDrinkRecord.needsSupplementation}
                                    onChange={(e) => setNewDrinkRecord(prev => ({...prev, needsSupplementation: e.target.checked}))}
                                />
                                <span className="text-sm">需要补水调整</span>
                            </label>
                            
                            {newDrinkRecord.needsSupplementation && (
                                <div className="pl-6">
                                    <StableInput
                                        label="补水后体重 (kg)"
                                        value={newDrinkRecord.weightAfterSupplement}
                                        onChange={(value) => setNewDrinkRecord(prev => ({...prev, weightAfterSupplement: value}))}
                                        step="0.1"
                                        placeholder="称重3"
                                    />
                                    {/* 自动计算补水量显示 */}
                                    {newDrinkRecord.weightAfter && newDrinkRecord.weightAfterSupplement && (
                                        <div className="mb-4">
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                补水量 (自动计算)
                                            </label>
                                            <div className="w-full px-4 py-3 border-2 rounded-xl bg-gray-50 text-gray-700">
                                                {(parseFloat(newDrinkRecord.weightAfterSupplement) - parseFloat(newDrinkRecord.weightAfter)).toFixed(2)} kg
                                                <span className="text-sm text-gray-500 ml-2">
                                                    (≈ {(parseFloat(newDrinkRecord.weightAfterSupplement) - parseFloat(newDrinkRecord.weightAfter)).toFixed(2)} L)
                                                </span>
                                            </div>
                                            
                                            {/* 总增量验证 */}
                                            {newDrinkRecord.weightBefore && (
                                                <div className="mt-2 p-2 rounded bg-white border">
                                                    <div className="text-sm">
                                                        <span className="text-gray-600">总体重增量: </span>
                                                        <span className="font-medium">
                                                            {(parseFloat(newDrinkRecord.weightAfterSupplement) - parseFloat(newDrinkRecord.weightBefore)).toFixed(2)}kg
                                                        </span>
                                                    </div>
                                                    {(() => {
                                                        const finalIncrease = parseFloat(newDrinkRecord.weightAfterSupplement) - parseFloat(newDrinkRecord.weightBefore);
                                                        const roundedFinalIncrease = Math.round(finalIncrease * 100) / 100;
                                                        const finalRemainder = Math.round((roundedFinalIncrease * 10)) % 2;
                                                        const isFinalValidMultiple = finalRemainder === 0;
                                                        
                                                        if (!isFinalValidMultiple) {
                                                            const nearestLowerFinal = Math.floor(finalIncrease / 0.2) * 0.2;
                                                            const nearestUpperFinal = Math.ceil(finalIncrease / 0.2) * 0.2;
                                                            return (
                                                                <div className="text-sm text-red-600 mt-1">
                                                                    ❌ 总增量仍不符合0.2kg倍数<br/>
                                                                    建议: {nearestLowerFinal.toFixed(1)}kg 或 {nearestUpperFinal.toFixed(1)}kg
                                                                </div>
                                                            );
                                                        } else {
                                                            return (
                                                                <div className="text-sm text-green-600 mt-1">
                                                                    ✅ 总增量符合0.2kg倍数要求
                                                                </div>
                                                            );
                                                        }
                                                    })()}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        
                            <button
                                onClick={addDrinkingRecord}
                                className="btn-primary w-full mt-4"
                            >
                                ✅ 添加喝水记录
                            </button>
                        </div>
                        </div>
                    )}

                    {/* 喝水记录列表 */}
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {drinkingRecords.map((record) => (
                            <div key={record.id} className="bg-white border rounded-lg p-3">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-medium text-blue-700">🕐 {record.time}</span>
                                    <span className="text-sm bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                        {record.weighings}次称重
                                    </span>
                                </div>
                                <div className="text-sm space-y-1">
                                    {record.mode === 'noScale' ? (
                                        /* 无体重秤模式记录显示 */
                                        <>
                                            <div>饮水量: {record.drinkAmount.toFixed(2)}L</div>
                                            <div>瓶子数: {record.bottleCount}瓶</div>
                                            <div className={record.inLineRange ? 'text-green-600' : 'text-red-600'}>
                                                {record.inLineRange ? '✅ 在三线范围内' : '❌ 未在范围内 (+3次称重)'}
                                            </div>
                                        </>
                                    ) : (
                                        /* 有体重秤模式记录显示 */
                                        <>
                                            <div>体重: {record.weightBefore}kg → {record.weightAfter}kg 
                                                {record.needsSupplementation && ` → ${record.weightAfterSupplement}kg`}</div>
                                            <div>饮水: {record.drinkAmount.toFixed(2)}L 
                                                {record.supplementAmount > 0 && ` + ${record.supplementAmount.toFixed(2)}L`} = {record.totalAmount.toFixed(2)}L</div>
                                            <div>增量: {record.actualFinalIncrease.toFixed(2)}kg 
                                                (目标: {record.targetIncrease.toFixed(1)}kg)</div>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                {/* 排尿记录区域 */}
                <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        🚿 排尿记录管理
                        <span className="text-sm font-normal text-green-600">({urineRecords.length}次)</span>
                    </h3>
                    
                    {/* 添加排尿记录表单 */}
                    {noScaleMode ? (
                        /* 无体重秤模式：时间控制系统 */
                        <div className="bg-orange-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-orange-800 mb-3">⏰ 添加新的排尿记录（无体重秤模式）</h4>
                            
                            {/* 无体重秤模式提醒框 */}
                            <div className="bg-orange-100 border border-orange-200 rounded-lg p-3 mb-4">
                                <div className="flex items-center gap-2 text-orange-800 mb-2">
                                    <span className="text-lg">⏰</span>
                                    <span className="font-semibold">时间控制规则</span>
                                </div>
                                <div className="text-sm text-orange-700">
                                    必须在每小时的前1分钟排尿（分钟=0），不可设闹钟<br/>
                                    ✅ 正确：10:00, 11:00, 14:00（+3次称重）<br/>
                                    ❌ 错误：10:05, 11:30（+6次称重）
                                </div>
                            </div>
                            
                            <div className="space-y-3">
                                <StableInput
                                    label="排尿时间"
                                    type="time"
                                    value={newUrineRecord.time}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, time: value}))}
                                    placeholder="选择时间"
                                    required={false}
                                />
                                
                                {/* 时间验证 */}
                                {newUrineRecord.time && (
                                    <div className="flex items-center space-x-4">
                                        <div className={`text-sm ${Utils.validateUrineTimeInFirstMinute(newUrineRecord.time) ? 'text-green-600' : 'text-red-600'}`}>
                                            {Utils.validateUrineTimeInFirstMinute(newUrineRecord.time) 
                                                ? '✅ 时间符合要求 (+3次称重)' 
                                                : '❌ 时间不符合要求 (+6次称重)'
                                            }
                                        </div>
                                    </div>
                                )}
                                
                                <StableInput
                                    label="估算排尿量(L)"
                                    value={newUrineRecord.estimatedAmount}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, estimatedAmount: value}))}
                                    step="0.1"
                                    placeholder="估算本次排尿量"
                                    required={false}
                                />
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">排尿强度感觉</label>
                                    <select
                                        value={newUrineRecord.urineIntensity}
                                        onChange={(e) => setNewUrineRecord(prev => ({...prev, urineIntensity: e.target.value}))}
                                        className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="light">轻微 (~0.1L)</option>
                                        <option value="medium">中等 (~0.2L)</option>
                                        <option value="heavy">较多 (~0.3L)</option>
                                        <option value="full">大量 (~0.4L)</option>
                                    </select>
                                </div>
                                
                                <button
                                    onClick={addUrineRecord}
                                    disabled={!newUrineRecord.time}
                                    className="w-full bg-orange-500 text-white py-2 px-4 rounded-lg hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                                >
                                    添加排尿记录
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* 有体重秤模式：原来的系统 */
                        <div className="bg-green-50 rounded-lg p-4 mb-4">
                            <h4 className="font-semibold text-green-800 mb-3">➕ 添加新的排尿记录</h4>
                        
                        {/* 基础排尿信息 */}
                        <div className="space-y-3 mb-4">
                            <StableInput
                                label="时间"
                                type="time"
                                value={newUrineRecord.time}
                                onChange={(value) => setNewUrineRecord(prev => ({...prev, time: value}))}
                                placeholder="选择时间"
                                required={false}
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <StableInput
                                    label="排尿前体重 (kg)"
                                    value={newUrineRecord.weightBefore}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, weightBefore: value}))}
                                    step="0.1"
                                    placeholder="排尿前称重"
                                />
                                <StableInput
                                    label="排尿后体重 (kg)"
                                    value={newUrineRecord.weightAfter}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, weightAfter: value}))}
                                    step="0.1"
                                    placeholder="排尿后称重"
                                />
                            </div>
                            
                            {/* 自动计算排尿量显示 */}
                            {newUrineRecord.weightBefore && newUrineRecord.weightAfter && (
                                <div className="mb-4">
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        排尿量 (自动计算)
                                    </label>
                                    <div className="w-full px-4 py-3 border-2 rounded-xl bg-gray-50 text-gray-700">
                                        {(parseFloat(newUrineRecord.weightBefore) - parseFloat(newUrineRecord.weightAfter)).toFixed(2)} kg
                                        <span className="text-sm text-gray-500 ml-2">
                                            (≈ {(parseFloat(newUrineRecord.weightBefore) - parseFloat(newUrineRecord.weightAfter)).toFixed(2)} L)
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 体重倍数验证显示 */}
                        {newUrineRecord.weightBefore && (
                            <div className="mb-4 p-3 bg-white rounded-lg border">
                                <h5 className="font-medium text-gray-800 mb-2">🎯 体重倍数验证</h5>
                                {(() => {
                                    const currentUrineCount = urineRecords.length;
                                    const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);
                                    const currentWeightMultiple = eValue + 0.1 * currentUrineCount;
                                    const weightBefore = parseFloat(newUrineRecord.weightBefore);
                                    const remainder = (weightBefore % currentWeightMultiple).toFixed(3);
                                    const isValid = Math.abs(remainder) < 0.01 || Math.abs(remainder - currentWeightMultiple) < 0.01;
                                    
                                    return (
                                        <div className="space-y-2">
                                            <div className="text-sm text-gray-600">
                                                <span>当前要求倍数: </span>
                                                <span className="font-medium">{currentWeightMultiple.toFixed(1)}kg</span>
                                                <span className="text-xs text-gray-500 ml-1">(e={eValue} + 0.1×{currentUrineCount})</span>
                                            </div>
                                            <div className="text-sm">
                                                <span>排尿前体重: </span>
                                                <span className="font-medium">{weightBefore}kg</span>
                                            </div>
                                            <div className={`text-sm font-medium ${isValid ? 'text-green-600' : 'text-red-600'}`}>
                                                {isValid ? '✅ 体重符合倍数要求' : '❌ 体重不符合倍数要求'}
                                            </div>
                                            {!isValid && (
                                                <div className="text-xs text-red-600">
                                                    建议调整至: {(Math.floor(weightBefore / currentWeightMultiple) * currentWeightMultiple).toFixed(2)}kg 或 {(Math.ceil(weightBefore / currentWeightMultiple) * currentWeightMultiple).toFixed(2)}kg
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </div>
                        )}

                        {/* 称重选项 */}
                        <div className="bg-blue-50 rounded-lg p-3 mb-4">
                            <h5 className="font-medium text-blue-800 mb-3">⚖️ 称重选项</h5>
                            <div className="space-y-3">
                                <StableInput
                                    label="额外称重次数"
                                    value={newUrineRecord.extraWeighings}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, extraWeighings: parseInt(value) || 0}))}
                                    min="0"
                                    max="10"
                                    placeholder="0"
                                    required={false}
                                />
                                
                                <div className="flex items-center space-x-4">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            className="mr-2"
                                            checked={newUrineRecord.hasWeightScale}
                                            onChange={(e) => setNewUrineRecord(prev => ({...prev, hasWeightScale: e.target.checked}))}
                                        />
                                        <span className="text-sm">有体重秤</span>
                                    </label>
                                    {!newUrineRecord.hasWeightScale && (
                                        <span className="text-xs text-red-600">无体重秤 +3次称重</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 时间选项 */}
                        <div className="bg-yellow-50 rounded-lg p-3 mb-4">
                            <h5 className="font-medium text-yellow-800 mb-3">⏰ 时间选项（可选）</h5>
                            <div className="space-y-3">
                                <StableInput
                                    label="具体排尿时间"
                                    type="text"
                                    value={newUrineRecord.urineTime}
                                    onChange={(value) => setNewUrineRecord(prev => ({...prev, urineTime: value}))}
                                    placeholder="例如: 14:30:25"
                                    required={false}
                                />
                                
                                {newUrineRecord.urineTime && newUrineRecord.urineTime.trim() && (
                                    <div className="flex items-center space-x-4">
                                        <label className="flex items-center">
                                            <input
                                                type="radio"
                                                name="timeRange"
                                                className="mr-2"
                                                checked={newUrineRecord.isInTimeRange === true}
                                                onChange={() => setNewUrineRecord(prev => ({...prev, isInTimeRange: true}))}
                                            />
                                            <span className="text-sm">在时间范围内 (+3次称重)</span>
                                        </label>
                                        <label className="flex items-center">
                                            <input
                                                type="radio"
                                                name="timeRange"
                                                className="mr-2"
                                                checked={newUrineRecord.isInTimeRange === false}
                                                onChange={() => setNewUrineRecord(prev => ({...prev, isInTimeRange: false}))}
                                            />
                                            <span className="text-sm">超出时间范围 (+6次称重)</span>
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 称重次数预览 */}
                        <div className="bg-gray-50 rounded-lg p-3 mb-4">
                            <h5 className="font-medium text-gray-800 mb-2">📊 称重次数预览</h5>
                            <div className="space-y-1 text-sm text-gray-600">
                                <div>• 基础称重: 2次（排尿前后各1次）</div>
                                {(newUrineRecord.extraWeighings > 0) && (
                                    <div>• 额外称重: +{newUrineRecord.extraWeighings}次</div>
                                )}
                                {!newUrineRecord.hasWeightScale && (
                                    <div>• 无体重秤: +3次</div>
                                )}
                                {newUrineRecord.urineTime && newUrineRecord.urineTime.trim() && (
                                    <div>• 时间惩罚: +{newUrineRecord.isInTimeRange ? 3 : 6}次</div>
                                )}
                                <div className="font-medium border-t pt-1 mt-2">
                                    总计: {(() => {
                                        let total = 2;
                                        total += parseInt(newUrineRecord.extraWeighings) || 0;
                                        if (!newUrineRecord.hasWeightScale) total += 3;
                                        if (newUrineRecord.urineTime && newUrineRecord.urineTime.trim()) {
                                            total += newUrineRecord.isInTimeRange ? 3 : 6;
                                        }
                                        return total;
                                    })()}次
                                </div>
                            </div>
                        </div>
                        
                        <button
                            onClick={addUrineRecord}
                            className="btn-primary w-full mt-4"
                        >
                            ✅ 添加排尿记录
                        </button>
                    </div>
                    )}

                    {/* 排尿记录列表 */}
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {urineRecords.map((record, index) => (
                            <div key={record.id} className="bg-white border rounded-lg p-3">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-medium text-green-700">
                                        🕐 {record.time} (第{index + 1}次)
                                    </span>
                                    <span className={`text-sm px-2 py-1 rounded ${
                                        record.isMultipleValid 
                                            ? 'bg-green-100 text-green-700' 
                                            : 'bg-red-100 text-red-700'
                                    }`}>
                                        {record.totalWeighings}次称重
                                    </span>
                                </div>
                                <div className="text-sm space-y-1">
                                    {record.mode === 'noScale' ? (
                                        /* 无体重秤模式记录显示 */
                                        <>
                                            <div>排尿量: {record.urineAmount}L (强度: {record.urineIntensity})</div>
                                            <div className={record.isInTimeRange ? 'text-green-600' : 'text-red-600'}>
                                                {record.isInTimeRange ? '✅ 时间符合要求' : '❌ 时间不符合要求'}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                无体重秤模式：{record.totalWeighings}次称重
                                            </div>
                                        </>
                                    ) : (
                                        /* 有体重秤模式记录显示 */
                                        <>
                                            <div>要求倍数: {record.currentWeightMultiple?.toFixed(1)}kg (e={record.eValue}+0.1×{index})</div>
                                            <div>体重: {record.weightBefore}kg → {record.weightAfter}kg</div>
                                            <div>排尿量: {record.urineAmount}L</div>
                                            <div className={record.isMultipleValid ? 'text-green-600' : 'text-red-600'}>
                                                {record.isMultipleValid ? '✅ 符合倍数要求' : '❌ 违规排尿'}
                                            </div>
                                            {record.weighingDetails && record.weighingDetails.length > 0 && (
                                                <div className="text-xs text-gray-500 mt-1">
                                                    称重详情: {record.weighingDetails.join(', ')}
                                                </div>
                                            )}
                                            {record.urineTime && (
                                                <div className="text-xs text-gray-500">
                                                    具体时间: {record.urineTime} 
                                                    {record.isInTimeRange ? ' (时间范围内)' : ' (超出时间范围)'}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 违规记录 */}
            <div className="bg-yellow-50 rounded-lg p-4 mt-6">
                <h3 className="text-lg font-semibold mb-4 text-yellow-800">📝 白天违规记录</h3>
                <div className="grid md:grid-cols-2 gap-4">
                    <StableInput
                        label="白天漏尿次数"
                        value={daytimeViolations.leakCount}
                        onChange={(value) => setDaytimeViolations(prev => ({...prev, leakCount: parseInt(value) || 0}))}
                        min="0"
                        max="50"
                        placeholder="如实记录，默认为0"
                    />
                    <StableInput
                        label="白天高潮次数"
                        value={daytimeViolations.climaxCount}
                        onChange={(value) => setDaytimeViolations(prev => ({...prev, climaxCount: parseInt(value) || 0}))}
                        min="0"
                        max="20"
                        placeholder="如实记录，默认为0"
                    />
                </div>
            </div>

            {/* C4值实时预览 */}
            <div className="bg-red-50 rounded-lg p-4 mt-6 border-l-4 border-red-400">
                <h3 className="text-lg font-semibold mb-3 text-red-800">📊 累积违规影响预览 (AB列)</h3>
                {(() => {
                    const c4Value = Utils.calculateC4Value(
                        currentDayData.c3Value || 0,
                        daytimeViolations.leakCount,
                        daytimeViolations.climaxCount
                    );
                    
                    return (
                        <div className="space-y-3">
                            <div className="bg-white rounded-lg p-3">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-medium text-red-700">C4累积违规分数</span>
                                    <span className="text-2xl font-bold text-red-600">{c4Value}</span>
                                </div>
                                <div className="text-sm text-red-600">
                                    = c3值({currentDayData.c3Value || 0}) + 白天漏尿({daytimeViolations.leakCount}×2) + 白天高潮({daytimeViolations.climaxCount}×3)
                                </div>
                            </div>
                            
                            {c4Value > 0 && (
                                <div className="bg-yellow-100 rounded-lg p-3">
                                    <div className="font-medium text-yellow-800 mb-2">⚠️ 对晚间运动强度的影响：</div>
                                    <div className="grid md:grid-cols-2 gap-2 text-sm text-yellow-700">
                                        <div>• 仰卧起坐: {40 + 20 * c4Value}个 (+{20 * c4Value})</div>
                                        <div>• 坐位体前屈: {5 + c4Value * 2}分钟 (+{c4Value * 2})</div>
                                        <div>• 左右高抬腿: {15 + 10 * c4Value}次 (+{10 * c4Value})</div>
                                        <div>• 卷腹: {15 + 10 * c4Value + 5}个 (+{10 * c4Value})</div>
                                    </div>
                                </div>
                            )}
                            
                            {c4Value === 0 && (
                                <div className="bg-green-100 rounded-lg p-3">
                                    <div className="text-green-700">
                                        🎉 太棒了！无违规记录，晚间运动保持基础强度。
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })()}
            </div>

            {/* 保存按钮 */}
            <div className="text-center mt-6">
                <button
                    onClick={saveDaytimeData}
                    className={`text-lg px-8 py-3 rounded-lg font-medium transition-all duration-200 ${
                        currentDayData.daytimeCompleted 
                            ? 'bg-green-500 hover:bg-green-600 text-white' 
                            : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }`}
                    disabled={drinkingRecords.length === 0 && urineRecords.length === 0}
                >
                    {currentDayData.daytimeCompleted ? '✅ 白天阶段已完成' : '💾 保存白天阶段数据'}
                </button>
                <p className="text-sm text-gray-500 mt-2">
                    {currentDayData.daytimeCompleted 
                        ? '数据已保存完成，可以进入晚间阶段' 
                        : '请确保添加了完整的喝水和排尿记录后再保存'
                    }
                </p>
            </div>
        </div>
    );
};

export default DaytimePhase;
