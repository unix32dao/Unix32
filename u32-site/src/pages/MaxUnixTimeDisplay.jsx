import React, { useState, useEffect } from 'react';
import './MaxUnixTimeDisplay.css';

const MaxUnixTimeDisplay = () => {
  const maxUnixTime = 2147483647; // 最大 Unix 32 位时间戳
  const maxDate = new Date(maxUnixTime * 1000).toUTCString(); // 转换为 UTC 日期
  const [currentTime, setCurrentTime] = useState(Math.floor(Date.now() / 1000)); // 当前时间戳

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      if (now < maxUnixTime) {
        setCurrentTime(now); // 未达到最大值时更新
      } else {
        setCurrentTime(maxUnixTime); // 达到最大值时停止
        clearInterval(interval); // 清除定时器
      }
    }, 1000); // 每秒更新
    return () => clearInterval(interval); // 组件卸载时清理
  }, []);

  return (
    <div className="max-unix-time-display">
      <h1>最大 Unix 32 位时间戳</h1>
      <div className="time-box">
        <p className="time-header">当前时间戳</p>
        <div className="time-content">
          <span className="scifi-text">{currentTime}</span>
        </div>
        <p className="time-footer">对应日期: {maxDate}</p>
      </div>
    </div>
  );
};

export default MaxUnixTimeDisplay;