/**
 * 布施護持的示範內容。與大嶼山羌山觀音寺確認合作前，不收款、不顯示任何戶口資料。
 * 寺方提供資料後：填寫 TEMPLE、項目與金額，再把 OPEN 改為 true。
 */
export const OPEN = false;
export const TEMPLE = { name: '羌山觀音寺', legal: '', fps: '', receipt: '' };

export const FUNDS = [
  { id: 'gy', date: '2027-03-26', t: '觀音菩薩聖誕', items: [{ t: '供花', s: '以鮮花莊嚴佛前' }, { t: '供燈', s: '點亮佛前明燈' }, { t: '供齋', s: '供養大眾素齋' }] },
  { id: 'fd', date: '2027-05-13', t: '佛誕浴佛', items: [{ t: '浴佛供養', s: '護持浴佛所需' }, { t: '供花', s: '以鮮花莊嚴佛前' }, { t: '供燈', s: '點亮佛前明燈' }] },
  { id: 'yl', date: '2027-08-16', t: '盂蘭盆供', items: [{ t: '供僧', s: '供養僧眾日常所需' }, { t: '普度供品', s: '護持法會供品' }, { t: '超薦牌位', s: '為先人立牌位', fee: true }] },
  { id: 'yr', date: '', t: '寺院護持', items: [{ t: '寺院修繕', s: '維修殿堂與設施' }, { t: '印經流通', s: '印製經書結緣' }, { t: '日常運作', s: '護持道場日用' }] },
];
export const giveOn = (day) => FUNDS.find((f) => f.date === day)?.id;
