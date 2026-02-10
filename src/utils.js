
// Game State and Utilities

export const initialGameState = {
    currentDay: 1,
    userProfile: {
        name: "玩家",
        bladderCapacity: 1.1, // 默认膀胱容量1.1L
        weight: 50.0, // 默认体重
        height: 165 // 默认身高
    },
    dailyData: [], // 存储每一天的数据
    currentPhase: 'morning', // morning, daytime, evening, history, statistics
    reliefHistory: [], // 救济奖励历史
    history: [] // 统计页使用的历史摘要
};

export const Utils = {
    // 计算e值 (B列)
    calculateEValue: (bladderCapacity) => {
        // 按源项目分段规则
        if (bladderCapacity > 1.6) return 0.5;
        if (bladderCapacity > 1.2) return 0.4;
        if (bladderCapacity > 0.9) return 0.3;
        return 0.2;
    },

    // 计算晨尿合格情况 (J列)
    calculateMorningUrineValid: (morningWeight, afterUrineWeight, tValue) => {
        const urineAmount = (Number(morningWeight) || 0) - (Number(afterUrineWeight) || 0);
        return (urineAmount + (Number(tValue) || 0)) > 0.6 ? 1 : 0;
    },

    // 计算体重控制合格情况 (K列)
    calculateWeightControlValid: (currentDay, currentAfterUrineWeight, previousAfterUrineWeight) => {
        if (currentDay === 1) return 1;
        if (previousAfterUrineWeight === null || previousAfterUrineWeight === undefined) return 0;
        return (previousAfterUrineWeight - currentAfterUrineWeight) >= 0.2 ? 1 : 0;
    },

    // 计算t值 (O列)
    calculateTValue: (currentDay, previousTValue, morningUrineValid) => {
        if (currentDay === 1) return 0;
        return (Number(previousTValue) || 0) + (morningUrineValid === 0 ? 0.1 : -0.1);
    },

    // 计算c1值 (L列)
    calculateC1Value: (currentDay, previousAVValue) => {
        if (currentDay === 1) return 0;
        return previousAVValue || 0;
    },

    // 计算c2值 (N列)
    calculateC2Value: (morningUrineValid, weightControlValid, c1Value) => {
        return (morningUrineValid === 0 ? 1 : 0) + (weightControlValid === 0 ? 1 : 0) + (Number(c1Value) || 0);
    },

    // 计算c3值 (R列) - 支持两种调用
    calculateC3Value: (c2Value, morningLeakCount, morningClimaxCount) => {
        // 兼容旧签名：传入(leak, climax)
        if (morningClimaxCount === undefined) {
            return (Number(c2Value) || 0) * 2 + (Number(morningLeakCount) || 0) * 3;
        }
        return (Number(c2Value) || 0) + (Number(morningLeakCount) || 0) * 2 + (Number(morningClimaxCount) || 0) * 3;
    },

    // 计算c4值 (AA列)
    calculateC4Value: (c3Value, daytimeLeakCount, daytimeClimaxCount) => {
        return c3Value + (daytimeLeakCount * 2) + (daytimeClimaxCount * 3);
    },

    // 计算d1值 (X列) - 支持新旧两种模式
    calculateD1Value: (measureCount, urineCount, waterCount, dValue) => {
        // 新公式：measure - urine*2 - water*2 + d
        if (waterCount !== undefined) {
            return (Number(measureCount) || 0) - (Number(urineCount) || 0) * 2 - (Number(waterCount) || 0) * 2 + (Number(dValue) || 0);
        }
        // 旧公式兼容
        return (Number(measureCount) || 0) + Math.floor((Number(urineCount) || 0) / 3);
    },

    // 计算e1值 (Y列) - 支持新旧两种模式
    calculateE1Value: (eValue, urineCount) => {
        // 新公式：e + 0.1 * 排尿次数
        if (urineCount !== undefined) {
            return (Number(eValue) || 0) + 0.1 * (Number(urineCount) || 0);
        }
        // 旧公式兼容
        return (Number(eValue) || 0) + (Number(urineCount) || 0) * 0.1;
    },

    // 无体重秤模式：验证饮水是否在三线范围内
    validateBottleLineRange: (drinkAmount) => {
        const targetRange = { min: 200, max: 300 };
        return drinkAmount >= targetRange.min && drinkAmount <= targetRange.max;
    },

    // 无体重秤模式：计算称重次数
    calculateNoScaleWeighings: (drinkingRecords, urineRecords) => {
        let totalWeighings = 0;
        (drinkingRecords || []).forEach(record => {
            const amountMl = (record.drinkAmount || 0) * 1000;
            if (!Utils.validateBottleLineRange(amountMl)) {
                totalWeighings += 3;
            }
        });
        (urineRecords || []).forEach(record => {
            if (Utils.validateUrineTimeInFirstMinute(record.time)) {
                totalWeighings += 3;
            } else {
                totalWeighings += 6;
            }
        });
        return totalWeighings;
    },

    // 无体重秤模式：估算饮水量（基于500ml瓶子）
    estimateDrinkAmount: (bottleCount, averagePerBottle = 0.25) => {
        return (Number(bottleCount) || 0) * averagePerBottle;
    },

    // 计算早间任务1数量 (F列)
    calculateMorningTask1Count: (currentDay, previousC1Value) => {
        if (currentDay === 1) return 0;
        const c1Value = Number(previousC1Value) || 0;
        return Math.round(c1Value * 5);
    },

    // 计算早间任务2数量 (H列)
    calculateMorningTask2Count: (currentDay, c1Value) => {
        const c1 = Number(c1Value) || 0;
        return Math.round(c1 + 1);
    },

    // 仰卧起坐数量 (AE列)
    calculateSitUps: (c4Value) => {
        return Math.round(40 + (20 * (Number(c4Value) || 0)));
    },

    // 坐位体前屈时间 (AF列)
    calculateSitAndReach: (c4Value) => {
        return 5 + ((Number(c4Value) || 0) * 2);
    },

    // 左右高抬腿次数 (AG列)
    calculateLeftRightHighKnee: (c4Value) => {
        return Math.round(15 + (10 * (Number(c4Value) || 0)));
    },

    // 卷腹次数 (AH列)
    calculateRollUp: (leftRightHighKneeCount) => {
        return Math.round((Number(leftRightHighKneeCount) || 0) + 5);
    },

    // 需完成任务数 (AI列)
    calculateRequiredTaskCount: (d1Value) => {
        return Math.round((Number(d1Value) || 0) * 2);
    },

    // 晚间1步饮水 (AC列)
    calculateEveningWater1: (bladderCapacity) => {
        return (Number(bladderCapacity) || 0) * 0.5;
    },

    // 晚间2步饮水 (AD列)
    calculateEveningWater2: (e1Value) => {
        return 0.3 * (Number(e1Value) || 0);
    },

    // 计算d2值 (AL列)
    calculateD2Value: (totalTasksRequired, finalCompletedTasks) => {
        const required = Number(totalTasksRequired) || 0;
        const completed = Number(finalCompletedTasks) || 0;
        return (required - completed) / 2;
    },

    // 计算c5值 (AM列)
    calculateC5Value: (forwardBendMinutes) => {
        const minutes = Number(forwardBendMinutes) || 0;
        return (minutes - 5) / 2;
    },

    // 计算c6值 (AN列) - 修正公式
    calculateC6ValueCorrect: (d2Value, c5Value) => {
        const d2 = Number(d2Value) || 0;
        const c5 = Number(c5Value) || 0;
        return Math.ceil(d2 / 3) + c5;
    },

    // 计算c6值 (AN列) - 兼容命名
    calculateC6Value: (d2Value, c5Value) => {
        const d2 = Number(d2Value) || 0;
        const c5 = Number(c5Value) || 0;
        return Math.ceil(d2 / 3) + c5;
    },

    // 计算按压小腹次数 (AO列)
    calculateAbdominalPressCount: (c6Value) => {
        return Math.round(5 + (Number(c6Value) || 0));
    },

    // 计算排尿总时间 (AQ列)
    calculateUrineTime: (toiletWeightDecimal, eValue, abdominalPressCount) => {
        return 20 + toiletWeightDecimal - (10 * eValue) + (2 * abdominalPressCount);
    },

    // 计算排尿总时间 (AQ列) - 兼容命名
    calculateTotalUrineTime: (weightDecimal, eValue, abdominalPressCount) => {
        return 20 + weightDecimal - (10 * eValue) + (2 * abdominalPressCount);
    },

    // 计算排尿停顿时间 (AS列)
    calculateUrinePauseTime: (c6Value) => {
        return Math.round(1 + (Number(c6Value) || 0));
    },

    // 计算每30分钟排尿时间 (AU列)
    calculateEvery30MinUrineTime: (c6Value) => {
        const c6 = Number(c6Value) || 0;
        return Math.round(7 + ((6 - c6) > 0 ? (10 - c6) : 0));
    },

    // 计算d6值 (AY列)
    calculateD6Value: (extraUrineCount) => {
        return extraUrineCount * 2;
    },

    // 计算d值 (AJ列)
    calculateDValue: (currentDay, previousD6Value) => {
        if (currentDay === 1) return 0;
        return previousD6Value || 0;
    },

    // 计算c+值 (BB列)
    calculateCPlusValue: (challengeLevel, challengeSuccess) => {
        const level = Number(challengeLevel) || 0;
        if (!level || challengeSuccess === null || challengeSuccess === undefined) return 0;
        const success = challengeSuccess ? 1 : 0;
        return (1 + level - 0.5) * success;
    },

    // 计算距离掷骰子差值 (AV列)
    calculateDiceGap: (c6Value, cPlusValue) => {
        const c6 = Number(c6Value) || 0;
        const cPlus = Number(cPlusValue) || 0;
        const gap = c6 - 1 - cPlus;
        if (gap < 0) return 0;
        if (gap === 0) return 1;
        return Math.round(gap);
    },

    // 是否能掷骰子 (AW列)
    calculateCanRollDice: (diceGap) => {
        return diceGap === 0 ? 1 : 0;
    },

    // 挑战成功奖励 (BB列) - 兼容命名
    calculateChallengePlus: (challengeNumber, challengeSuccess) => {
        const level = Number(challengeNumber) || 0;
        if (!level || level < 1 || level > 7) return 0;
        const success = challengeSuccess ? 1 : 0;
        return (1 + level - 0.5) * success;
    },

    // 检查白天数据完整性 (防作弊) - 兼容HTML与当前结构
    checkDaytimeRecordCompleteness: (daytimeData) => {
        if (!daytimeData) return false;

        // HTML结构：stage1/stage2
        if (daytimeData.stage1 || daytimeData.stage2) {
            const stage1 = daytimeData.stage1 || {};
            const stage2 = daytimeData.stage2 || {};
            const hasUrineRecords = (stage1.urineCount !== undefined && stage1.urineCount !== '') ||
                (stage1.urineVolume !== undefined && stage1.urineVolume !== '');
            const hasWaterRecords = (stage1.waterAmount !== undefined && stage1.waterAmount !== '') ||
                (stage1.waterCount !== undefined && stage1.waterCount !== '');
            const hasWeightRecords = stage1.weightMeasureCount !== undefined && stage1.weightMeasureCount !== '';
            const hasLeakRecords = stage2.leakCount !== undefined && stage2.leakCount !== '';
            const completedRecords = [hasUrineRecords, hasWaterRecords, hasWeightRecords, hasLeakRecords].filter(Boolean).length;
            return completedRecords >= 3;
        }

        // 当前结构：drinkingRecords/urineRecords
        const hasUrineRecord = daytimeData.urineRecords && daytimeData.urineRecords.length > 0;
        const hasDrinkRecord = daytimeData.drinkingRecords && daytimeData.drinkingRecords.length > 0;
        const hasLeakRecord = daytimeData.daytimeLeakCount !== undefined;
        return hasUrineRecord && hasDrinkRecord && hasLeakRecord;
    },

    // 计算是否能掷骰子 (AW列) - 增加数据检查
    calculateCanRollDiceWithDataCheck: (diceGap, daytimeData) => {
        // 1. 检查数值条件
        const isValueQualified = diceGap === 0; // AV列必须为0
        
        // 2. 检查数据完整性
        const isDataComplete = Utils.checkDaytimeRecordCompleteness(daytimeData);
        
        // 两个条件都满足才能掷骰子
        return (isValueQualified && isDataComplete) ? 1 : 0;
    },

    // 获取骰子结果描述
    getDiceResultDescription: (diceRoll) => {
        const descriptions = {
            1: "edge3次后高潮",
            2: "edge1次",
            3: "no touch到明早",
            4: "ruin1次",
            5: "边看视频边edge3次",
            6: "高潮1次后edge3次"
        };
        return descriptions[diceRoll] || "未知结果";
    },

    // 计算骰子带来的edge次数
    calculateDiceEdgeCount: (diceRoll) => {
        if (!diceRoll) return 0;
        const map = {
            1: 3,
            2: 1,
            3: 0,
            4: 0, // ruin不算edge
            5: 3,
            6: 3
        };
        return map[diceRoll] || 0;
    },

    // 计算骰子带来的高潮次数
    calculateDiceClimaxCount: (diceRoll) => {
        if (!diceRoll) return 0;
        const map = {
            1: 1,
            2: 0,
            3: 0,
            4: 0,
            5: 0,
            6: 1
        };
        return map[diceRoll] || 0;
    },

    // 计算今日总edge次数 (BC列)
    calculateTodayEdgeCount: (currentDayData) => {
        if (!currentDayData) return 0;
        
        const morning = currentDayData.morningLeakCount || 0; // 早间漏尿算edge
        const daytime = currentDayData.daytimeLeakCount || 0; // 白天漏尿算edge
        const evening = currentDayData.eveningLeakCount || 0; // 晚间漏尿算edge
        
        // 骰子系统带来的edge
        let diceEdge = 0;
        if (currentDayData.awValue === 1 && currentDayData.diceRollResult) {
            diceEdge = Utils.calculateDiceEdgeCount(currentDayData.diceRollResult);
        } else if (currentDayData.stage7?.diceRoll && currentDayData.awValue === 1) {
            diceEdge = Utils.calculateDiceEdgeCount(currentDayData.stage7.diceRoll);
        } else if (currentDayData.awValue && currentDayData.avValue === 1) {
            // 兼容源项目逻辑
            diceEdge = Utils.calculateDiceEdgeCount(currentDayData.awValue);
        }
        
        return morning + daytime + evening + diceEdge;
    },

    // 计算今日总高潮次数 (BE列)
    calculateTodayClimaxCount: (currentDayData) => {
        if (!currentDayData) return 0;
        
        const morning = currentDayData.morningClimaxCount || 0;
        const daytime = currentDayData.daytimeClimaxCount || 0;
        const evening = currentDayData.eveningClimaxCount || 0;
        
        // 骰子系统带来的高潮
        let diceClimax = 0;
        if (currentDayData.awValue === 1 && currentDayData.diceRollResult) {
            diceClimax = Utils.calculateDiceClimaxCount(currentDayData.diceRollResult);
        } else if (currentDayData.stage7?.diceRoll && currentDayData.awValue === 1) {
            diceClimax = Utils.calculateDiceClimaxCount(currentDayData.stage7.diceRoll);
        } else if (currentDayData.awValue && currentDayData.avValue === 1) {
            diceClimax = Utils.calculateDiceClimaxCount(currentDayData.awValue);
        }
        
        return morning + daytime + evening + diceClimax;
    },

    // 计算累计Edge次数 (BD列)
    calculateTotalEdgeCount: (dailyData, currentDay) => {
        let total = 0;
        // 遍历所有天数（包括今天）
        Object.values(dailyData).forEach(day => {
            if (day.day <= currentDay) {
                total += (day.bcValue || 0);
            }
        });
        return total;
    },

    // 计算累计高潮次数 (BF列)
    calculateTotalClimaxCount: (dailyData, currentDay) => {
        let total = 0;
        Object.values(dailyData).forEach(day => {
            if (day.day <= currentDay) {
                total += (day.beValue || 0);
            }
        });
        return total;
    },

    // 计算Cou值 (BG列)
    calculateCouValue: (dailyData, currentDay) => {
        // 前3天固定为0
        if (currentDay <= 3) return 0;

        // 按源项目：统计连续4天高潮总数
        let totalClimaxInLast4Days = 0;
        for (let i = 0; i < 4; i++) {
            const dayNum = currentDay - i;
            if (dayNum >= 1) {
                const dayData = Object.values(dailyData).find(d => d.day === dayNum);
                totalClimaxInLast4Days += (dayData?.beValue || 0);
            }
        }

        return totalClimaxInLast4Days === 0 ? 1 : 0;
    },

    // 计算特殊救济奖励 (BH列)
    calculateSpecialReliefReward: (dailyData, currentDay, couValue) => {
        // 前3天固定为0
        if (currentDay <= 3) return 0;
        
        // 必须cou=1
        if (couValue !== 1) return 0;

        // 按源项目：统计连续4天edge总数
        let totalEdgeInLast4Days = 0;
        for (let i = 0; i < 4; i++) {
            const dayNum = currentDay - i;
            if (dayNum >= 1) {
                const dayData = Object.values(dailyData).find(d => d.day === dayNum);
                totalEdgeInLast4Days += (dayData?.bcValue || 0);
            }
        }

        return totalEdgeInLast4Days > 30 ? 1 : 0;
    },

    // 计算救济饮水量 (BK列)
    calculateReliefDrinkAmount: (bladderCapacity) => {
        return (bladderCapacity / 1.5) + 0.2;
    },

    // 计算救济饮水量 (BK列) - 兼容命名
    calculateReliefWaterAmount: (bladderCapacity) => {
        return (bladderCapacity / 1.5) + 0.2;
    },

    // 计算表现判断 (AV列) - 0差1好
    calculatePerformanceRating: (morningData, daytimeData, eveningData) => {
        let score = 0;
        let totalChecks = 0;

        if (morningData) {
            totalChecks += 2;
            if (morningData.morningUrineValid === 1) score += 1;
            if (morningData.weightControlValid === 1) score += 1;
        }

        if (daytimeData) {
            totalChecks += 3;
            if ((daytimeData.totalDrinkAmount ?? 0) >= 2.0) score += 1;
            if ((daytimeData.daytimeLeakCount ?? 0) === 0) score += 1;
            if ((daytimeData.daytimeClimaxCount ?? 0) === 0) score += 1;
        }

        if (eveningData) {
            totalChecks += 3;
            if ((eveningData.eveningLeakCount ?? 0) === 0) score += 1;
            if ((eveningData.eveningClimaxCount ?? 0) === 0) score += 1;
            const completionRate = (eveningData.stage4?.finalCompletedTasks || 0) /
                (eveningData.stage4?.totalTasksRequired || 0);
            if (completionRate >= 0.8) score += 1;
        }

        const performanceRate = totalChecks > 0 ? score / totalChecks : 0;
        return performanceRate >= 0.6 ? 1 : 0;
    },

    // 验证排尿时间是否在每小时前1分钟
    validateUrineTimeInFirstMinute: (timeStr) => {
        if (!timeStr) return false;
        try {
            // 支持 "14:00" 或 "14:00:25" 格式
            const parts = timeStr.split(':');
            if (parts.length < 2) return false;
            const minute = parseInt(parts[1]);
            return minute === 0;
        } catch (e) {
            return false;
        }
    },

    // 估算排尿量
    estimateUrineAmount: (intensity) => {
        const map = {
            'light': 0.1,
            'medium': 0.2,
            'heavy': 0.3,
            'full': 0.4
        };
        return map[intensity] || 0.2;
    },

    // 验证体重是否为0.4kg倍数
    validateMultipleOf04kg: (weight) => {
        if (!weight && weight !== 0) return false;
        const rounded = Math.round(weight * 10) / 10;
        const remainder = (rounded * 10) % 4;
        return remainder === 0;
    },

    // 获取最近的0.4kg倍数建议
    getNearestMultipleOf04kg: (weight) => {
        if (!weight && weight !== 0) return { lower: 0, upper: 0 };
        const rounded = Math.round(weight * 10) / 10;
        const lower = Math.floor(rounded * 10 / 4) * 4 / 10;
        const upper = Math.ceil(rounded * 10 / 4) * 4 / 10;
        return { lower, upper };
    },

    // 获取挑战配置
    getChallengeConfig: (level) => {
        const configs = {
            1: { name: "体重记录精度", difficulty: "低", risk: "低", color: "green", description: "连续3次称重误差<0.05kg" },
            2: { name: "憋尿稳定性", difficulty: "低", risk: "低", color: "green", description: "晨尿量控制在合理范围内" },
            3: { name: "水量平衡", difficulty: "中", risk: "中", color: "yellow", description: "饮水量与排尿量差值<0.3L" },
            4: { name: "完美时间", difficulty: "中", risk: "中", color: "yellow", description: "所有排尿都在计划时间±2分钟内" },
            5: { name: "零违规", difficulty: "高", risk: "中", color: "orange", description: "零漏尿+零高潮+任务100%完成" },
            6: { name: "极限憋尿", difficulty: "高", risk: "高", color: "orange", description: "排尿次数减少到最低安全限度" },
            7: { name: "个人突破", difficulty: "极高", risk: "高", color: "red", description: "在某项指标上创造个人纪录" }
        };
        return configs[level] || null;
    },

    // 获取挑战项目描述
    getChallengeDescription: (challengeLevel) => {
        const challenges = {
            1: "忍耐增强：全程不碰触下体",
            2: "膀胱控制：额外饮水50%膀胱容量",
            3: "时间挑战：延长排尿等待10分钟",
            4: "运动强化：所有运动项目+50%",
            5: "精神集中：冥想憋尿20分钟",
            6: "极限忍耐：膀胱容量1.5倍饮水",
            7: "终极考验：结合以上所有挑战"
        };
        return challenges[challengeLevel] || "未知挑战";
    },

    // 挑战1：体重记录精度挑战
    validateChallenge1: (weighingRecords) => {
        if (!weighingRecords || weighingRecords.length < 3) return false;
        const [w1, w2, w3] = weighingRecords;
        return Math.abs(w1 - w2) < 0.05 && Math.abs(w2 - w3) < 0.05 && Math.abs(w1 - w3) < 0.05;
    },

    // 挑战2：憋尿稳定性挑战（动态计算）
    validateChallenge2: (urineAmount, bladderCapacity, intensity = 2) => {
        const minRange = bladderCapacity * 0.45;
        const maxRange = bladderCapacity * 0.75;
        const idealValue = bladderCapacity * 0.60;

        const intensityFactor = [1.5, 1.0, 0.7, 0.5][intensity - 1] || 1.0;
        const adjustedRange = idealValue * intensityFactor;

        const finalMin = Math.max(idealValue - adjustedRange, minRange);
        const finalMax = Math.min(idealValue + adjustedRange, maxRange);

        return urineAmount >= finalMin && urineAmount <= finalMax;
    },

    // 挑战3：水量平衡挑战
    validateChallenge3: (totalWaterAmount, totalUrineAmount) => {
        return Math.abs(totalWaterAmount - totalUrineAmount) < 0.3;
    },

    // 挑战4：完美时间挑战
    validateChallenge4: (timeDeviations) => {
        if (!timeDeviations || timeDeviations.length === 0) return false;
        return Math.max(...timeDeviations) <= 2;
    },

    // 挑战5：零违规挑战
    validateChallenge5: (violations, taskCompletionRate) => {
        const totalViolations = violations.morningLeak + violations.morningClimax +
            violations.daytimeLeak + violations.daytimeClimax;
        return totalViolations === 0 && taskCompletionRate >= 1.0;
    },

    // 挑战6：极限憋尿挑战
    validateChallenge6: (actualUrineCount, totalWaterAmount, bladderCapacity) => {
        const minSafeCount = Math.max(2, Math.round(totalWaterAmount / bladderCapacity));
        return actualUrineCount <= minSafeCount && actualUrineCount >= 2;
    },

    // 挑战7：个人突破挑战
    validateChallenge7: (currentValue, historicalBest, breakthroughType) => {
        switch (breakthroughType) {
            case 1:
            case 2:
            case 3:
                return currentValue > historicalBest;
            case 4:
                return currentValue === true;
            default:
                return false;
        }
    },

    formatDate: (date) => {
        const d = new Date(date);
        return `${d.getMonth() + 1}.${d.getDate().toString().padStart(2, '0')}`;
    },

    formatTime: (date) => {
        const d = new Date(date);
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    },
    
    // 导出数据
    exportData: (data) => {
        const dataStr = JSON.stringify(data);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = `weight_control_data_${new Date().toLocaleDateString()}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }
};

export const StorageManager = {
    save: (key, data) => {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error("保存失败", e);
            alert("保存失败，可能是存储空间不足");
        }
    },
    load: (key) => {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error("读取失败", e);
            return null;
        }
    },
    remove: (key) => {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error("删除失败", e);
        }
    }
};
