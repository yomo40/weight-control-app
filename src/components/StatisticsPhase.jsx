import React, { useMemo } from 'react';
import { useGameContext } from '../context/GameContext';

const StatisticsPhase = () => {
            const { gameState, Utils } = useGameContext();
            
            // 计算全面统计数据
            const detailedStats = useMemo(() => {
                const dailyData = gameState.dailyData;
                const totalDays = dailyData.length;
                
                if (totalDays === 0) {
                    return {
                        totalDays: 0,
                        isEmpty: true
                    };
                }

                // 基础统计
                const completedDays = dailyData.filter(day => day.eveningCompleted).length;
                const morningCompletionRate = dailyData.filter(day => day.morningCompleted).length / totalDays;
                const daytimeCompletionRate = dailyData.filter(day => day.daytimeCompleted).length / totalDays;
                const eveningCompletionRate = dailyData.filter(day => day.eveningCompleted).length / totalDays;
                
                // 核心数据统计
                const totalEdge = dailyData.reduce((sum, day) => sum + (day.bcValue || 0), 0);
                const totalClimax = dailyData.reduce((sum, day) => sum + (day.beValue || 0), 0);
                const totalC4Score = dailyData.reduce((sum, day) => sum + (day.c4Value || 0), 0);
                const avgC4Score = totalC4Score / totalDays;
                
                // 违规统计
                const totalMorningLeaks = dailyData.reduce((sum, day) => sum + (day.morningLeakCount || 0), 0);
                const totalDaytimeLeaks = dailyData.reduce((sum, day) => sum + (day.daytimeLeakCount || 0), 0);
                const totalEveningLeaks = dailyData.reduce((sum, day) => sum + (day.eveningLeakCount || 0), 0);
                const totalLeaks = totalMorningLeaks + totalDaytimeLeaks + totalEveningLeaks;
                
                const totalMorningClimax = dailyData.reduce((sum, day) => sum + (day.morningClimaxCount || 0), 0);
                const totalDaytimeClimax = dailyData.reduce((sum, day) => sum + (day.daytimeClimaxCount || 0), 0);
                const totalEveningClimax = dailyData.reduce((sum, day) => sum + (day.eveningClimaxCount || 0), 0);
                const totalViolationClimax = totalMorningClimax + totalDaytimeClimax + totalEveningClimax;
                
                // 晨尿和体重控制表现
                const morningUrineQualified = dailyData.filter(day => day.morningUrineValid === 1).length;
                const weightControlQualified = dailyData.filter(day => day.weightControlValid === 1).length;
                
                // t值分析
                const tValues = dailyData.map(day => day.tValue || 0).filter(t => t !== undefined);
                const avgTValue = tValues.length > 0 ? tValues.reduce((sum, t) => sum + t, 0) / tValues.length : 0;
                const maxTValue = tValues.length > 0 ? Math.max(...tValues) : 0;
                const minTValue = tValues.length > 0 ? Math.min(...tValues) : 0;
                
                // Cou值和救济奖励统计
                const couDays = dailyData.filter(day => day.bgValue === 1).length;
                const reliefRewardDays = dailyData.filter(day => day.bhValue === 1).length;
                const reliefUsedCount = gameState.reliefHistory.filter(r => r.used).length;
                
                // 挑战系统统计
                const challengeAttempts = dailyData.filter(day => day.azValue > 0).length;
                const challengeSuccesses = dailyData.filter(day => day.azValue > 0 && day.baValue === 1).length;
                const challengeSuccessRate = challengeAttempts > 0 ? challengeSuccesses / challengeAttempts : 0;
                
                // 骰子系统统计
                const diceRolls = dailyData.filter(day => day.awValue > 0).length;
                const diceResults = dailyData.map(day => day.awValue).filter(d => d > 0);
                const diceDistribution = [1,2,3,4,5,6].map(num => 
                    diceResults.filter(d => d === num).length
                );
                
                // 运动表现统计
                const avgSitups = dailyData.reduce((sum, day) => sum + (day.stage4?.situps?.completed || 0), 0) / totalDays;
                const avgForwardBend = dailyData.reduce((sum, day) => sum + (day.stage4?.forwardBend?.completed || 0), 0) / totalDays;
                const avgHighKnees = dailyData.reduce((sum, day) => sum + (day.stage4?.highKnees?.completed || 0), 0) / totalDays;
                const avgCrunches = dailyData.reduce((sum, day) => sum + (day.stage4?.crunches?.completed || 0), 0) / totalDays;
                
                // 任务完成统计
                const totalTasksRequired = dailyData.reduce((sum, day) => sum + (day.aiValue || 0), 0);
                const totalTasksCompleted = dailyData.reduce((sum, day) => sum + (day.akValue || 0), 0);
                const taskCompletionRate = totalTasksRequired > 0 ? totalTasksCompleted / totalTasksRequired : 0;
                
                // 趋势分析（最近7天 vs 整体）
                const recentDays = dailyData.slice(-Math.min(7, totalDays));
                const recentAvgC4 = recentDays.reduce((sum, day) => sum + (day.c4Value || 0), 0) / recentDays.length;
                const recentAvgEdge = recentDays.reduce((sum, day) => sum + (day.bcValue || 0), 0) / recentDays.length;
                const recentAvgClimax = recentDays.reduce((sum, day) => sum + (day.beValue || 0), 0) / recentDays.length;
                
                // 表现等级评定
                const getPerformanceGrade = () => {
                    const morningRate = morningUrineQualified / totalDays;
                    const weightRate = weightControlQualified / totalDays;
                    const taskRate = taskCompletionRate;
                    const completionRate = eveningCompletionRate;
                    const violationRate = totalLeaks / totalDays;
                    
                    const score = (morningRate * 0.2 + weightRate * 0.2 + taskRate * 0.3 + completionRate * 0.2 - violationRate * 0.1);
                    
                    if (score >= 0.9) return { grade: 'S', color: 'text-purple-600', bg: 'bg-purple-100' };
                    if (score >= 0.8) return { grade: 'A', color: 'text-green-600', bg: 'bg-green-100' };
                    if (score >= 0.7) return { grade: 'B', color: 'text-blue-600', bg: 'bg-blue-100' };
                    if (score >= 0.6) return { grade: 'C', color: 'text-yellow-600', bg: 'bg-yellow-100' };
                    if (score >= 0.5) return { grade: 'D', color: 'text-orange-600', bg: 'bg-orange-100' };
                    return { grade: 'F', color: 'text-red-600', bg: 'bg-red-100' };
                };
                
                return {
                    isEmpty: false,
                    totalDays,
                    completedDays,
                    
                    // 完成率统计
                    morningCompletionRate: (morningCompletionRate * 100).toFixed(1),
                    daytimeCompletionRate: (daytimeCompletionRate * 100).toFixed(1),
                    eveningCompletionRate: (eveningCompletionRate * 100).toFixed(1),
                    
                    // 核心数据
                    totalEdge,
                    totalClimax,
                    avgEdgePerDay: (totalEdge / totalDays).toFixed(1),
                    avgClimaxPerDay: (totalClimax / totalDays).toFixed(1),
                    totalC4Score,
                    avgC4Score: avgC4Score.toFixed(1),
                    
                    // 违规统计
                    totalLeaks,
                    totalMorningLeaks,
                    totalDaytimeLeaks,
                    totalEveningLeaks,
                    totalViolationClimax,
                    avgLeaksPerDay: (totalLeaks / totalDays).toFixed(1),
                    
                    // 晨尿和体重控制
                    morningUrineQualified,
                    weightControlQualified,
                    morningUrineRate: (morningUrineQualified / totalDays * 100).toFixed(1),
                    weightControlRate: (weightControlQualified / totalDays * 100).toFixed(1),
                    
                    // t值分析
                    avgTValue: avgTValue.toFixed(2),
                    maxTValue: maxTValue.toFixed(2),
                    minTValue: minTValue.toFixed(2),
                    
                    // 长期奖励
                    couDays,
                    reliefRewardDays,
                    reliefUsedCount,
                    couRate: (couDays / Math.max(totalDays - 3, 1) * 100).toFixed(1), // 前3天不计算
                    
                    // 挑战系统
                    challengeAttempts,
                    challengeSuccesses,
                    challengeSuccessRate: (challengeSuccessRate * 100).toFixed(1),
                    
                    // 骰子系统
                    diceRolls,
                    diceDistribution,
                    
                    // 运动表现
                    avgSitups: avgSitups.toFixed(0),
                    avgForwardBend: avgForwardBend.toFixed(1),
                    avgHighKnees: avgHighKnees.toFixed(0),
                    avgCrunches: avgCrunches.toFixed(0),
                    
                    // 任务完成
                    totalTasksRequired,
                    totalTasksCompleted,
                    taskCompletionRate: (taskCompletionRate * 100).toFixed(1),
                    
                    // 趋势分析
                    recentAvgC4: recentAvgC4.toFixed(1),
                    recentAvgEdge: recentAvgEdge.toFixed(1),
                    recentAvgClimax: recentAvgClimax.toFixed(1),
                    
                    // 表现评级
                    performanceGrade: getPerformanceGrade()
                };
            }, [gameState.dailyData, gameState.reliefHistory]);

            // 简单的趋势图表组件
            const TrendChart = ({ data, label, color, maxValue }) => {
                const chartData = data.slice(-14); // 最近14天
                const max = maxValue || Math.max(...chartData, 1);
                
                return (
                    <div className="bg-white rounded-lg p-4 border">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">{label}</h4>
                        <div className="flex items-end space-x-1 h-20">
                            {chartData.map((value, index) => (
                                <div key={index} className="flex-1 flex flex-col items-center">
                                    <div 
                                        className={`w-full ${color} rounded-t transition-all duration-300`}
                                        style={{
                                            height: `${Math.max((value / max) * 100, 2)}%`
                                        }}
                                    ></div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {gameState.dailyData.length - chartData.length + index + 1}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="text-xs text-gray-500 mt-2 text-center">
                            最近{chartData.length}天趋势
                        </div>
                    </div>
                );
            };

            if (detailedStats.isEmpty) {
                return (
                    <div className="space-y-6">
                        <div className="card">
                            <div className="text-center py-16">
                                <div className="text-6xl mb-4">📊</div>
                                <h2 className="text-2xl font-bold text-gray-800 mb-2">数据统计</h2>
                                <p className="text-gray-600">暂无数据可供分析</p>
                                <p className="text-sm text-gray-500 mt-2">完成至少一天的训练后，这里将显示详细的数据统计和分析</p>
                            </div>
                        </div>
                    </div>
                );
            }
            return (
                <div className="space-y-6">
                    <div className="card">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                            📈 数据统计分析
                            <span className="text-sm font-normal text-gray-500">深度数据洞察</span>
                        </h2>

                        {/* 综合表现评级 */}
                        <div className={`${detailedStats.performanceGrade.bg} rounded-lg p-6 mb-6 border-2`}>
                            <div className="text-center">
                                <div className={`text-6xl font-bold ${detailedStats.performanceGrade.color} mb-2`}>
                                    {detailedStats.performanceGrade.grade}
                                </div>
                                <div className="text-lg font-semibold text-gray-800">综合表现评级</div>
                                <div className="text-sm text-gray-600 mt-2">
                                    基于晨尿合格率、体重控制、任务完成度、违规频率等综合评估
                                </div>
                            </div>
                        </div>

                        {/* 核心数据概览 */}
                        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-4 mb-6">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                                <div className="text-2xl font-bold text-blue-600">{detailedStats.totalDays}</div>
                                <div className="text-sm text-blue-800">总训练天数</div>
                                <div className="text-xs text-blue-600 mt-1">
                                    完成率: {((detailedStats.completedDays / detailedStats.totalDays) * 100).toFixed(1)}%
                                </div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                                <div className="text-2xl font-bold text-purple-600">{detailedStats.totalEdge}</div>
                                <div className="text-sm text-purple-800">总Edge次数</div>
                                <div className="text-xs text-purple-600 mt-1">
                                    日均: {detailedStats.avgEdgePerDay}次
                                </div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
                                <div className="text-2xl font-bold text-red-600">{detailedStats.totalClimax}</div>
                                <div className="text-sm text-red-800">总高潮次数</div>
                                <div className="text-xs text-red-600 mt-1">
                                    日均: {detailedStats.avgClimaxPerDay}次
                                </div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                                <div className="text-2xl font-bold text-orange-600">{detailedStats.avgC4Score}</div>
                                <div className="text-sm text-orange-800">平均C4违规分</div>
                                <div className="text-xs text-orange-600 mt-1">
                                    总计: {detailedStats.totalC4Score}分
                                </div>
                            </div>
                        </div>

                        {/* 各阶段完成率 */}
                        <div className="bg-gray-50 rounded-lg p-4 mb-6">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">🏃‍♀️ 各阶段完成率</h3>
                            <div className="grid md:grid-cols-3 gap-4">
                                <div className="bg-white rounded-lg p-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-gray-700">早间阶段</span>
                                        <span className="text-lg font-bold text-green-600">{detailedStats.morningCompletionRate}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div 
                                            className="bg-green-500 h-2 rounded-full transition-all duration-300"
                                            style={{width: `${detailedStats.morningCompletionRate}%`}}
                                        ></div>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-gray-700">白天阶段</span>
                                        <span className="text-lg font-bold text-blue-600">{detailedStats.daytimeCompletionRate}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div 
                                            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                            style={{width: `${detailedStats.daytimeCompletionRate}%`}}
                                        ></div>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-gray-700">晚间阶段</span>
                                        <span className="text-lg font-bold text-purple-600">{detailedStats.eveningCompletionRate}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div 
                                            className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                                            style={{width: `${detailedStats.eveningCompletionRate}%`}}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 趋势图表 */}
                        <div className="mb-6">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">📊 数据趋势分析</h3>
                            <div className="grid lg:grid-cols-3 gap-4">
                                <TrendChart 
                                    data={gameState.dailyData.map(day => day.bcValue || 0)}
                                    label="Edge次数趋势"
                                    color="bg-purple-500"
                                />
                                <TrendChart 
                                    data={gameState.dailyData.map(day => day.beValue || 0)}
                                    label="高潮次数趋势"
                                    color="bg-red-500"
                                />
                                <TrendChart 
                                    data={gameState.dailyData.map(day => day.c4Value || 0)}
                                    label="C4违规分趋势"
                                    color="bg-orange-500"
                                />
                            </div>
                        </div>

                        {/* 详细统计表格 */}
                        <div className="grid lg:grid-cols-2 gap-6 mb-6">
                            {/* 晨尿和体重控制统计 */}
                            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                                <h3 className="text-lg font-semibold mb-4 text-green-800">🌅 晨尿和体重控制</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-green-700">晨尿合格次数:</span>
                                        <span className="font-bold text-green-600">
                                            {detailedStats.morningUrineQualified}/{detailedStats.totalDays} ({detailedStats.morningUrineRate}%)
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-green-700">体重控制合格:</span>
                                        <span className="font-bold text-green-600">
                                            {detailedStats.weightControlQualified}/{detailedStats.totalDays} ({detailedStats.weightControlRate}%)
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-green-700">t值范围:</span>
                                        <span className="font-bold text-green-600">
                                            {detailedStats.minTValue} ~ {detailedStats.maxTValue}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-green-700">平均t值:</span>
                                        <span className="font-bold text-green-600">
                                            {detailedStats.avgTValue}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* 违规统计 */}
                            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                                <h3 className="text-lg font-semibold mb-4 text-red-800">⚠️ 违规行为统计</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-red-700">总漏尿次数:</span>
                                        <span className="font-bold text-red-600">
                                            {detailedStats.totalLeaks}次 (日均{detailedStats.avgLeaksPerDay})
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 text-sm">
                                        <div className="text-center">
                                            <div className="font-bold text-red-600">{detailedStats.totalMorningLeaks}</div>
                                            <div className="text-red-700">早间</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="font-bold text-red-600">{detailedStats.totalDaytimeLeaks}</div>
                                            <div className="text-red-700">白天</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="font-bold text-red-600">{detailedStats.totalEveningLeaks}</div>
                                            <div className="text-red-700">晚间</div>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-red-700">违规高潮总计:</span>
                                        <span className="font-bold text-red-600">
                                            {detailedStats.totalViolationClimax}次
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 运动表现统计 */}
                        <div className="bg-blue-50 rounded-lg p-4 mb-6 border border-blue-200">
                            <h3 className="text-lg font-semibold mb-4 text-blue-800">🏋️‍♀️ 运动表现统计</h3>
                            <div className="grid md:grid-cols-4 gap-4">
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-xl font-bold text-blue-600">{detailedStats.avgSitups}</div>
                                    <div className="text-sm text-blue-700">平均仰卧起坐</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-xl font-bold text-blue-600">{detailedStats.avgForwardBend}</div>
                                    <div className="text-sm text-blue-700">平均体前屈(分钟)</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-xl font-bold text-blue-600">{detailedStats.avgHighKnees}</div>
                                    <div className="text-sm text-blue-700">平均高抬腿</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-xl font-bold text-blue-600">{detailedStats.avgCrunches}</div>
                                    <div className="text-sm text-blue-700">平均卷腹</div>
                                </div>
                            </div>
                            <div className="mt-4 bg-white rounded-lg p-3">
                                <div className="flex justify-between items-center">
                                    <span className="font-medium text-blue-700">任务完成率:</span>
                                    <span className="text-lg font-bold text-blue-600">
                                        {detailedStats.taskCompletionRate}% ({detailedStats.totalTasksCompleted}/{detailedStats.totalTasksRequired})
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 长期奖励系统统计 */}
                        <div className="bg-orange-50 rounded-lg p-4 mb-6 border border-orange-200">
                            <h3 className="text-lg font-semibold mb-4 text-orange-800">🏆 长期奖励系统</h3>
                            <div className="grid md:grid-cols-3 gap-4">
                                <div className="bg-white rounded-lg p-3">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-orange-700">Cou值获得:</span>
                                        <span className="text-lg font-bold text-orange-600">
                                            {detailedStats.couDays}次
                                        </span>
                                    </div>
                                    <div className="text-sm text-orange-600">
                                        获得率: {detailedStats.couRate}%
                                    </div>
                                    <div className="text-xs text-orange-500 mt-1">
                                        (需连续4天无高潮)
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-3">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-orange-700">救济奖励解锁:</span>
                                        <span className="text-lg font-bold text-orange-600">
                                            {detailedStats.reliefRewardDays}次
                                        </span>
                                    </div>
                                    <div className="text-sm text-orange-600">
                                        实际使用: {detailedStats.reliefUsedCount}次
                                    </div>
                                    <div className="text-xs text-orange-500 mt-1">
                                        (需cou=1且连续4天edge&gt;30)
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-3">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-medium text-orange-700">挑战成功率:</span>
                                        <span className="text-lg font-bold text-orange-600">
                                            {detailedStats.challengeSuccessRate}%
                                        </span>
                                    </div>
                                    <div className="text-sm text-orange-600">
                                        成功: {detailedStats.challengeSuccesses}/{detailedStats.challengeAttempts}
                                    </div>
                                    <div className="text-xs text-orange-500 mt-1">
                                        挑战系统表现
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 骰子系统统计 */}
                        {detailedStats.diceRolls > 0 && (
                            <div className="bg-purple-50 rounded-lg p-4 mb-6 border border-purple-200">
                                <h3 className="text-lg font-semibold mb-4 text-purple-800">🎲 骰子系统统计</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-center mb-3">
                                            <span className="text-lg font-bold text-purple-600">{detailedStats.diceRolls}</span>
                                            <div className="text-sm text-purple-700">总投掷次数</div>
                                        </div>
                                    </div>
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-purple-700 mb-2">点数分布:</div>
                                        <div className="grid grid-cols-6 gap-1">
                                            {detailedStats.diceDistribution.map((count, index) => (
                                                <div key={index} className="text-center">
                                                    <div className="text-xs font-bold text-purple-600">{count}</div>
                                                    <div className="text-xs text-purple-500">{index + 1}点</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 趋势对比分析 */}
                        <div className="bg-gray-50 rounded-lg p-4">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">📈 趋势对比分析</h3>
                            <div className="grid md:grid-cols-3 gap-4">
                                <div className="bg-white rounded-lg p-4">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-orange-600">{detailedStats.recentAvgC4}</div>
                                        <div className="text-sm text-gray-700">近期平均C4分</div>
                                        <div className="text-xs text-gray-500 mt-1">
                                            vs 总体平均 {detailedStats.avgC4Score}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-4">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-purple-600">{detailedStats.recentAvgEdge}</div>
                                        <div className="text-sm text-gray-700">近期平均Edge</div>
                                        <div className="text-xs text-gray-500 mt-1">
                                            vs 总体平均 {detailedStats.avgEdgePerDay}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-lg p-4">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-red-600">{detailedStats.recentAvgClimax}</div>
                                        <div className="text-sm text-gray-700">近期平均高潮</div>
                                        <div className="text-xs text-gray-500 mt-1">
                                            vs 总体平均 {detailedStats.avgClimaxPerDay}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

export default StatisticsPhase;
