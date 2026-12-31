import Sheet from './Sheet';
import { glossaryByTerm } from '../lib/glossary';

export default function GlossarySheet({ term, onClose }) {
  const g = term ? glossaryByTerm[term] : null;
  return (
    <Sheet open={!!g} onClose={onClose} eyebrow="名詞辭典" title={g?.term}>
      {g && (
        <div className="space-y-4">
          <div className="num text-t14 text-mute">{g.pinyin}</div>
          <p className="text-t15 leading-body">{g.explanation}</p>
        </div>
      )}
    </Sheet>
  );
}
