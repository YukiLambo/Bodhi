import { BookOpenText, PenLine } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Cover from './Cover';
import Sheet from './Sheet';

/** 文章閱讀 */
export default function ArticleSheet({ article, onClose }) {
  const { go } = useApp();
  if (!article) return null;
  const leave = (...to) => {
    onClose();
    go(...to);
  };
  return (
    <Sheet open onClose={onClose} tall eyebrow={`${article.group === 'psych' ? '正向佛學心理學' : '佛教文章'}，${article.readTime} 分鐘`} title={article.title}>
      <Cover id={article.id} lines={article.cover} className="mb-5 w-full rounded-[20px]" wide />
      <div className="space-y-4">
        <p className="text-t17 font-medium leading-sutra">{article.summary}</p>
        {article.content.map((p, i) => <p key={i} className="text-t16 leading-[1.9]">{p}</p>)}
        <p className="pt-3 text-t13 text-mute">{article.source}</p>
        <p className="text-t13 text-mute">文章由 AI 協助撰寫，供日常參考，不能代替法師講解或專業心理輔導。</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button className="btn-primary" onClick={() => leave('home', { prompt: `讀完〈${article.title}〉，我想到生活中的哪件事？`, from: article.group === 'psych' ? '正向佛學心理學' : '佛教文章' })}><PenLine size={17} /> 寫下讀後心得</button>
          {article.open && <button className="btn-ghost" onClick={() => leave('scriptures', article.open)}><BookOpenText size={17} /> 閱讀原典</button>}
        </div>
      </div>
    </Sheet>
  );
}
