// ===== 日照与一天的时间段 =====
// 他定居上海；我默认在广西南宁。两边虽然都用北京时间，
// 但经度和纬度不同，实际日出、日落会差几十分钟。
// 这里按日期计算当地太阳时间，再把一天分成：
// 深夜 / 清晨 / 上午 / 中午 / 下午 / 傍晚 / 晚上 / 深夜

const SOLAR_LOCATIONS = {
  him: { label: '上海', lat: 31.2304, lon: 121.4737, tz: 8 },
  me: { label: '广西（南宁）', lat: 22.8170, lon: 108.3665, tz: 8 }
};

const SOLAR_PERIOD_LABELS = {
  lateNight: '深夜',
  dawn: '清晨',
  morning: '上午',
  noon: '中午',
  afternoon: '下午',
  evening: '傍晚',
  night: '晚上'
};

function solarClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function solarLocation(placeId) {
  return SOLAR_LOCATIONS[placeId] || SOLAR_LOCATIONS.him;
}

function solarDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
}

// NOAA 近似算法；返回值都是“当地时间当天从 0 点起的分钟数”。
function solarTimes(date, placeId) {
  const place = solarLocation(placeId);
  const d = date instanceof Date ? date : new Date();
  const n = solarDayOfYear(d);
  const gamma = 2 * Math.PI / 365 * (n - 1 + (d.getHours() - 12) / 24);
  const eqTime = 229.18 * (
    0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
  );
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);

  const lat = place.lat * Math.PI / 180;
  const solarNoon = 720 - 4 * place.lon + place.tz * 60 - eqTime;
  const hourAngle = zenithDeg => {
    const z = zenithDeg * Math.PI / 180;
    const cosH = (Math.cos(z) - Math.sin(lat) * Math.sin(decl)) /
      (Math.cos(lat) * Math.cos(decl));
    return Math.acos(solarClamp(cosH, -1, 1)) * 180 / Math.PI;
  };

  const h0 = hourAngle(90.833);
  const h6 = hourAngle(96);
  return {
    solarNoon,
    sunrise: solarNoon - 4 * h0,
    sunset: solarNoon + 4 * h0,
    dawn: solarNoon - 4 * h6,
    dusk: solarNoon + 4 * h6
  };
}

// 一天的时间段边界。傍晚从日落前约 60 分钟开始，包含日落；
// 入夜取民用暮光结束（太阳落到地平线下 6°），所以夏天晚上来得晚、冬天来得早。
function solarPeriodRanges(date, placeId) {
  const t = solarTimes(date, placeId);
  const dawnEnd = t.sunrise + 30;
  const noonStart = t.solarNoon - 60;
  const noonEnd = t.solarNoon + 60;
  const eveningStart = Math.max(noonEnd, t.sunset - 60);
  const nightStart = Math.max(eveningStart + 30, t.dusk);
  const lateNightStart = 23 * 60;
  return [
    { key: 'lateNight', start: 0, end: t.dawn },
    { key: 'dawn', start: t.dawn, end: dawnEnd },
    { key: 'morning', start: dawnEnd, end: noonStart },
    { key: 'noon', start: noonStart, end: noonEnd },
    { key: 'afternoon', start: noonEnd, end: eveningStart },
    { key: 'evening', start: eveningStart, end: nightStart },
    { key: 'night', start: nightStart, end: lateNightStart },
    { key: 'lateNight', start: lateNightStart, end: 1440 }
  ];
}

function solarPeriodAt(date, placeId) {
  const d = date instanceof Date ? date : new Date(date || Date.now());
  const minutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  const ranges = solarPeriodRanges(d, placeId);
  for (const range of ranges) {
    if (minutes >= range.start && minutes < range.end) return range.key;
  }
  return 'lateNight';
}

function solarPeriodLabel(period) {
  return SOLAR_PERIOD_LABELS[period] || '';
}

function solarDateFromKey(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}

function solarPeriodAtClock(dateKey, time, placeId) {
  const d = solarDateFromKey(dateKey);
  const m = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (m) d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return solarPeriodAt(d, placeId);
}

function solarPeriodLabelAt(dateKey, time, placeId) {
  return solarPeriodLabel(solarPeriodAtClock(dateKey, time, placeId));
}

function solarClockText(minutes) {
  const total = Math.round(solarClamp(Number(minutes) || 0, 0, 1439));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// 给控制台看的：今天上海 / 广西的日出、日落和当前时间段。
function solarTodayReport() {
  const now = new Date();
  const build = placeId => {
    const t = solarTimes(now, placeId);
    return {
      地点: solarLocation(placeId).label,
      日出: solarClockText(t.sunrise),
      日落: solarClockText(t.sunset),
      当前: solarPeriodLabel(solarPeriodAt(now, placeId))
    };
  };
  return { 上海: build('him'), 广西: build('me') };
}
