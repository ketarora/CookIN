import { Fragment } from 'react';
import { useApp } from '../app/store';
import { articleById } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Renders **highlighted** phrases as lime-marked emphasis, as in the deck. */
function renderParagraph(text: string) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="hl">
        {part}
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/** Article reader with a hard CTA back into recipes. */
export default function ArticleDetailScreen() {
  const { state, back, go } = useApp();
  const article = articleById(state.activeArticleId);

  return (
    <div className="scene scene--push">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="body">
        <div className="article__hero">
          <img src={article.image} alt="" className="photo" />
          <button type="button" className="round-icon article__back" onClick={back} aria-label="Go back">
            <Icon name="chevron-left" size={19} />
          </button>
        </div>

        <div className="pad article">
          <p className="micro article__meta">{article.readMinutes} min read · Nutrition basics</p>
          <h1 className="display article__title">{article.title}</h1>
          <div className="article__rule" />
          {article.body.map((paragraph) => (
            <p className="article__p" key={paragraph}>
              {renderParagraph(paragraph)}
            </p>
          ))}

          <div className="article__cta">
            <p className="h3">Hungry now?</p>
            <p className="small">Turn this into dinner with what is already in your kitchen.</p>
            <Btn block icon="search" onClick={() => go('discover')}>
              Find healthy recipes
            </Btn>
          </div>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
