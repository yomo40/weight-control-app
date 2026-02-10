import React from 'react';
import { useGameContext } from '../context/GameContext';
import MorningPhase from './MorningPhase';
import DaytimePhase from './DaytimePhase';
import EveningPhase from './EveningPhase';
import HistoryPhase from './HistoryPhase';
import StatisticsPhase from './StatisticsPhase';
import Navigation from './Navigation';

const MainContent = () => {
    const { gameState } = useGameContext();

    const renderPhase = () => {
        switch (gameState.currentPhase) {
            case 'morning':
                return <MorningPhase />;
            case 'daytime':
                return <DaytimePhase />;
            case 'evening':
                return <EveningPhase />;
            case 'history':
                return <HistoryPhase />;
            case 'statistics':
                return <StatisticsPhase />;
            default:
                return <MorningPhase />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 pb-20">
            <header className="bg-blue-600 text-white p-4 shadow-md sticky top-0 z-10">
                <div className="max-w-md mx-auto flex justify-between items-center">
                    <div className="leading-tight">
                        <h1 className="text-xl font-bold">体重控制游戏 2.0</h1>
                        <div className="text-xs text-blue-100">v0.9.3</div>
                        <div className="text-xs text-blue-100">源作者: 二律背反 / ryj233 · App制作者: yomo</div>
                    </div>
                    <div className="text-sm">
                        Day {gameState.currentDay}
                    </div>
                </div>
            </header>

            <main className="container mx-auto pt-4">
                {/* 健康警告 */}
                <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4 mx-4 md:mx-0 rounded-r-lg shadow-sm">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-red-700">
                                <strong>健康提醒：</strong>本游戏仅供娱乐，请根据身体状况合理参与，出现不适立即停止并咨询医生
                            </p>
                        </div>
                    </div>
                </div>
                {/* 数据暂存说明 */}
                <div className="bg-blue-50 border-l-4 border-blue-400 p-3 mb-4 mx-4 md:mx-0 rounded-r-lg shadow-sm">
                    <div className="text-sm text-blue-700">
                        数据暂存说明：您输入的任意内容都会自动缓存，下一次打开应用会自动加载，
                        即使当前阶段未完成或未手动保存也不会丢失。
                    </div>
                </div>

                {renderPhase()}
            </main>

            <Navigation />
        </div>
    );
};

export default MainContent;


