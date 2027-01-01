import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import Seal from '../components/Seal';
import { loadCatalog } from '../lib/cbeta';
import credits from '../data/credits.json';

const Out = ({ href, children }) => <a className="btn-ghost" href={href} target="_blank" rel="noreferrer">{children} <ExternalLink size={14} className="icon" /></a>;

/** 關於：全 App 只在此處說明經文來源與授權（授權條款要求標明，不可刪去） */
export default function About() {
  const { back } = useApp();
  const [version, setVersion] = useState('');
  useEffect(() => {
    loadCatalog().then((c) => setVersion(c.version), () => {});
  }, []);
  return (
    <div className="space-y-4 pb-6">
      <PageHeader title="關於菩提" onBack={() => back('mine')} />
      <section className="card flex items-center gap-4 text-t15 leading-body">
        <Seal className="h-16 w-16 shrink-0" />
        <p>菩提 Bodhi 是學佛與自我覺察的日常伴侶。可透過瀏覽器「加入主畫面」安裝，離線亦可使用。</p>
      </section>
      <section className="card space-y-3 text-t15 leading-body">
        <h2 className="text-t19">經文來源與授權</h2>
        <p>經典原文、古德註疏與古籍辭典取自財團法人佛教電子佛典基金會（CBETA）的電子佛典{version && `，${version} 版`}。</p>
        <p>依創用 CC「姓名標示－非商業性－相同方式分享 4.0 國際」（CC BY-NC-SA 4.0）授權使用，僅限非營利用途。</p>
        <p>本 App 只轉換了檔案格式以便閱讀，經文文字未作更動；正文採 CBETA 校訂用字，原書用字見校注。導讀選段的分段與標題為本 App 所加。</p>
        <p>印順法師、太虛大師、演培法師與呂澂的著作不屬上述授權，本 App 只列目錄，不收全文。</p>
        <div className="flex flex-wrap gap-2">
          <Out href="https://www.cbeta.org/copyright">CBETA 版權宣告</Out>
          <Out href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant">授權條款</Out>
          <Out href="https://cbetaonline.dila.edu.tw/">CBETA 線上閱讀</Out>
        </div>
        <details>
          <summary className="flex min-h-[44px] cursor-pointer items-center font-medium text-dai">電子佛典的資料提供者（{credits.length}）</summary>
          <p className="text-t14 text-mute">{credits.join('、')}</p>
        </details>
      </section>
      <section className="card text-t15 leading-body text-mute">
        <p>白話、註釋、見解、典籍簡介與佛學心理學短文為導讀性質的現代詮釋，僅供學習與自我覺察參考，不能取代專業心理諮商或醫療。若情緒長期困擾，請尋求專業協助。</p>
      </section>
    </div>
  );
}
