import React, { useMemo } from 'react';
import { useGameContext } from '../context/GameContext';

const Navigation = () => {
  const {
    gameState,
    updateGameState,
    startNewDay,
    clearAllData,
    exportData,
    importData,
  } = useGameContext();

  const currentDayData = useMemo(() => {
    return gameState.dailyData.find(day => day.day === gameState.currentDay) || {};
  }, [gameState.dailyData, gameState.currentDay]);

  const handleFileImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const confirmImport = window.confirm(
        `📥 确认导入数据\n\n将要导入文件：${file.name}\n\n⚠️ 警告：导入将覆盖当前所有游戏数据！\n建议先导出当前数据作为备份。\n\n确定要继续导入吗？`
      );
      if (confirmImport) {
        importData(file);
      }
    };
    input.click();
  };

  const navItems = [
    { id: 'morning', label: '早间阶段', icon: '🌅', completed: currentDayData.morningCompleted },
    { id: 'daytime', label: '白天阶段', icon: '☀️', completed: currentDayData.daytimeCompleted },
    { id: 'evening', label: '晚间阶段', icon: '🌙', completed: currentDayData.eveningCompleted },
    { id: 'history', label: '历史记录', icon: '📊' },
    { id: 'statistics', label: '数据统计', icon: '📈' },
  ];

  return (
    <nav className="bg-white rounded-lg shadow-md mb-6">
      <div className="p-4">
        <div className="flex flex-wrap justify-between items-center mb-4">
          <div className="text-center lg:text-left">
            <span className="text-lg font-semibold text-gray-800">
              体重控制游戏 v2.0 - 第 {gameState.currentDay} 天
            </span>
            <span className="ml-2 text-sm text-gray-500">
              膀胱容量: {gameState.userProfile.bladderCapacity}L
            </span>
            <div className="mt-1">
              <span className="text-sm text-gray-600">今日进度: </span>
              <span className={`text-sm font-medium ${currentDayData.morningCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                早间{currentDayData.morningCompleted ? '✓' : '○'}
              </span>
              <span className={`text-sm font-medium ml-2 ${currentDayData.daytimeCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                白天{currentDayData.daytimeCompleted ? '✓' : '○'}
              </span>
              <span className={`text-sm font-medium ml-2 ${currentDayData.eveningCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                晚间{currentDayData.eveningCompleted ? '✓' : '○'}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-500">
              游戏源作者: 二律背反 / ryj233 · 游戏App制作者: yomo
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={startNewDay}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <span>🌅</span>
              <span>开启新一天</span>
            </button>
            <button
              onClick={exportData}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg flex items-center gap-2 relative group"
              title="导出游戏数据到本地文件"
            >
              <span>📤</span>
              <span>导出数据</span>
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-blue-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                💾 保存游戏数据到文件
              </div>
            </button>
            <button
              onClick={handleFileImport}
              className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg flex items-center gap-2 relative group"
              title="从本地文件导入游戏数据"
            >
              <span>📥</span>
              <span>导入数据</span>
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-purple-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                📂 从文件恢复游戏数据
              </div>
            </button>
            <button
              onClick={clearAllData}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-xl border-2 border-red-300 hover:border-red-400 flex items-center gap-2 relative group"
              title="危险操作：清空所有游戏数据"
            >
              <span>🗑️</span>
              <span>清空数据</span>
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-red-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                ⚠️ 危险操作：将删除所有数据
              </div>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => updateGameState({ currentPhase: item.id })}
              className={`px-4 py-2 rounded-lg transition-colors duration-200 flex items-center gap-2 relative ${
                gameState.currentPhase === item.id
                  ? 'bg-blue-500 text-white'
                  : item.completed
                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span>{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
              {item.completed && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs">✓</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
