import React, { useMemo } from 'react';
import { useGameContext } from '../context/GameContext';

const HistoryPhase = () => {
            const { gameState } = useGameContext();
            
            // 计算历史统计
            const historyStats = useMemo(() => {
                const totalDays = gameState.dailyData.length;
                const completedDays = gameState.dailyData.filter(day => day.eveningCompleted).length;
                const totalEdge = gameState.dailyData.reduce((sum, day) => sum + (day.bcValue || 0), 0);
                const totalClimax = gameState.dailyData.reduce((sum, day) => sum + (day.beValue || 0), 0);
                const reliefUsedCount = gameState.reliefHistory.filter(record => record.used).length;
                
                return {
                    totalDays,
                    completedDays,
                    completionRate: totalDays > 0 ? (completedDays / totalDays * 100).toFixed(1) : 0,
                    totalEdge,
                    totalClimax,
                    reliefUsedCount,
                    avgEdgePerDay: totalDays > 0 ? (totalEdge / totalDays).toFixed(1) : 0,
                    avgClimaxPerDay: totalDays > 0 ? (totalClimax / totalDays).toFixed(1) : 0
                };
            }, [gameState.dailyData, gameState.reliefHistory]);

            return (
                <div className="space-y-6">
                    <div className="card">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                            📊 历史记录
                            <span className="text-sm font-normal text-gray-500">游戏数据回顾</span>
                        </h2>

                        {/* 总体统计 */}
                        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">📈 总体统计</h3>
                            <div className="grid md:grid-cols-4 gap-4">
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-2xl font-bold text-blue-600">{historyStats.totalDays}</div>
                                    <div className="text-sm text-gray-600">总天数</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-2xl font-bold text-green-600">{historyStats.completedDays}</div>
                                    <div className="text-sm text-gray-600">完成天数</div>
                                    <div className="text-xs text-green-500">{historyStats.completionRate}%</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-2xl font-bold text-purple-600">{historyStats.totalEdge}</div>
                                    <div className="text-sm text-gray-600">总Edge次数</div>
                                    <div className="text-xs text-purple-500">日均{historyStats.avgEdgePerDay}次</div>
                                </div>
                                <div className="bg-white rounded-lg p-3 text-center">
                                    <div className="text-2xl font-bold text-red-600">{historyStats.totalClimax}</div>
                                    <div className="text-sm text-gray-600">总高潮次数</div>
                                    <div className="text-xs text-red-500">日均{historyStats.avgClimaxPerDay}次</div>
                                </div>
                            </div>
                        </div>

                        {/* 特殊救济奖励历史 */}
                        <div className="bg-orange-50 rounded-lg p-4 mb-6">
                            <h3 className="text-lg font-semibold mb-4 text-orange-800 flex items-center gap-2">
                                🎁 特殊救济奖励使用历史
                                <span className="text-sm bg-orange-200 text-orange-700 px-2 py-1 rounded-full">
                                    总计使用 {historyStats.reliefUsedCount} 次
                                </span>
                            </h3>
                            
                            {gameState.reliefHistory.length > 0 ? (
                                <div className="space-y-3">
                                    {gameState.reliefHistory.map((record, index) => (
                                        <div key={index} className="bg-white rounded-lg p-3 border border-orange-200">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="font-medium text-orange-800">
                                                    第 {record.day} 天 {record.used ? '✅ 已使用' : '⏳ 未使用'}
                                                </div>
                                                <div className="text-sm text-gray-500">
                                                    {record.date ? new Date(record.date).toLocaleDateString() : '—'}
                                                </div>
                                            </div>
                                            
                                            <div className="grid md:grid-cols-3 gap-3 text-sm">
                                                <div>
                                                    <span className="text-gray-600">要求饮水:</span>
                                                    <span className="font-medium text-orange-600 ml-1">
                                                        {record.requiredAmount.toFixed(2)}L
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-600">实际饮水:</span>
                                                    <span className="font-medium text-blue-600 ml-1">
                                                        {record.drinkAmount.toFixed(2)}L
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-600">完成度:</span>
                                                    <span className={`font-medium ml-1 ${
                                                        record.drinkAmount >= record.requiredAmount 
                                                            ? 'text-green-600' 
                                                            : 'text-red-600'
                                                    }`}>
                                                        {((record.drinkAmount / record.requiredAmount) * 100).toFixed(1)}%
                                                    </span>
                                                </div>
                                            </div>
                                            
                                            {record.used && record.usedAt && (
                                                <div className="mt-2 text-xs text-green-600">
                                                    ✨ 使用时间: {new Date(record.usedAt).toLocaleString()}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-gray-500">
                                    <div className="text-4xl mb-2">🎁</div>
                                    <div>暂无救济奖励使用记录</div>
                                    <div className="text-sm mt-1">需要连续4天edge超过30次且cou=1来解锁</div>
                                </div>
                            )}
                        </div>

                        {/* 每日数据历史 */}
                        <div className="bg-gray-50 rounded-lg p-4">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">📅 每日数据历史</h3>
                            
                            {gameState.dailyData.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="bg-gray-200 text-gray-700">
                                                <th className="p-2 text-left">天数</th>
                                                <th className="p-2 text-center">早间</th>
                                                <th className="p-2 text-center">白天</th>
                                                <th className="p-2 text-center">晚间</th>
                                                <th className="p-2 text-center">Edge</th>
                                                <th className="p-2 text-center">高潮</th>
                                                <th className="p-2 text-center">C4值</th>
                                                <th className="p-2 text-center">Cou</th>
                                                <th className="p-2 text-center">救济</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {gameState.dailyData.map((day, index) => {
                                                const reliefRecord = gameState.reliefHistory.find(r => r.day === day.day);
                                                return (
                                                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-100">
                                                        <td className="p-2 font-medium">第{day.day}天</td>
                                                        <td className="p-2 text-center">
                                                            {day.morningCompleted ? '✅' : '❌'}
                                                        </td>
                                                        <td className="p-2 text-center">
                                                            {day.daytimeCompleted ? '✅' : '❌'}
                                                        </td>
                                                        <td className="p-2 text-center">
                                                            {day.eveningCompleted ? '✅' : '❌'}
                                                        </td>
                                                        <td className="p-2 text-center text-purple-600">
                                                            {day.bcValue || 0}
                                                        </td>
                                                        <td className="p-2 text-center text-red-600">
                                                            {day.beValue || 0}
                                                        </td>
                                                        <td className="p-2 text-center text-orange-600">
                                                            {day.c4Value || 0}
                                                        </td>
                                                        <td className="p-2 text-center">
                                                            {day.bgValue === 1 ? '🏅' : '❌'}
                                                        </td>
                                                        <td className="p-2 text-center">
                                                            {reliefRecord?.used ? '🎁' : day.bhValue === 1 ? '🔓' : '🔒'}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-8 text-gray-500">
                                    <div className="text-4xl mb-2">📊</div>
                                    <div>暂无历史数据</div>
                                    <div className="text-sm mt-1">开始您的第一天训练吧！</div>
                                </div>
                            )}
                        </div>

                        {/* 数据说明 */}
                        <div className="bg-blue-50 rounded-lg p-4 mt-6">
                            <h4 className="font-semibold text-blue-800 mb-2">📋 图例说明</h4>
                            <div className="grid md:grid-cols-2 gap-4 text-sm text-blue-700">
                                <div className="space-y-1">
                                    <div>• ✅ = 已完成 | ❌ = 未完成</div>
                                    <div>• 🏅 = Cou值=1 (连续4天无高潮)</div>
                                    <div>• 🔓 = 救济奖励已解锁</div>
                                </div>
                                <div className="space-y-1">
                                    <div>• 🎁 = 救济奖励已使用</div>
                                    <div>• 🔒 = 救济奖励未解锁</div>
                                    <div>• C4值 = 累积违规分数</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

export default HistoryPhase;
