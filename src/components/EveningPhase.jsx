import React, { useEffect, useMemo, useState } from 'react';
import { useGameContext } from '../context/GameContext';
import StableInput from './StableInput';
import SpecialReliefRewardSystem from './SpecialReliefRewardSystem';

const EveningPhase = () => {
            const { gameState, updateGameState, updateCurrentDayData, Utils } = useGameContext();
            
            // 获取当前天数据 - 修复数组索引问题
            const currentDayData = useMemo(() => {
                // 方法1：按day字段查找
                const dayDataByField = gameState.dailyData.find(day => day.day === gameState.currentDay) || {};
                // 方法2：按数组索引查找 (day=2对应索引1)
                const dayDataByIndex = gameState.dailyData[gameState.currentDay - 1] || {};
                
                // 优先使用包含c4Value的数据
                const finalData = dayDataByIndex.c4Value !== undefined ? dayDataByIndex : dayDataByField;
                return finalData;
            }, [gameState.dailyData, gameState.currentDay]);

            // 晚间阶段状态 - 按照7个严格阶段设计
            const [eveningData, setEveningData] = useState({
                // 阶段1: 排空膀胱 + 初始饮水 (移除toiletWeightDecimal)
                stage1: {
                    bladderEmptied: currentDayData.stage1?.bladderEmptied || false,
                    initialDrinkAmount: currentDayData.stage1?.initialDrinkAmount || 0, // AC列计算：膀胱容量*0.5
                    initialDrinkCompleted: currentDayData.stage1?.initialDrinkCompleted || false,
                    waitingCompleted: currentDayData.stage1?.waitingCompleted || false, // 30分钟等待
                    stage1Completed: currentDayData.stage1?.stage1Completed || false
                },
                
                // 阶段2: 压腹测试 + 条件饮水
                stage2: {
                    pressTestResult: currentDayData.stage2?.pressTestResult || '', // 'hard' 或 'easy'
                    conditionalDrinkAmount: currentDayData.stage2?.conditionalDrinkAmount || 0, // 200ml或AD列计算
                    conditionalDrinkCompleted: currentDayData.stage2?.conditionalDrinkCompleted || false,
                    waitingCompleted: currentDayData.stage2?.waitingCompleted || false, // 20分钟或5分钟
                    stage2Completed: currentDayData.stage2?.stage2Completed || false
                },
                
                // 阶段3: 热身运动
                stage3: {
                    joggingCompleted: currentDayData.stage3?.joggingCompleted || false, // 慢跑400m
                    stretchingCompleted: currentDayData.stage3?.stretchingCompleted || false, // 拉伸运动
                    stage3Completed: currentDayData.stage3?.stage3Completed || false
                },
                
                // 阶段4: 运动环节 (合并AE-AH列运动 + AI列任务选择)
                stage4: {
                    // 主要运动任务 (每项间隔≥3分钟)
                    situps: { required: 0, completed: 0 }, // AE列：40+20*AB2
                    forwardBend: { required: 0, completed: 0 }, // AF列：5+AB2*2 (分钟)
                    highKnees: { required: 0, completed: 0 }, // AG列：15+10*AB2
                    crunches: { required: 0, completed: 0 }, // AH列：AG2+5
                    exerciseIntervals: currentDayData.stage4?.exerciseIntervals || [], // 运动间隔记录
                    
                    // 任务选择系统 (每3个任务间隔≥5分钟)
                    totalTasksRequired: 0, // AI列：X2*2 (d1值*2)
                    tasksCompleted: currentDayData.stage4?.tasksCompleted || [], // 合并原stage5的任务
                    taskIntervals: currentDayData.stage4?.taskIntervals || [], // 任务间隔记录
                    finalCompletedTasks: currentDayData.stage4?.finalCompletedTasks || 0, // AK列：最终完成任务数（手动输入）
                    
                    stage4Completed: currentDayData.stage4?.stage4Completed || false
                },
                
                // 阶段5: 休息环节 (新增)
                stage5: {
                    abdominalPressCount: currentDayData.stage5?.abdominalPressCount || 0, // AO列：按压小腹次数
                    toiletWeightDecimal: currentDayData.stage5?.toiletWeightDecimal || '', // AP列：体重小数点后一位
                    stage5Completed: currentDayData.stage5?.stage5Completed || false
                },
                
                // 阶段6: 排尿环节 (新增)
                stage6: {
                    urineStartTime: currentDayData.stage6?.urineStartTime || '',
                    urineEndTime: currentDayData.stage6?.urineEndTime || '',
                    totalUrineTime: currentDayData.stage6?.totalUrineTime || 0, // AQ列：排尿总时间
                    urinePauseTime: currentDayData.stage6?.urinePauseTime || 0, // AS列：排尿停顿时间
                    pauseIntervals: currentDayData.stage6?.pauseIntervals || [], // 停顿记录
                    stage6Completed: currentDayData.stage6?.stage6Completed || false
                },
                
                // 阶段7: 视频观看环节 (新增)
                stage7: {
                    currentWeight: currentDayData.stage7?.currentWeight || '', // 0.4kg倍数体重
                    videoStartTime: currentDayData.stage7?.videoStartTime || '',
                    videoSessions: currentDayData.stage7?.videoSessions || [], // 30分钟间隔记录
                    extraUrineCount: currentDayData.stage7?.extraUrineCount || 0, // AX列：换取5秒排尿次数
                    videoCompleted: currentDayData.stage7?.videoCompleted || false, // 1.5小时完成
                    challengeLevel: currentDayData.stage7?.challengeLevel || '', // AZ列：选择挑战项目1-7
                    challengeSuccess: currentDayData.stage7?.challengeSuccess ?? null, // BA列：挑战是否成功1成功0失败
                    diceRoll: currentDayData.stage7?.diceRoll || '', // AW列：骰子投掷结果1-6
                    stage7Completed: currentDayData.stage7?.stage7Completed || false
                },
                
                // 违规记录
                eveningLeakCount: currentDayData.eveningLeakCount || 0,
                eveningClimaxCount: currentDayData.eveningClimaxCount || 0,

                // 长期统计记录（自动计算）
                todayEdgeCount: Utils.calculateTodayEdgeCount(currentDayData), // BC列：今日edge次数（自动统计）
                todayClimaxCount: Utils.calculateTodayClimaxCount(currentDayData) // BE列：今日高潮次数（自动统计）
            });

            // 动态获取或计算c4Value - 分离出来确保正确触发更新
            const getC4Value = useMemo(() => {
                let c4Value = currentDayData.c4Value;
                if (c4Value === undefined || c4Value === null) {
                    const c3Value = currentDayData.c3Value || 0;
                    const daytimeLeakCount = currentDayData.daytimeLeakCount || 0;
                    const daytimeClimaxCount = currentDayData.daytimeClimaxCount || 0;
                    c4Value = Utils.calculateC4Value(c3Value, daytimeLeakCount, daytimeClimaxCount);
                    
                    // 自动保存计算出的c4Value到localStorage（延迟执行避免循环）
                    if (c4Value !== 0) {
                        setTimeout(() => {
                            updateCurrentDayData({ c4Value: c4Value });
                        }, 100);
                    }
                } else {
                    c4Value = c4Value || 0;
                }
                return c4Value;
            }, [currentDayData.c4Value, currentDayData.c3Value, currentDayData.daytimeLeakCount, currentDayData.daytimeClimaxCount]);

            // 计算晚间阶段的各项要求（基于公式文件）
            const eveningRequirements = useMemo(() => {
                // 获取需要的计算数据
                const bladderCapacity = gameState.userProfile.bladderCapacity; // B列
                const c4Value = getC4Value; // 使用分离的c4Value计算
                const d1Value = currentDayData.d1Value || 0; // X列：白天阶段的d1值
                const e1Value = currentDayData.e1Value || 0; // Y列：白天阶段的e1值
                

                
                return {
                    // AC列 - 晚间1步饮水：B2*0.5
                    initialDrinkAmount: bladderCapacity * 0.5,
                    
                    // AD列 - 晚间2步饮水：0.3*Y2
                    conditionalDrinkAmount: 0.3 * e1Value,
                    
                    // AE列 - 仰卧起坐：40+20*AB2
                    situpsRequired: 40 + 20 * c4Value,
                    
                    // AF列 - 坐位体前屈(分钟)：5+AB2*2
                    forwardBendRequired: 5 + c4Value * 2,
                    
                    // AG列 - 左右高抬腿：15+10*AB2
                    highKneesRequired: 15 + 10 * c4Value,
                    
                    // AH列 - 卷腹：AG2+5
                    crunchesRequired: (15 + 10 * c4Value) + 5,
                    
                    // AI列 - 需完成任务数：X2*2
                    totalTasksRequired: d1Value * 2
                };
            }, [gameState.userProfile.bladderCapacity, getC4Value, currentDayData.d1Value, currentDayData.e1Value, currentDayData.daytimeCompleted]);

            // 同步保存的数据到本地状态并更新计算值
            useEffect(() => {
                setEveningData(prev => ({
                    ...prev,
                    stage1: {
                        ...prev.stage1,
                        initialDrinkAmount: eveningRequirements.initialDrinkAmount,
                        ...(currentDayData.stage1 || {})
                    },
                    stage2: {
                        ...prev.stage2,
                        conditionalDrinkAmount: eveningRequirements.conditionalDrinkAmount,
                        ...(currentDayData.stage2 || {})
                    },
                    stage3: {
                        ...prev.stage3,
                        ...(currentDayData.stage3 || {})
                    },
                    stage4: {
                        // 运动任务部分 (原阶段4)
                        situps: { 
                            required: eveningRequirements.situpsRequired, 
                            completed: currentDayData.stage4?.situps?.completed || 0 
                        },
                        forwardBend: { 
                            required: eveningRequirements.forwardBendRequired, 
                            completed: currentDayData.stage4?.forwardBend?.completed || 0 
                        },
                        highKnees: { 
                            required: eveningRequirements.highKneesRequired, 
                            completed: currentDayData.stage4?.highKnees?.completed || 0 
                        },
                        crunches: { 
                            required: eveningRequirements.crunchesRequired, 
                            completed: currentDayData.stage4?.crunches?.completed || 0 
                        },
                        exerciseIntervals: currentDayData.stage4?.exerciseIntervals || [],
                        
                        // 任务选择部分 (原阶段5)
                        totalTasksRequired: eveningRequirements.totalTasksRequired,
                        tasksCompleted: currentDayData.stage4?.tasksCompleted || currentDayData.stage5?.tasksCompleted || [], // 兼容旧数据
                        taskIntervals: currentDayData.stage4?.taskIntervals || [],
                        finalCompletedTasks: currentDayData.stage4?.finalCompletedTasks || 0, // AK列：最终完成任务数
                        
                        stage4Completed: currentDayData.stage4?.stage4Completed || false
                    },
                    stage5: {
                        ...prev.stage5,
                        ...(currentDayData.stage5 || {})
                    },
                    stage6: {
                        ...prev.stage6,
                        ...(currentDayData.stage6 || {})
                    },
                    stage7: {
                        ...prev.stage7,
                        ...(currentDayData.stage7 || {})
                    },
                    eveningLeakCount: currentDayData.eveningLeakCount || 0,
                    eveningClimaxCount: currentDayData.eveningClimaxCount || 0
                }));
            }, [currentDayData, eveningRequirements]);

            // 强制刷新：当白天阶段完成时，强制重新计算晚间要求
            useEffect(() => {
                if (currentDayData.daytimeCompleted && currentDayData.c4Value) {
                    // 强制重新计算 - 触发 eveningRequirements 的 useMemo
                }
            }, [currentDayData.daytimeCompleted, currentDayData.c4Value]);

            // 任务选择系统配置（阶段4）
            const taskOptions = [
                { id: 'a', name: '踮起脚尖高抬腿20s', duration: 20, unit: '秒' },
                { id: 'b', name: '卷腹10次', duration: 10, unit: '次' },
                { id: 'c', name: '扎马步30s', duration: 30, unit: '秒' },
                { id: 'd', name: '仰卧起坐20个', duration: 20, unit: '个' },
                { id: 'e', name: '慢跑200m', duration: 200, unit: '米' }
            ];

            // 计算晚间统计
            const eveningStats = useMemo(() => {
                // 计算各阶段完成度
                const stage1Progress = eveningData.stage1.stage1Completed ? '✅' : '⏳';
                const stage2Progress = eveningData.stage2.stage2Completed ? '✅' : '⏳';
                const stage3Progress = eveningData.stage3.stage3Completed ? '✅' : '⏳';
                const stage4Progress = eveningData.stage4.stage4Completed ? '✅' : '⏳';
                const stage5Progress = eveningData.stage5.stage5Completed ? '✅' : '⏳';
                const stage6Progress = eveningData.stage6.stage6Completed ? '✅' : '⏳';
                const stage7Progress = eveningData.stage7.stage7Completed ? '✅' : '⏳';
                
                // 计算阶段4的运动完成度
                const exerciseCompletionRate = eveningData.stage4.situps.required > 0 ? 
                    ((eveningData.stage4.situps.completed / eveningData.stage4.situps.required) * 100).toFixed(1) : 0;
                
                // 计算阶段4的任务完成度
                const taskCompletionRate = eveningData.stage4.totalTasksRequired > 0 ?
                    ((eveningData.stage4.tasksCompleted.length / eveningData.stage4.totalTasksRequired) * 100).toFixed(1) : 0;
                
                // c6值计算 - 使用正确的任务完成度公式 (AN列)
                const d2Value = Utils.calculateD2Value(
                    eveningData.stage4.totalTasksRequired,
                    eveningData.stage4.finalCompletedTasks
                ); // AL列：(AI列 - AK列) / 2
                
                const c5Value = Utils.calculateC5Value(
                    eveningData.stage4.forwardBend.completed
                ); // AM列：(坐位体前屈分钟 - 5) / 2
                
                const c6Value = Utils.calculateC6ValueCorrect(d2Value, c5Value); // AN列：ROUNDUP(d2/3, 0) + c5
                
                // d6值计算 (AY列)
                const d6Value = Utils.calculateD6Value(eveningData.stage7.extraUrineCount); // AY列：AX列 × 2
                
                // d值计算 (AJ列) - 需要前一天的d6值
                const previousDayData = gameState.dailyData.find(d => d.day === gameState.currentDay - 1)
                    || gameState.dailyData[gameState.currentDay - 2]
                    || {};
                const previousD6Value = previousDayData.ayValue || 0;
                const dValue = Utils.calculateDValue(gameState.currentDay, previousD6Value); // AJ列：第一天为0，之后为前一天AY值
                
                // AU列计算：每30分钟排尿时间
                const every30MinUrineTime = Utils.calculateEvery30MinUrineTime(c6Value); // AU列：7+IF(6-c6>0,10-c6,0)
                
                // BB列计算：c+值
                const cPlusValue = Utils.calculateCPlusValue(
                    parseInt(eveningData.stage7.challengeLevel) || 0, 
                    eveningData.stage7.challengeSuccess
                ); // BB列：(1+AZ-0.5)×BA
                
                // AV列计算：表现判断（基于综合表现）
                const performanceRating = Utils.calculatePerformanceRating(
                    currentDayData, // 包含早间数据
                    currentDayData, // 包含白天数据
                    eveningData    // 晚间数据
                ); // AV列：0差1好

                // 长期统计计算 (BC-BH列) - 需要包含当前输入的数据
                const totalEdgeCount = Utils.calculateTotalEdgeCount(gameState.dailyData, gameState.currentDay - 1); // 之前天数的BD列
                const totalClimaxCount = Utils.calculateTotalClimaxCount(gameState.dailyData, gameState.currentDay - 1); // 之前天数的BF列
                
                // 创建包含当前输入数据的临时日常数据用于计算cou和救济奖励
                const tempCurrentDayData = {
                    ...currentDayData,
                    day: currentDayData.day || gameState.currentDay,
                    // 加入当前晚间阶段的新数据用于自动统计
                    avValue: performanceRating,
                    awValue: eveningData.stage7.diceRoll,
                    // 加入当前填写的违规数据（关键修复）
                    eveningLeakCount: eveningData.eveningLeakCount,
                    eveningClimaxCount: eveningData.eveningClimaxCount
                };

                const tempDailyData = [...gameState.dailyData];
                const currentDayIndex = tempDailyData.findIndex(d => d.day === gameState.currentDay);
                if (currentDayIndex >= 0) {
                    tempDailyData[currentDayIndex] = tempCurrentDayData;
                } else {
                    tempDailyData.push(tempCurrentDayData);
                }
                
                const couValue = Utils.calculateCouValue(tempDailyData, gameState.currentDay); // BG列：cou值
                const specialReliefReward = Utils.calculateSpecialReliefReward(tempDailyData, gameState.currentDay, couValue); // BH列：特殊救济奖励
                const reliefDrinkAmount = Utils.calculateReliefDrinkAmount(gameState.userProfile.bladderCapacity); // BK列：救济饮水量
                
                return {
                    stage1Progress,
                    stage2Progress,
                    stage3Progress,
                    stage4Progress,
                    stage5Progress,
                    stage6Progress,
                    stage7Progress,
                    exerciseCompletionRate,
                    taskCompletionRate,
                    d2Value,  // AL列：任务未完成惩罚值
                    c5Value,  // AM列：体前屈奖励值
                    c6Value,  // AN列：最终c6值（影响排尿）
                    d6Value,  // AY列：换取5秒排尿影响值
                    dValue,   // AJ列：递增的d值
                    every30MinUrineTime,  // AU列：每30分钟排尿时间
                    cPlusValue,  // BB列：c+值（挑战奖励）
                    performanceRating,  // AV列：表现判断（0差1好）
                    diceRoll: parseInt(eveningData.stage7.diceRoll) || 0,  // AW列：骰子结果
                    // 长期统计值（自动计算）
                    todayEdgeCount: Utils.calculateTodayEdgeCount(tempCurrentDayData),  // BC列：今日edge次数（自动统计）
                    todayClimaxCount: Utils.calculateTodayClimaxCount(tempCurrentDayData),  // BE列：今日高潮次数（自动统计）
                    totalEdgeCount: Utils.calculateTotalEdgeCount(tempDailyData, gameState.currentDay),  // BD列：总edge次数
                    totalClimaxCount: Utils.calculateTotalClimaxCount(tempDailyData, gameState.currentDay),  // BF列：总高潮次数
                    couValue,  // BG列：cou值
                    specialReliefReward,  // BH列：特殊救济奖励
                    reliefDrinkAmount  // BK列：救济饮水量
                };
            }, [eveningData, currentDayData, Utils]);

            // 更新阶段数据的统一函数
            const updateStageData = (stageNumber, updates) => {
                setEveningData(prev => ({
                    ...prev,
                    [`stage${stageNumber}`]: {
                        ...prev[`stage${stageNumber}`],
                        ...updates
                    }
                }));
            };

            // 更新阶段4的运动完成数据
            const updateExerciseProgress = (exercise, completed) => {
                setEveningData(prev => ({
                    ...prev,
                    stage4: {
                        ...prev.stage4,
                        [exercise]: {
                            ...prev.stage4[exercise],
                            completed
                        }
                    }
                }));
            };

            // 添加任务完成记录（阶段4）
            const addTaskCompletion = (taskId) => {
                const newTask = {
                    id: Date.now(),
                    taskId,
                    taskName: taskOptions.find(t => t.id === taskId)?.name || '',
                    completedAt: new Date().toLocaleTimeString('zh-CN')
                };
                
                setEveningData(prev => ({
                    ...prev,
                    stage4: {
                        ...prev.stage4,
                        tasksCompleted: [...prev.stage4.tasksCompleted, newTask]
                    }
                }));
                
                alert(`✅ 任务完成：${newTask.taskName}\n完成时间：${newTask.completedAt}`);
            };

            // 随机掷骰子（1-6）
            const rollDiceRandomly = () => {
                const roll = Math.floor(Math.random() * 6) + 1;
                updateStageData(7, { diceRoll: roll.toString() });
            };
            // 保存晚间阶段数据
            const saveEveningData = () => {
                const eveningResults = {
                    // 各阶段数据
                    stage1: eveningData.stage1,
                    stage2: eveningData.stage2,
                    stage3: eveningData.stage3,
                    stage4: eveningData.stage4,
                    stage5: eveningData.stage5,
                    stage6: eveningData.stage6,
                    stage7: eveningData.stage7,
                    
                    // 违规数据
                    eveningLeakCount: eveningData.eveningLeakCount,
                    eveningClimaxCount: eveningData.eveningClimaxCount,
                    
                    // 计算结果 (AI-AX列)
                    aiValue: eveningData.stage4.totalTasksRequired,  // AI列：需完成任务数
                    akValue: eveningData.stage4.finalCompletedTasks,  // AK列：最终完成任务数
                    alValue: eveningStats.d2Value,  // AL列：d2值
                    amValue: eveningStats.c5Value,  // AM列：c5值  
                    anValue: eveningStats.c6Value,  // AN列：c6值
                    aoValue: Utils.calculateAbdominalPressCount(eveningStats.c6Value),  // AO列：按压小腹次数
                    apValue: eveningData.stage5.toiletWeightDecimal,  // AP列：体重小数点
                    aqValue: eveningData.stage5.toiletWeightDecimal ? Utils.calculateUrineTime(
                        parseInt(eveningData.stage5.toiletWeightDecimal),
                        Utils.calculateEValue(gameState.userProfile.bladderCapacity),
                        Utils.calculateAbdominalPressCount(eveningStats.c6Value)
                    ) : 0,  // AQ列：排尿总时间
                    asValue: Utils.calculateUrinePauseTime(eveningStats.c6Value),  // AS列：停顿时间
                    auValue: eveningStats.every30MinUrineTime,  // AU列：每30分钟排尿时间
                    axValue: eveningData.stage7.extraUrineCount,  // AX列：换取5秒排尿次数
                    ayValue: eveningStats.d6Value,  // AY列：d6值（AX列×2）
                    azValue: parseInt(eveningData.stage7.challengeLevel) || 0,  // AZ列：挑战等级1-7
                    baValue: eveningData.stage7.challengeSuccess !== null ? eveningData.stage7.challengeSuccess : 0,  // BA列：挑战成功1失败0
                    bbValue: eveningStats.cPlusValue,  // BB列：c+值((1+AZ-0.5)×BA)
                    
                                    // 计算AV列：距离掷骰子差值 IF(AN2-1-BB2<0,0,IF(AN2-1-BB2=0,1,AN2-1-BB2))
                avValue: Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue),  // AV列：距离掷骰子差值
                awValue: Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData),  // AW列：是否能掷骰子(0不能，1可以)
                diceRollResult: Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) === 1 ? parseInt(eveningData.stage7.diceRoll) || 0 : 0,  // 骰子投掷结果1-6（只有awValue=1时有效）
                    
                    // 计算下一天的c1值（L列 = 当天AV列）
                    c1Value: Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue),  // 下一天的L列值
                    bcValue: eveningStats.todayEdgeCount,  // BC列：今日edge次数（自动计算）
                                    bdValue: eveningStats.totalEdgeCount,  // BD列：总edge次数（自动计算）
                beValue: eveningStats.todayClimaxCount,  // BE列：今日高潮次数（自动计算）
                    bfValue: eveningStats.totalClimaxCount,  // BF列：总高潮次数（自动计算）
                    bgValue: eveningStats.couValue,  // BG列：cou值
                    bhValue: eveningStats.specialReliefReward,  // BH列：特殊救济奖励
                    bkValue: eveningStats.reliefDrinkAmount,  // BK列：救济饮水量
                    ajValue: eveningStats.dValue,   // AJ列：d值（第一天为0，之后为前一天AY值）
                    c6Value: eveningStats.c6Value,  // 保持兼容性
                    
                    // 晚间阶段完成标记
                    eveningCompleted: true
                };
                
                updateCurrentDayData(eveningResults);
                
                // 计算任务完成对排尿的影响
                const taskImpact = eveningData.stage4.totalTasksRequired - eveningData.stage4.finalCompletedTasks;
                const impactMessage = taskImpact > 0 
                    ? `\n⚠️ 任务完成影响：\n• 未完成${taskImpact}个任务，d2值: ${eveningStats.d2Value.toFixed(1)}\n• c6值: ${eveningStats.c6Value}，将增加排尿难度\n• 按压小腹: ${Utils.calculateAbdominalPressCount(eveningStats.c6Value)}次\n• 排尿停顿: 每5秒停${Utils.calculateUrinePauseTime(eveningStats.c6Value)}秒`
                    : `\n✅ 任务完成良好：c6值为${eveningStats.c6Value}`;
                
                // 挑战系统影响
                const challengeMessage = eveningData.stage7.challengeLevel 
                    ? `\n🏆 挑战奖励：\n• 挑战等级: ${eveningData.stage7.challengeLevel}\n• 挑战结果: ${eveningData.stage7.challengeSuccess === 1 ? '成功' : eveningData.stage7.challengeSuccess === 0 ? '失败' : '未完成'}\n• 奖励值: ${eveningStats.cPlusValue}分`
                    : `\n🏆 挑战记录：未选择挑战项目`;
                
                // 骰子系统影响
                const diceMessage = `\n🎲 骰子系统：\n• 表现判断: ${eveningStats.performanceRating === 1 ? '良好' : '不佳'}\n• 骰子结果: ${eveningData.stage7.diceRoll ? `🎲 ${eveningData.stage7.diceRoll}` : '未投掷'}\n• 行动要求: ${eveningData.stage7.diceRoll ? Utils.getDiceResultDescription(parseInt(eveningData.stage7.diceRoll)) : '无奖励'}`;
                
                // 长期统计影响
                const longTermMessage = `\n📊 长期统计（自动计算）：\n• 今日Edge: ${eveningStats.todayEdgeCount}次 🎲\n• 累计Edge: ${eveningStats.totalEdgeCount}次\n• 今日高潮: ${eveningStats.todayClimaxCount}次 🔍\n• 累计高潮: ${eveningStats.totalClimaxCount}次\n• Cou值: ${eveningStats.couValue}\n• 救济奖励: ${eveningStats.specialReliefReward === 1 ? `🎁 已解锁！救济饮水${eveningStats.reliefDrinkAmount.toFixed(2)}L` : '未解锁'}`;
                
                alert(`✅ 晚间阶段数据已保存！\n\n📊 完成统计：\n• 阶段1: ${eveningStats.stage1Progress}\n• 阶段2: ${eveningStats.stage2Progress}\n• 阶段3: ${eveningStats.stage3Progress}\n• 阶段4: ${eveningStats.stage4Progress}\n• 阶段5: ${eveningStats.stage5Progress}\n• 阶段6: ${eveningStats.stage6Progress}\n• 阶段7: ${eveningStats.stage7Progress}${impactMessage}${challengeMessage}${diceMessage}${longTermMessage}\n\n🎯 今日训练完成！`);
            };

            return (
                <div className="space-y-6">
                    <div className="card">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                            🌙 晚间阶段 - 严格7阶段训练
                            <span className="text-sm font-normal text-gray-500">第 {gameState.currentDay} 天</span>
                            {currentDayData.eveningCompleted && (
                                <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                                    ✅ 已完成
                                </span>
                            )}
                        </h2>

                        {/* 依赖数据检查 */}
                        {(!currentDayData.c4Value && !currentDayData.d1Value) && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                                <div className="flex items-center gap-2 text-yellow-800">
                                    <span className="text-lg">⚠️</span>
                                    <div>
                                        <div className="font-semibold">数据依赖提醒</div>
                                        <div className="text-sm text-yellow-700">
                                            晚间阶段需要白天阶段的基础记录（喝水、排尿、违规）来计算运动与排尿要求。
                                            请先完成白天阶段训练。
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 计算要求展示 */}
                        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
                            <h3 className="text-lg font-semibold mb-3 text-gray-800">📊 晚间阶段计算要求</h3>
                            <div className="grid md:grid-cols-2 gap-4 text-sm">
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-blue-700 mb-2">💧 饮水要求</div>
                                    <div>初始饮水: {eveningRequirements.initialDrinkAmount.toFixed(1)}L（膀胱容量×0.5）</div>
                                    <div>条件饮水: {eveningRequirements.conditionalDrinkAmount.toFixed(1)}L（根据白天记录计算）</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-green-700 mb-2">🏃‍♀️ 运动要求</div>
                                    <div>仰卧起坐: {eveningRequirements.situpsRequired}个</div>
                                    <div>体前屈: {eveningRequirements.forwardBendRequired}分钟</div>
                                    <div>高抬腿: {eveningRequirements.highKneesRequired}次</div>
                                    <div>卷腹: {eveningRequirements.crunchesRequired}个</div>
                                    <div>任务数: {eveningRequirements.totalTasksRequired}项</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-purple-700 mb-2">📊 排尿控制系统</div>
                                    <div>按压小腹: {Utils.calculateAbdominalPressCount(eveningStats.c6Value)}次</div>
                                    <div>排尿停顿: 每5秒停{Utils.calculateUrinePauseTime(eveningStats.c6Value)}秒</div>
                                    <div>30分钟排尿: {eveningStats.every30MinUrineTime}秒</div>
                                    <div className="text-xs text-purple-600 mt-1">💡 基于c6值自动计算</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-amber-700 mb-2">🏆 挑战奖励系统</div>
                                    <div>挑战等级: {eveningData.stage7.challengeLevel || '未选择'}</div>
                                    <div>挑战结果: {eveningData.stage7.challengeSuccess === 1 ? '成功' : eveningData.stage7.challengeSuccess === 0 ? '失败' : '未完成'}</div>
                                    <div>奖励值: {eveningStats.cPlusValue} 分</div>
                                    <div className="text-xs text-amber-600 mt-1">💡 按挑战等级与结果计算</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-indigo-700 mb-2">🎲 骰子奖励系统</div>
                                    <div>表现判断: {eveningStats.performanceRating === 1 ? '良好' : '不佳'}</div>
                                    <div>骰子结果: {eveningData.stage7.diceRoll ? `🎲 ${eveningData.stage7.diceRoll}` : '未投掷'}</div>
                                    <div>行动要求: {eveningData.stage7.diceRoll ? Utils.getDiceResultDescription(parseInt(eveningData.stage7.diceRoll)) : '无'}</div>
                                    <div className="text-xs text-indigo-600 mt-1">💡 满足条件且白天记录完整才能使用骰子系统</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="font-medium text-teal-700 mb-2">📊 长期统计系统</div>
                                    <div>今日Edge: {eveningStats.todayEdgeCount}次 🎲</div>
                                    <div>累计Edge: {eveningStats.totalEdgeCount}次</div>
                                    <div>今日高潮: {eveningStats.todayClimaxCount}次 🔍</div>
                                    <div>累计高潮: {eveningStats.totalClimaxCount}次</div>
                                    <div>Cou值: {eveningStats.couValue}</div>
                                    <div>救济奖励: {eveningStats.specialReliefReward}</div>
                                    <div className="text-xs text-teal-600 mt-1">💡 长期表现数据追踪和奖励系统</div>
                                </div>
                            </div>
                        </div>

                        {/* 7阶段状态概览 */}
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 mb-6">
                            <h3 className="text-lg font-semibold mb-3 text-gray-800">🌟 7阶段完成状态</h3>
                            <div className="grid grid-cols-7 gap-2 text-center">
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段1</div>
                                    <div className="text-lg font-bold text-blue-600">{eveningStats.stage1Progress}</div>
                                    <div className="text-xs text-gray-500">排空+饮水</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段2</div>
                                    <div className="text-lg font-bold text-green-600">{eveningStats.stage2Progress}</div>
                                    <div className="text-xs text-gray-500">压腹测试</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段3</div>
                                    <div className="text-lg font-bold text-yellow-600">{eveningStats.stage3Progress}</div>
                                    <div className="text-xs text-gray-500">热身运动</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段4</div>
                                    <div className="text-lg font-bold text-red-600">{eveningStats.stage4Progress}</div>
                                    <div className="text-xs text-gray-500">运动环节</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段5</div>
                                    <div className="text-lg font-bold text-purple-600">{eveningStats.stage5Progress}</div>
                                    <div className="text-xs text-gray-500">休息环节</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段6</div>
                                    <div className="text-lg font-bold text-indigo-600">{eveningStats.stage6Progress}</div>
                                    <div className="text-xs text-gray-500">排尿环节</div>
                                </div>
                                <div className="bg-white rounded-lg p-2">
                                    <div className="text-xs text-gray-600">阶段7</div>
                                    <div className="text-lg font-bold text-pink-600">{eveningStats.stage7Progress}</div>
                                    <div className="text-xs text-gray-500">视频观看</div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {/* 阶段1: 排空膀胱 + 初始饮水 */}
                            <div className="bg-blue-50 rounded-lg p-6 border-l-4 border-blue-400">
                                <h3 className="text-lg font-semibold mb-4 text-blue-800 flex items-center gap-2">
                                    1️⃣ 阶段1: 排空膀胱 + 初始饮水
                                    {eveningData.stage1.stage1Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-blue-100 rounded-lg p-3 mb-4 text-sm text-blue-800">
                                    📋 <strong>流程要求：</strong>排空膀胱 → 饮水{eveningRequirements.initialDrinkAmount.toFixed(1)}L → 等待30分钟
                                </div>
                                
                                <div className="space-y-4">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={eveningData.stage1.bladderEmptied}
                                            onChange={(e) => updateStageData(1, {bladderEmptied: e.target.checked})}
                                            className="mr-2"
                                        />
                                        <span className="text-sm">✅ 膀胱已排空</span>
                                    </label>

                                    
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">
                                            💧 初始饮水: {eveningRequirements.initialDrinkAmount.toFixed(1)}L (膀胱容量×0.5)
                                        </div>
                                        <label className="flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={eveningData.stage1.initialDrinkCompleted}
                                                onChange={(e) => updateStageData(1, {initialDrinkCompleted: e.target.checked})}
                                                className="mr-2"
                                            />
                                            <span className="text-sm">✅ 初始饮水已完成</span>
                                        </label>
                                    </div>
                                    
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={eveningData.stage1.waitingCompleted}
                                            onChange={(e) => updateStageData(1, {waitingCompleted: e.target.checked})}
                                            className="mr-2"
                                        />
                                        <span className="text-sm">⏰ 30分钟等待已完成</span>
                                    </label>
                                    
                                    <button
                                        onClick={() => updateStageData(1, {stage1Completed: true})}
                                        disabled={
                                            !eveningData.stage1.bladderEmptied || 
                                            !eveningData.stage1.initialDrinkCompleted || 
                                            !eveningData.stage1.waitingCompleted
                                        }
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage1.stage1Completed
                                                ? 'bg-green-500 text-white'
                                                : (
                                                    eveningData.stage1.bladderEmptied && 
                                                    eveningData.stage1.initialDrinkCompleted && 
                                                    eveningData.stage1.waitingCompleted
                                                )
                                                ? 'bg-blue-500 hover:bg-blue-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage1.stage1Completed ? '✅ 阶段1已完成' : '完成阶段1'}
                                    </button>
                                </div>
                            </div>

                            {/* 阶段2: 压腹测试 + 条件饮水 */}
                            <div className="bg-green-50 rounded-lg p-6 border-l-4 border-green-400">
                                <h3 className="text-lg font-semibold mb-4 text-green-800 flex items-center gap-2">
                                    2️⃣ 阶段2: 压腹测试 + 条件饮水
                                    {eveningData.stage2.stage2Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-green-100 rounded-lg p-3 mb-4 text-sm text-green-800">
                                    📋 <strong>流程要求：</strong>用力压小腹测试 → 很难压动则饮200ml+等20min，容易压动则饮{eveningRequirements.conditionalDrinkAmount.toFixed(1)}L+等5min
                                </div>
                                
                                <div className="space-y-4">
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-3">🤲 压腹测试结果</div>
                                        <div className="space-y-2">
                                            <label className="flex items-center">
                                                <input
                                                    type="radio"
                                                    name="pressTest"
                                                    value="hard"
                                                    checked={eveningData.stage2.pressTestResult === 'hard'}
                                                    onChange={(e) => updateStageData(2, {pressTestResult: e.target.value})}
                                                    className="mr-2"
                                                />
                                                <span className="text-sm">很难压动 → 饮200ml水，等待20分钟</span>
                                            </label>
                                            <label className="flex items-center">
                                                <input
                                                    type="radio"
                                                    name="pressTest"
                                                    value="easy"
                                                    checked={eveningData.stage2.pressTestResult === 'easy'}
                                                    onChange={(e) => updateStageData(2, {pressTestResult: e.target.value})}
                                                    className="mr-2"
                                                />
                                                <span className="text-sm">容易压动 → 饮{eveningRequirements.conditionalDrinkAmount.toFixed(1)}L水，等待5分钟</span>
                                            </label>
                                        </div>
                                    </div>
                                    
                                    {eveningData.stage2.pressTestResult && (
                                        <div className="bg-white rounded-lg p-3">
                                            <div className="text-sm font-medium text-gray-700 mb-2">
                                                💧 条件饮水: {eveningData.stage2.pressTestResult === 'hard' ? '0.2L' : `${eveningRequirements.conditionalDrinkAmount.toFixed(1)}L`}
                                            </div>
                                            <label className="flex items-center mb-2">
                                                <input
                                                    type="checkbox"
                                                    checked={eveningData.stage2.conditionalDrinkCompleted}
                                                    onChange={(e) => updateStageData(2, {conditionalDrinkCompleted: e.target.checked})}
                                                    className="mr-2"
                                                />
                                                <span className="text-sm">✅ 条件饮水已完成</span>
                                            </label>
                                            <label className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    checked={eveningData.stage2.waitingCompleted}
                                                    onChange={(e) => updateStageData(2, {waitingCompleted: e.target.checked})}
                                                    className="mr-2"
                                                />
                                                <span className="text-sm">⏰ {eveningData.stage2.pressTestResult === 'hard' ? '20分钟' : '5分钟'}等待已完成</span>
                                            </label>
                                        </div>
                                    )}
                                    
                                    <button
                                        onClick={() => updateStageData(2, {stage2Completed: true})}
                                        disabled={!eveningData.stage2.pressTestResult || !eveningData.stage2.conditionalDrinkCompleted || !eveningData.stage2.waitingCompleted}
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage2.stage2Completed
                                                ? 'bg-green-500 text-white'
                                                : (eveningData.stage2.pressTestResult && eveningData.stage2.conditionalDrinkCompleted && eveningData.stage2.waitingCompleted)
                                                ? 'bg-green-500 hover:bg-green-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage2.stage2Completed ? '✅ 阶段2已完成' : '完成阶段2'}
                                    </button>
                                </div>
                            </div>

                            {/* 阶段3: 热身运动 */}
                            <div className="bg-yellow-50 rounded-lg p-6 border-l-4 border-yellow-400">
                                <h3 className="text-lg font-semibold mb-4 text-yellow-800 flex items-center gap-2">
                                    3️⃣ 阶段3: 热身运动
                                    {eveningData.stage3.stage3Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-yellow-100 rounded-lg p-3 mb-4 text-sm text-yellow-800">
                                    📋 <strong>流程要求：</strong>慢跑热身400m → 做一组拉伸运动
                                </div>
                                
                                <div className="space-y-4">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={eveningData.stage3.joggingCompleted}
                                            onChange={(e) => updateStageData(3, {joggingCompleted: e.target.checked})}
                                            className="mr-2"
                                        />
                                        <span className="text-sm">🏃‍♀️ 慢跑热身400m已完成</span>
                                    </label>
                                    
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={eveningData.stage3.stretchingCompleted}
                                            onChange={(e) => updateStageData(3, {stretchingCompleted: e.target.checked})}
                                            className="mr-2"
                                        />
                                        <span className="text-sm">🤸‍♀️ 一组拉伸运动已完成</span>
                                    </label>
                                    
                                    <button
                                        onClick={() => updateStageData(3, {stage3Completed: true})}
                                        disabled={!eveningData.stage3.joggingCompleted || !eveningData.stage3.stretchingCompleted}
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage3.stage3Completed
                                                ? 'bg-green-500 text-white'
                                                : (eveningData.stage3.joggingCompleted && eveningData.stage3.stretchingCompleted)
                                                ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage3.stage3Completed ? '✅ 阶段3已完成' : '完成阶段3'}
                                    </button>
                                </div>
                            </div>

                            {/* 阶段4: 运动环节 (合并运动任务+任务选择) */}
                            <div className="bg-red-50 rounded-lg p-6 border-l-4 border-red-400">
                                <h3 className="text-lg font-semibold mb-4 text-red-800 flex items-center gap-2">
                                    4️⃣ 阶段4: 运动环节 (运动任务+任务选择)
                                    {eveningData.stage4.stage4Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-red-100 rounded-lg p-3 mb-4 text-sm text-red-800">
                                    📋 <strong>流程要求：</strong>按下方运动要求完成（每项间隔≥3分钟）→ 完成任务选择（每3个任务间隔≥5分钟）
                                    <br/>
                                    ⚠️ <strong>部分完成规则：</strong>忍耐不了或不想运动时，可记录实际完成数量。未完成部分将转换为其他惩罚。
                                </div>
                                
                                {/* 运动任务部分 */}
                                <div className="bg-white rounded-lg p-4 mb-4">
                                    <h4 className="font-semibold text-red-700 mb-3">🏃‍♀️ 主要运动任务 (每项间隔≥3分钟)</h4>
                                    <div className="grid md:grid-cols-2 gap-4">
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">仰卧起坐</div>
                                        <div className="text-lg font-bold text-red-600 mb-2">要求: {eveningRequirements.situpsRequired}个</div>
                                        <StableInput
                                            label="已完成数量"
                                            value={eveningData.stage4.situps.completed}
                                            onChange={(value) => updateExerciseProgress('situps', parseInt(value) || 0)}
                                            min="0"
                                            max={eveningRequirements.situpsRequired * 2}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            进度: {eveningData.stage4.situps.completed}/{eveningRequirements.situpsRequired} 
                                            ({eveningRequirements.situpsRequired > 0 ? ((eveningData.stage4.situps.completed / eveningRequirements.situpsRequired) * 100).toFixed(1) : 0}%)
                                            <br/>💡 可部分完成，未完成部分会影响后续惩罚
                                        </div>
                                    </div>
                                    
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">坐位体前屈</div>
                                        <div className="text-lg font-bold text-red-600 mb-2">要求: {eveningRequirements.forwardBendRequired}分钟</div>
                                        <StableInput
                                            label="已完成时间(分钟)"
                                            value={eveningData.stage4.forwardBend.completed}
                                            onChange={(value) => updateExerciseProgress('forwardBend', parseInt(value) || 0)}
                                            min="0"
                                            max={eveningRequirements.forwardBendRequired * 2}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            进度: {eveningData.stage4.forwardBend.completed}/{eveningRequirements.forwardBendRequired} 
                                            ({eveningRequirements.forwardBendRequired > 0 ? ((eveningData.stage4.forwardBend.completed / eveningRequirements.forwardBendRequired) * 100).toFixed(1) : 0}%)
                                            <br/>💡 可部分完成，未完成部分会影响后续惩罚
                                        </div>
                                    </div>
                                    
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">左右高抬腿</div>
                                        <div className="text-lg font-bold text-red-600 mb-2">要求: {eveningRequirements.highKneesRequired}次</div>
                                        <StableInput
                                            label="已完成次数"
                                            value={eveningData.stage4.highKnees.completed}
                                            onChange={(value) => updateExerciseProgress('highKnees', parseInt(value) || 0)}
                                            min="0"
                                            max={eveningRequirements.highKneesRequired * 2}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            进度: {eveningData.stage4.highKnees.completed}/{eveningRequirements.highKneesRequired} 
                                            ({eveningRequirements.highKneesRequired > 0 ? ((eveningData.stage4.highKnees.completed / eveningRequirements.highKneesRequired) * 100).toFixed(1) : 0}%)
                                            <br/>💡 可部分完成，未完成部分会影响后续惩罚
                                        </div>
                                    </div>
                                    
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">卷腹</div>
                                        <div className="text-lg font-bold text-red-600 mb-2">要求: {eveningRequirements.crunchesRequired}个</div>
                                        <StableInput
                                            label="已完成数量"
                                            value={eveningData.stage4.crunches.completed}
                                            onChange={(value) => updateExerciseProgress('crunches', parseInt(value) || 0)}
                                            min="0"
                                            max={eveningRequirements.crunchesRequired * 2}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            进度: {eveningData.stage4.crunches.completed}/{eveningRequirements.crunchesRequired} 
                                            ({eveningRequirements.crunchesRequired > 0 ? ((eveningData.stage4.crunches.completed / eveningRequirements.crunchesRequired) * 100).toFixed(1) : 0}%)
                                            <br/>💡 可部分完成，未完成部分会影响后续惩罚
                                        </div>
                                    </div>
                                    </div>
                                </div>
                                
                                {/* 任务选择部分 */}
                                <div className="bg-white rounded-lg p-4 mb-4">
                                    <h4 className="font-semibold text-red-700 mb-3">📋 任务选择系统 (每3个任务间隔≥5分钟)</h4>
                                    
                                    <div className="bg-red-50 rounded-lg p-3 mb-4">
                                        <div className="text-sm font-medium text-gray-700 mb-3">任务进度: {eveningData.stage4.tasksCompleted.length}/{eveningRequirements.totalTasksRequired}</div>
                                        <div className="text-xs text-blue-600 mb-2">📊 任务数量由白天记录自动计算</div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div 
                                                className="bg-red-500 h-2 rounded-full transition-all duration-300"
                                                style={{width: `${eveningRequirements.totalTasksRequired > 0 ? (eveningData.stage4.tasksCompleted.length / eveningRequirements.totalTasksRequired) * 100 : 0}%`}}
                                            ></div>
                                        </div>
                                    </div>
                                    
                                    <div className="grid gap-3 mb-4">
                                        {taskOptions.map(task => (
                                            <button
                                                key={task.id}
                                                onClick={() => addTaskCompletion(task.id)}
                                                disabled={eveningRequirements.totalTasksRequired > 0 && eveningData.stage4.tasksCompleted.length >= eveningRequirements.totalTasksRequired}
                                                className={`p-3 rounded-lg border text-left transition-all duration-200 ${
                                                    (eveningRequirements.totalTasksRequired > 0 && eveningData.stage4.tasksCompleted.length >= eveningRequirements.totalTasksRequired)
                                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                        : 'bg-white hover:bg-red-50 border-red-200 hover:border-red-400'
                                                }`}
                                            >
                                                <div className="font-medium text-red-700">{task.id.toUpperCase()}: {task.name}</div>
                                                <div className="text-xs text-gray-500">{task.duration}{task.unit}</div>
                                            </button>
                                        ))}
                                    </div>
                                    
                                    {eveningData.stage4.tasksCompleted.length > 0 && (
                                        <div className="bg-gray-50 rounded-lg p-3 mb-4">
                                            <div className="text-sm font-medium text-gray-700 mb-2">已完成的任务:</div>
                                            <div className="space-y-1">
                                                {eveningData.stage4.tasksCompleted.map((task, index) => (
                                                    <div key={task.id} className="text-xs text-gray-600">
                                                        {index + 1}. {task.taskName} - {task.completedAt}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    
                                    <div className="bg-yellow-50 rounded-lg p-3 mb-4">
                                        <div className="text-sm font-medium text-gray-700 mb-2">📊 最终任务完成统计</div>
                                        <StableInput
                                            label="最终完成任务数"
                                            value={eveningData.stage4.finalCompletedTasks}
                                            onChange={(value) => updateStageData(4, {finalCompletedTasks: parseInt(value) || 0})}
                                            min="0"
                                            max={eveningRequirements.totalTasksRequired}
                                            placeholder={`最多${eveningRequirements.totalTasksRequired}个任务`}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            ⚠️ 重要：允许未完成所有任务，但会影响排尿难度！请如实填写最终完成的任务数量。
                                        </div>
                                        
                                        {/* 实时计算显示 */}
                                        {eveningData.stage4.finalCompletedTasks !== undefined && eveningData.stage4.forwardBend.completed > 0 && (
                                            <div className="bg-yellow-100 rounded-lg p-2 mt-3">
                                                <div className="text-sm font-medium text-yellow-800 mb-1">🧮 排尿影响计算预览</div>
                                                {(() => {
                                                    const d2Value = Utils.calculateD2Value(eveningRequirements.totalTasksRequired, eveningData.stage4.finalCompletedTasks);
                                                    const c5Value = Utils.calculateC5Value(eveningData.stage4.forwardBend.completed);
                                                    const c6Value = Utils.calculateC6ValueCorrect(d2Value, c5Value);
                                                    
                                                    return (
                                                        <div className="text-xs text-yellow-700 space-y-1">
                                                            <div>• d2值(AL): ({eveningRequirements.totalTasksRequired} - {eveningData.stage4.finalCompletedTasks}) ÷ 2 = <strong>{d2Value.toFixed(1)}</strong></div>
                                                            <div>• c5值(AM): ({eveningData.stage4.forwardBend.completed} - 5) ÷ 2 = <strong>{c5Value.toFixed(1)}</strong></div>
                                                            <div>• c6值(AN): ROUNDUP({d2Value.toFixed(1)}÷3) + {c5Value.toFixed(1)} = <strong>{c6Value}</strong></div>
                                                            <div className="text-yellow-600 font-medium mt-1">📈 影响：按压小腹{5 + c6Value}次，每5秒停{1 + c6Value}秒</div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <button
                                    onClick={() => updateStageData(4, {stage4Completed: true})}
                                    disabled={
                                        // 只验证最终完成任务数是否有效，允许运动项目部分完成
                                        eveningData.stage4.finalCompletedTasks === undefined ||
                                        eveningData.stage4.finalCompletedTasks === '' ||
                                        eveningData.stage4.finalCompletedTasks < 0 ||
                                        eveningData.stage4.finalCompletedTasks > eveningRequirements.totalTasksRequired
                                    }
                                    className={`w-full py-2 px-4 rounded-lg font-medium mt-4 ${
                                        eveningData.stage4.stage4Completed
                                            ? 'bg-green-500 text-white'
                                            : (
                                                // 只要最终完成任务数有效即可保存，允许运动项目部分完成
                                                eveningData.stage4.finalCompletedTasks !== undefined &&
                                                eveningData.stage4.finalCompletedTasks !== '' &&
                                                eveningData.stage4.finalCompletedTasks >= 0 &&
                                                eveningData.stage4.finalCompletedTasks <= eveningRequirements.totalTasksRequired
                                            )
                                            ? 'bg-red-500 hover:bg-red-600 text-white'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                                >
                                    {eveningData.stage4.stage4Completed ? '✅ 阶段4已完成' : '完成阶段4'}
                                </button>
                            </div>
                            {/* 阶段5: 休息环节 */}
                            <div className="bg-purple-50 rounded-lg p-6 border-l-4 border-purple-400">
                                <h3 className="text-lg font-semibold mb-4 text-purple-800 flex items-center gap-2">
                                    5️⃣ 阶段5: 休息环节
                                    {eveningData.stage5.stage5Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-purple-100 rounded-lg p-3 mb-4 text-sm text-purple-800">
                                    📋 <strong>流程要求：</strong>做完运动后，在厕所中按压小腹指定次数 → 每次放松括约肌假装排尿 → 出厕所记录体重小数点后一位
                                </div>
                                
                                <div className="space-y-4">
                                    {/* 按压小腹次数 */}
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">
                                            🤲 按压小腹次数: {Utils.calculateAbdominalPressCount(eveningStats.c6Value)}次
                                        </div>
                                        <div className="text-xs text-gray-500 mb-3">
                                            计算公式: 5 + c6值 = 5 + {eveningStats.c6Value} = {Utils.calculateAbdominalPressCount(eveningStats.c6Value)}次
                                        </div>
                                        <StableInput
                                            label="已完成按压次数"
                                            value={eveningData.stage5.abdominalPressCount}
                                            onChange={(value) => updateStageData(5, {abdominalPressCount: parseInt(value) || 0})}
                                            min="0"
                                            max="100"
                                            placeholder="每次需要放松括约肌，假装排尿"
                                        />
                                        <div className="text-xs text-purple-600 mt-1">
                                            ⚠️ 重要：每次按压小腹都需要放松括约肌，假装排尿
                                        </div>
                                    </div>
                                    
                                    {/* 出厕所时体重小数点 */}
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">
                                            📏 出厕所时体重记录
                                        </div>
                                        <StableInput
                                            label="出厕所时体重小数点后一位"
                                            value={eveningData.stage5.toiletWeightDecimal || ''}
                                            onChange={(value) => updateStageData(5, {toiletWeightDecimal: parseInt(value) || 0})}
                                            min="0"
                                            max="9"
                                            placeholder="例如: 55.7kg → 输入7"
                                            required={false}
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            📋 说明：记录出厕所时体重的小数点后一位数字，用于计算排尿总时间
                                        </div>
                                        
                                        {/* 实时计算显示 */}
                                        {eveningData.stage5.toiletWeightDecimal !== undefined && eveningData.stage5.toiletWeightDecimal !== '' && (
                                            <div className="bg-purple-50 rounded-lg p-2 mt-2">
                                                <div className="text-sm font-medium text-purple-800 mb-1">🧮 排尿时间计算预览</div>
                                                {(() => {
                                                    const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);
                                                    const abdominalPressCount = Utils.calculateAbdominalPressCount(eveningStats.c6Value);
                                                    const urineTime = Utils.calculateUrineTime(parseInt(eveningData.stage5.toiletWeightDecimal), eValue, abdominalPressCount);
                                                    const pauseTime = Utils.calculateUrinePauseTime(eveningStats.c6Value);
                                                    
                                                    return (
                                                        <div className="text-xs text-purple-700 space-y-1">
                                                            <div>• 按压小腹次数: 5 + {eveningStats.c6Value} = {abdominalPressCount}次</div>
                                                            <div>• 排尿总时间: 20 + {eveningData.stage5.toiletWeightDecimal} - 10×{eValue} + 2×{abdominalPressCount} = <strong>{urineTime}秒</strong></div>
                                                            <div>• 每5秒停: 每排尿5秒停{pauseTime}秒</div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <button
                                        onClick={() => updateStageData(5, {stage5Completed: true})}
                                        disabled={
                                            eveningData.stage5.abdominalPressCount < Utils.calculateAbdominalPressCount(eveningStats.c6Value) ||
                                            eveningData.stage5.toiletWeightDecimal === undefined ||
                                            eveningData.stage5.toiletWeightDecimal === ''
                                        }
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage5.stage5Completed
                                                ? 'bg-green-500 text-white'
                                                : (
                                                    eveningData.stage5.abdominalPressCount >= Utils.calculateAbdominalPressCount(eveningStats.c6Value) &&
                                                    eveningData.stage5.toiletWeightDecimal !== undefined &&
                                                    eveningData.stage5.toiletWeightDecimal !== ''
                                                )
                                                ? 'bg-purple-500 hover:bg-purple-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage5.stage5Completed ? '✅ 阶段5已完成' : '完成阶段5'}
                                    </button>
                                </div>
                            </div>
                            
                            {/* 阶段6: 排尿环节 */}
                            <div className="bg-indigo-50 rounded-lg p-6 border-l-4 border-indigo-400">
                                <h3 className="text-lg font-semibold mb-4 text-indigo-800 flex items-center gap-2">
                                    6️⃣ 阶段6: 排尿环节
                                    {eveningData.stage6.stage6Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-indigo-100 rounded-lg p-3 mb-4 text-sm text-indigo-800">
                                    📋 <strong>流程要求：</strong>根据综合表现和膀胱情况，决定排尿总时间和排尿中的停顿时间
                                </div>
                                
                                <div className="space-y-4">
                                    {/* 排尿时间显示和控制 */}
                                    {eveningData.stage5.toiletWeightDecimal !== undefined && eveningData.stage5.toiletWeightDecimal !== '' && (
                                        <div className="bg-white rounded-lg p-3">
                                            <div className="text-sm font-medium text-gray-700 mb-2">⏱️ 排尿时间控制</div>
                                            {(() => {
                                                const eValue = Utils.calculateEValue(gameState.userProfile.bladderCapacity);
                                                const abdominalPressCount = Utils.calculateAbdominalPressCount(eveningStats.c6Value);
                                                const totalUrineTime = Utils.calculateUrineTime(parseInt(eveningData.stage5.toiletWeightDecimal), eValue, abdominalPressCount);
                                                const pauseTime = Utils.calculateUrinePauseTime(eveningStats.c6Value);
                                                
                                                return (
                                                    <div className="space-y-3">
                                                        <div className="bg-indigo-50 rounded-lg p-3">
                                                            <div className="text-sm text-indigo-800 space-y-1">
                                                                <div>📊 <strong>排尿总时间(AQ):</strong> {totalUrineTime}秒</div>
                                                                <div>⏸️ <strong>停顿规律(AS):</strong> 每排尿5秒停{pauseTime}秒</div>
                                                            </div>
                                                        </div>
                                                        
                                                        <div className="grid md:grid-cols-2 gap-3">
                                                            <StableInput
                                                                label="排尿开始时间"
                                                                type="time"
                                                                value={eveningData.stage6.urineStartTime}
                                                                onChange={(value) => updateStageData(6, {urineStartTime: value})}
                                                                placeholder="选择时间"
                                                                required={false}
                                                            />
                                                            <StableInput
                                                                label="排尿结束时间"
                                                                type="time"
                                                                value={eveningData.stage6.urineEndTime}
                                                                onChange={(value) => updateStageData(6, {urineEndTime: value})}
                                                                placeholder="选择时间"
                                                                required={false}
                                                            />
                                                        </div>
                                                        
                                                        <StableInput
                                                            label="实际停顿时间(秒)"
                                                            value={eveningData.stage6.urinePauseTime}
                                                            onChange={(value) => updateStageData(6, {actualPauseTime: parseInt(value) || 0})}
                                                            min="0"
                                                            max="300"
                                                            placeholder={`建议总停顿时间: ${Math.floor(totalUrineTime / 5) * pauseTime}秒`}
                                                        />
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    )}
                                    
                                    {(!eveningData.stage5.toiletWeightDecimal || eveningData.stage5.toiletWeightDecimal === '') && (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                            <div className="text-yellow-800 text-sm">
                                                ⚠️ 请先完成阶段5的体重小数点记录，才能进行排尿时间计算
                                            </div>
                                        </div>
                                    )}
                                    
                                    <button
                                        onClick={() => updateStageData(6, {stage6Completed: true})}
                                        disabled={
                                            !eveningData.stage6.urineStartTime ||
                                            !eveningData.stage6.urineEndTime ||
                                            eveningData.stage6.actualPauseTime === undefined
                                        }
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage6.stage6Completed
                                                ? 'bg-green-500 text-white'
                                                : (
                                                    eveningData.stage6.urineStartTime &&
                                                    eveningData.stage6.urineEndTime &&
                                                    eveningData.stage6.actualPauseTime !== undefined
                                                )
                                                ? 'bg-indigo-500 hover:bg-indigo-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage6.stage6Completed ? '✅ 阶段6已完成' : '完成阶段6'}
                                    </button>
                                </div>
                            </div>
                            
                            {/* 阶段7: 视频观看环节 */}
                            <div className="bg-pink-50 rounded-lg p-6 border-l-4 border-pink-400">
                                <h3 className="text-lg font-semibold mb-4 text-pink-800 flex items-center gap-2">
                                    7️⃣ 阶段7: 视频观看环节
                                    {eveningData.stage7.stage7Completed && <span className="text-green-600">✅</span>}
                                </h3>
                                <div className="bg-pink-100 rounded-lg p-3 mb-4 text-sm text-pink-800">
                                    📋 <strong>流程要求：</strong>饮水至0.4kg倍数 → 观看憋尿和edge视频1.5小时(比例1:1) → 每30分钟可选择排尿和补水
                                </div>
                                
                                <div className="space-y-4">
                                    {/* 0.4kg倍数体重 */}
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">⚖️ 体重调整到0.4kg倍数</div>
                                        <StableInput
                                            label="当前体重(kg)"
                                            value={eveningData.stage7.currentWeight}
                                            onChange={(value) => updateStageData(7, {currentWeight: parseFloat(value) || ''})}
                                            step="0.1"
                                            placeholder="例如: 55.6"
                                            required={false}
                                        />
                                        
                                        {eveningData.stage7.currentWeight && (
                                            <div className="mt-2">
                                                {Utils.validateMultipleOf04kg(parseFloat(eveningData.stage7.currentWeight)) ? (
                                                    <div className="text-green-600 text-sm">✅ 符合0.4kg倍数要求</div>
                                                ) : (
                                                    <div className="text-red-600 text-sm space-y-1">
                                                        ❌ 不符合0.4kg倍数要求
                                                        {(() => {
                                                            const suggestions = Utils.getNearestMultipleOf04kg(parseFloat(eveningData.stage7.currentWeight));
                                                            return (
                                                                <div>建议调整至: {suggestions.lower}kg 或 {suggestions.upper}kg</div>
                                                            );
                                                        })()}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* 视频观看控制 */}
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">📺 视频观看控制 (1.5小时)</div>
                                        <div className="bg-pink-50 rounded-lg p-3 mb-3">
                                            <div className="text-sm text-pink-800 space-y-1">
                                                <div>🎬 <strong>视频类型:</strong> 憋尿:edge = 1:1</div>
                                                <div>🤲 <strong>忍耐时:</strong> 缓慢按揉小腹</div>
                                                <div>💧 <strong>排尿时:</strong> 放松膀胱但不许排尿</div>
                                                <div>⏰ <strong>每30分钟:</strong> 可选择排尿并补水到0.4kg倍数</div>
                                                <div className="text-pink-700 font-medium">🚰 <strong>排尿时间:</strong> {eveningStats.every30MinUrineTime}秒</div>
                                                <div>🚫 <strong>禁止:</strong> 用任何东西触碰下体</div>
                                            </div>
                                        </div>
                                        
                                        <StableInput
                                            label="视频开始时间"
                                            type="time"
                                            value={eveningData.stage7.videoStartTime}
                                            onChange={(value) => updateStageData(7, {videoStartTime: value})}
                                            placeholder="选择时间"
                                            required={false}
                                        />
                                        
                                        <label className="flex items-center mt-3">
                                            <input
                                                type="checkbox"
                                                checked={eveningData.stage7.videoCompleted}
                                                onChange={(e) => updateStageData(7, {videoCompleted: e.target.checked})}
                                                className="mr-2"
                                            />
                                            <span className="text-sm">✅ 1.5小时视频观看已完成</span>
                                        </label>
                                    </div>
                                    
                                    {/* 换取5秒排尿次数 */}
                                    <div className="bg-white rounded-lg p-3">
                                        <div className="text-sm font-medium text-gray-700 mb-2">🔄 换取5秒排尿次数</div>
                                        <StableInput
                                            label="额外5秒排尿次数"
                                            value={eveningData.stage7.extraUrineCount}
                                            onChange={(value) => updateStageData(7, {extraUrineCount: parseInt(value) || 0})}
                                            min="0"
                                            max="20"
                                            placeholder="可多排几次5秒，记录次数"
                                        />
                                        <div className="text-xs text-gray-500 mt-1">
                                            说明：观看过程中可选择多排几次5秒，将次数记录在此
                                        </div>
                                    </div>
                                    
                                    {/* 挑战系统 - 整合版 */}
                                    <div className="bg-white rounded-lg p-3 border-2 border-orange-200">
                                        <div className="text-sm font-medium text-gray-700 mb-2">🏆 挑战系统</div>
                                        
                                        {/* 挑战说明 */}
                                        <div className="bg-orange-50 rounded-lg p-3 mb-3">
                                            <div className="text-sm text-orange-800 space-y-1">
                                                <div>🎯 <strong>挑战等级：</strong>选择1-7级挑战项目</div>
                                                <div>💪 <strong>挑战奖励：</strong>成功完成获得c+值奖励</div>
                                                <div>📊 <strong>计算公式：</strong>c+值 = (1 + 挑战等级 - 0.5) × 成功状态</div>
                                            </div>
                                        </div>
                                        
                                        {/* 挑战项目选择网格 */}
                                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                                            {[1,2,3,4,5,6,7].map(challengeId => {
                                                const challenge = Utils.getChallengeConfig(challengeId);
                                                const isSelected = eveningData.stage7.challengeLevel == challengeId;
                                                return (
                                                    <div
                                                        key={challengeId}
                                                        onClick={() => updateStageData(7, {challengeLevel: challengeId.toString(), challengeSuccess: null})}
                                                        className={`cursor-pointer p-3 rounded-lg border-2 transition-all ${
                                                            isSelected 
                                                                ? 'border-orange-400 bg-orange-50' 
                                                                : 'border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-25'
                                                        }`}
                                                    >
                                                        <div className="text-center">
                                                            <div className="text-lg font-bold mb-1 text-orange-600">挑战 {challengeId}</div>
                                                            <h4 className="font-semibold text-sm mb-1">{challenge?.name}</h4>
                                                            <p className="text-xs text-gray-600 mb-2">{challenge?.description}</p>
                                                            <div className="flex justify-between text-xs">
                                                                <span className="bg-gray-100 px-2 py-1 rounded">
                                                                    难度: {challenge?.difficulty}
                                                                </span>
                                                                <span className="bg-orange-100 px-2 py-1 rounded">
                                                                    奖励: {(1 + challengeId - 0.5).toFixed(1)}分
                                                                </span>
                                                            </div>
                                                            {challenge?.risk === '高' && (
                                                                <div className="mt-1 text-xs text-red-600 bg-red-50 px-1 py-0.5 rounded">
                                                                    ⚠️ 高风险
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        
                                        {/* 挑战详情和结果记录 */}
                                        {eveningData.stage7.challengeLevel && (
                                            <div className="bg-blue-50 rounded-lg p-4">
                                                <h4 className="text-sm font-semibold mb-2 text-blue-800">
                                                    挑战 {eveningData.stage7.challengeLevel}: {Utils.getChallengeConfig(parseInt(eveningData.stage7.challengeLevel))?.name}
                                                </h4>
                                                <div className="text-xs text-blue-700 mb-3">
                                                    <strong>要求：</strong>{Utils.getChallengeConfig(parseInt(eveningData.stage7.challengeLevel))?.description}
                                                </div>
                                                
                                                {/* 挑战结果选择 */}
                                            <div className="mb-3">
                                                <label className="block text-sm font-medium text-gray-700 mb-2">挑战结果</label>
                                                <div className="flex gap-4">
                                                    <label className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            name="challengeSuccess"
                                                            value="1"
                                                            checked={eveningData.stage7.challengeSuccess === 1}
                                                            onChange={(e) => updateStageData(7, {challengeSuccess: parseInt(e.target.value)})}
                                                            className="mr-2"
                                                        />
                                                        <span className="text-sm text-green-600">✅ 挑战成功</span>
                                                    </label>
                                                    <label className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            name="challengeSuccess"
                                                            value="0"
                                                            checked={eveningData.stage7.challengeSuccess === 0}
                                                            onChange={(e) => updateStageData(7, {challengeSuccess: parseInt(e.target.value)})}
                                                            className="mr-2"
                                                        />
                                                        <span className="text-sm text-red-600">❌ 挑战失败</span>
                                                    </label>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* c+值计算显示 */}
                                        {eveningData.stage7.challengeLevel && eveningData.stage7.challengeSuccess !== null && (
                                            <div className="bg-orange-50 rounded-lg p-3 mt-3">
                                                <div className="text-sm font-medium text-orange-800 mb-1">🧮 c+值计算结果</div>
                                                <div className="text-xs text-orange-700 space-y-1">
                                                    <div>• 挑战等级: {eveningData.stage7.challengeLevel}</div>
                                                    <div>• 挑战成功: {eveningData.stage7.challengeSuccess === 1 ? '成功(1)' : '失败(0)'}</div>
                                                    <div>• 奖励值: (1 + {eveningData.stage7.challengeLevel} - 0.5) × {eveningData.stage7.challengeSuccess} = <strong>{eveningStats.cPlusValue}</strong></div>
                                                    <div className="text-orange-600 font-medium">🏆 挑战奖励：+{eveningStats.cPlusValue}分</div>
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* 挑战系统说明 */}
                                        <div className="mt-3 bg-gray-50 rounded-lg p-3">
                                            <h5 className="font-semibold text-gray-800 mb-2 text-sm">💡 挑战系统说明</h5>
                                            <ul className="text-xs text-gray-600 space-y-1">
                                                <li>• <strong>选择挑战</strong>：每天可以选择一个挑战项目</li>
                                                <li>• <strong>难度递增</strong>：挑战1-7难度和奖励递增</li>
                                                <li>• <strong>风险分级</strong>：高难度挑战有更高风险，请量力而行</li>
                                                <li>• <strong>奖励机制</strong>：成功完成挑战获得c+分数，影响骰子资格</li>
                                                <li>• <strong>安全优先</strong>：如感到不适请立即停止挑战</li>
                                            </ul>
                                        </div>
                                    </div>
                                    
                                    {/* 骰子系统 */}
                                    <div className="bg-white rounded-lg p-3 border-2 border-purple-200">
                                        <div className="text-sm font-medium text-gray-700 mb-2">🎲 骰子系统</div>
                                        
                                        <div className="bg-purple-50 rounded-lg p-3 mb-3">
                                            <div className="text-sm font-medium text-purple-800 mb-2">🎯 掷骰子资格判断</div>
                                            <div className="text-sm space-y-1 text-purple-700">
                                                <div>• 资格条件：c6 - 1 - c+ ≤ 0</div>
                                                <div>• 需要白天记录完整</div>
                                            </div>
                                            <div className={`text-lg font-bold mt-2 ${Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) ? 'text-green-600' : 'text-red-600'}`}>
                                                {Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) 
                                                    ? '🎉 满足条件，可以投掷骰子！' 
                                                    : '💪 未满足条件，不能投掷骰子'}
                                            </div>
                                            
                                            {/* 数据完整性检查提示 */}
                                            {!Utils.checkDaytimeRecordCompleteness(currentDayData) && (
                                                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 mt-3">
                                                    <div className="flex">
                                                        <div className="ml-3">
                                                            <p className="text-sm text-yellow-700">
                                                                ⚠️ <strong>数据记录不完整警告</strong>
                                                            </p>
                                                            <p className="text-xs text-yellow-600 mt-1">
                                                                为防止作弊，需要完成至少3项白天基本记录才能参与掷骰子：
                                                                <br/>• 排尿记录（次数或总量）
                                                                <br/>• 喝水记录（总量或次数）  
                                                                <br/>• 称重记录（测量次数）
                                                                <br/>• 漏尿记录（次数）
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                            <div className="text-xs text-purple-600 mt-1">
                                                📋 规则：满足条件且白天记录完整才能掷骰子
                                            </div>
                                        </div>
                                        
                                        {/* 骰子投掷区 */}
                                        {Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) === 1 ? (
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={rollDiceRandomly}
                                                        disabled={!!eveningData.stage7.diceRoll}
                                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                                            eveningData.stage7.diceRoll
                                                                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                                                : 'bg-purple-500 hover:bg-purple-600 text-white'
                                                        }`}
                                                    >
                                                        {eveningData.stage7.diceRoll ? `已掷骰：${eveningData.stage7.diceRoll}` : '🎲 随机掷骰 (1-6)'}
                                                    </button>
                                                    {!eveningData.stage7.diceRoll && (
                                                        <span className="text-xs text-gray-500">系统随机生成结果</span>
                                                    )}
                                                </div>
                                                
                                                {/* 骰子结果展示 */}
                                                {eveningData.stage7.diceRoll && (
                                                    <div className="bg-purple-50 rounded-lg p-3">
                                                        <div className="text-sm font-medium text-purple-800 mb-2">🎯 骰子结果: {eveningData.stage7.diceRoll}</div>
                                                        <div className="text-sm text-purple-700 font-medium mb-2">
                                                            📋 行动要求: {Utils.getDiceResultDescription(parseInt(eveningData.stage7.diceRoll))}
                                                        </div>
                                                        <div className="text-xs text-purple-600 space-y-1">
                                                            <div>• 请严格按照骰子结果执行相应行动</div>
                                                            <div>• edge: 接近高潮但不要达到</div>
                                                            <div>• ruin: 在即将高潮时停止所有刺激</div>
                                                            <div>• no touch: 完全不碰触下体</div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="bg-gray-100 rounded-lg p-3 text-center">
                                                <div className="text-gray-500 text-sm">
                                                    🚫 表现不佳，无法使用骰子系统
                                                </div>
                                                <div className="text-xs text-gray-400 mt-1">
                                                    需要在早间、白天、晚间阶段都有良好表现才能解锁
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <button
                                        onClick={() => updateStageData(7, {stage7Completed: true})}
                                        disabled={
                                            !eveningData.stage7.currentWeight ||
                                            !Utils.validateMultipleOf04kg(parseFloat(eveningData.stage7.currentWeight)) ||
                                            !eveningData.stage7.videoStartTime ||
                                            !eveningData.stage7.videoCompleted
                                        }
                                        className={`w-full py-2 px-4 rounded-lg font-medium ${
                                            eveningData.stage7.stage7Completed
                                                ? 'bg-green-500 text-white'
                                                : (
                                                    eveningData.stage7.currentWeight &&
                                                    Utils.validateMultipleOf04kg(parseFloat(eveningData.stage7.currentWeight)) &&
                                                    eveningData.stage7.videoStartTime &&
                                                    eveningData.stage7.videoCompleted
                                                )
                                                ? 'bg-pink-500 hover:bg-pink-600 text-white'
                                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {eveningData.stage7.stage7Completed ? '✅ 阶段7已完成' : '完成阶段7'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 违规记录 */}
                        <div className="bg-red-50 rounded-lg p-6 mt-6">
                            <h3 className="text-lg font-semibold mb-4 text-red-800">📝 晚间违规记录</h3>
                            <div className="grid md:grid-cols-2 gap-4">
                                <StableInput
                                    label="晚间漏尿次数"
                                    value={eveningData.eveningLeakCount}
                                    onChange={(value) => setEveningData(prev => ({...prev, eveningLeakCount: parseInt(value) || 0}))}
                                    min="0"
                                    max="50"
                                    placeholder="如实记录，默认为0"
                                />
                                <StableInput
                                    label="晚间高潮次数"
                                    value={eveningData.eveningClimaxCount}
                                    onChange={(value) => setEveningData(prev => ({...prev, eveningClimaxCount: parseInt(value) || 0}))}
                                    min="0"
                                    max="20"
                                    placeholder="如实记录，默认为0"
                                />
                            </div>
                        </div>

                        {/* 长期统计记录 */}
                        <div className="bg-blue-50 rounded-lg p-6 mt-6">
                            <h3 className="text-lg font-semibold mb-4 text-blue-800">📊 长期统计记录</h3>
                            
                            {/* 今日统计自动计算 */}
                            <div className="grid md:grid-cols-2 gap-4 mb-4">
                                <div className="bg-blue-50 rounded-lg p-3">
                                    <div className="text-sm font-medium text-gray-700 mb-1">📈 今日edge次数</div>
                                    <div className="text-2xl font-bold text-blue-600">{eveningStats.todayEdgeCount}次</div>
                                    <div className="text-xs text-blue-600 mt-1">
                                        🎲 自动统计：违规漏尿 + 骰子系统edge
                                        <br/>• 早间漏尿: {currentDayData.morningLeakCount || 0}次
                                        <br/>• 白天漏尿: {currentDayData.daytimeLeakCount || 0}次
                                        <br/>• 晚间漏尿: {currentDayData.eveningLeakCount || 0}次
                                        <br/>• 骰子奖励: {eveningData.stage7.diceRoll && Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) === 1 ?
                                            Utils.calculateDiceEdgeCount(eveningData.stage7.diceRoll) : 0}次
                                        {eveningData.stage7.diceRoll && 
                                            ` | 骰子${eveningData.stage7.diceRoll}: ${Utils.getDiceResultDescription(eveningData.stage7.diceRoll)}`}
                                    </div>
                                </div>
                                <div className="bg-purple-50 rounded-lg p-3">
                                    <div className="text-sm font-medium text-gray-700 mb-1">💦 今日高潮次数</div>
                                    <div className="text-2xl font-bold text-purple-600">{eveningStats.todayClimaxCount}次</div>
                                    <div className="text-xs text-purple-600 mt-1">
                                        🔍 自动统计：违规高潮 + 骰子系统高潮
                                        <br/>• 早间违规: {currentDayData.morningClimaxCount || 0}次
                                        <br/>• 白天违规: {currentDayData.daytimeClimaxCount || 0}次
                                        <br/>• 晚间违规: {currentDayData.eveningClimaxCount || 0}次
                                        <br/>• 骰子奖励: {eveningData.stage7.diceRoll && Utils.calculateCanRollDiceWithDataCheck(Utils.calculateDiceGap(eveningStats.c6Value, eveningStats.cPlusValue), currentDayData) === 1 ?
                                            Utils.calculateDiceClimaxCount(eveningData.stage7.diceRoll) : 0}次
                                    </div>
                                </div>
                            </div>
                            
                            {/* 累计统计显示 */}
                            <div className="grid md:grid-cols-2 gap-4 mb-4">
                                <div className="bg-white rounded-lg p-3">
                                    <div className="text-sm font-medium text-gray-700 mb-1">📈 累计统计</div>
                                    <div className="text-lg font-bold text-blue-600">
                                        Total Edge: {eveningStats.totalEdgeCount}次
                                    </div>
                                    <div className="text-lg font-bold text-purple-600">
                                        Total 高潮: {eveningStats.totalClimaxCount}次
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">累计所有天数据</div>
                                </div>
                                <div className="bg-white rounded-lg p-3">
                                    <div className="text-sm font-medium text-gray-700 mb-1">🏅 特殊状态</div>
                                    <div className={`text-lg font-bold ${eveningStats.couValue === 1 ? 'text-green-600' : 'text-gray-400'}`}>
                                        Cou值: {eveningStats.couValue === 1 ? '✅ 1' : '❌ 0'}
                                    </div>
                                    <div className={`text-lg font-bold ${eveningStats.specialReliefReward === 1 ? 'text-orange-600' : 'text-gray-400'}`}>
                                        救济奖励: {eveningStats.specialReliefReward === 1 ? '🎁 1' : '❌ 0'}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {gameState.currentDay <= 3 ? '前3天固定为0' : 'cou需连续4天无高潮'}
                                    </div>
                                </div>
                            </div>
                            
                            {/* 特殊救济奖励使用系统 */}
                            {eveningStats.specialReliefReward === 1 && (
                                <SpecialReliefRewardSystem 
                                    gameState={gameState} 
                                    reliefDrinkAmount={eveningStats.reliefDrinkAmount}
                                    updateGameState={updateGameState}
                                />
                            )}
                            
                            {/* 长期数据趋势提示 */}
                            <div className="bg-blue-100 rounded-lg p-3 mt-3">
                                <div className="text-sm text-blue-800 space-y-1">
                                    <div>💡 <strong>长期统计说明</strong></div>
                                    <div>• Edge和高潮数据用于长期表现分析</div>
                                    <div>• Cou值：连续4天无高潮时为1，用于解锁特殊奖励</div>
                                    <div>• 救济奖励：连续4天edge超过30次且cou=1时获得额外饮水奖励</div>
                                    <div>• 这些数据将影响后续的游戏体验和奖励机制</div>
                                </div>
                            </div>
                        </div>

                        {/* 保存按钮 */}
                        <div className="text-center mt-8">
                            <button
                                onClick={saveEveningData}
                                className={`text-lg px-8 py-3 rounded-lg font-medium transition-all duration-200 ${
                                    currentDayData.eveningCompleted 
                                        ? 'bg-green-500 hover:bg-green-600 text-white' 
                                        : 'bg-blue-500 hover:bg-blue-600 text-white'
                                }`}
                            >
                                {currentDayData.eveningCompleted ? '✅ 晚间阶段已完成' : '🌙 完成晚间阶段'}
                            </button>
                            <p className="text-sm text-gray-500 mt-2">
                                {currentDayData.eveningCompleted 
                                    ? '今日所有训练已完成，可以开始新的一天！' 
                                    : '保存后将完成今日所有训练，可以开始新的一天'
                                }
                            </p>
                        </div>
                    </div>
                    {/* 使用说明 */}
                    <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 mb-2">💡 晚间阶段简明说明</h4>
                        <div className="bg-red-100 border border-red-200 rounded-lg p-3 mb-3 text-sm text-red-700">
                            必须按阶段顺序完成，上一阶段完成后才能进入下一阶段。
                        </div>
                        <div className="text-sm text-gray-700 space-y-2">
                            <div>1. 排空膀胱 + 饮水 {eveningRequirements.initialDrinkAmount.toFixed(1)}L + 等待30分钟</div>
                            <div>2. 压腹测试 + 条件饮水（很难压动→200ml+20min；容易压动→{eveningRequirements.conditionalDrinkAmount.toFixed(1)}L+5min）</div>
                            <div>3. 慢跑热身400m + 一组拉伸运动</div>
                            <div>4. 运动环节：仰卧起坐 {eveningRequirements.situpsRequired}，体前屈 {eveningRequirements.forwardBendRequired}min，高抬腿 {eveningRequirements.highKneesRequired}，卷腹 {eveningRequirements.crunchesRequired}，任务 {eveningRequirements.totalTasksRequired} 项</div>
                            <div>5. 休息：按压小腹 + 放松括约肌假装排尿 + 记录体重小数点后一位</div>
                            <div>6. 排尿：按系统计算的总时间与停顿执行</div>
                            <div>7. 视频：体重到0.4kg倍数 + 观看1.5小时 + 记录额外5秒排尿次数</div>
                            <div className="text-gray-600">提示：运动与排尿要求会根据白天记录自动计算。</div>
                        </div>
                    </div>
                </div>
            );
        }

export default EveningPhase;
