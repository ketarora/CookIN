import { useApp } from '../app/store';
import { ARTICLES } from '../app/data';
import Icon from '../components/Icon';
import TopBar from '../components/TopBar';

/** Learn — short, plain-language nutrition content that routes back to cooking. */
export default function ArticlesScreen() {
  const { back, openArticle } = useApp();
  const [featured, ...rest] = ARTICLES;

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

      <TopBar title="Learn" onBack={back} right={<span className="pill pill--soft pill--md">4 min reads</span>} />

      <div className="body">
        <div className="pad">
          <button type="button" className="feature" onClick={() => openArticle(featured.id)}>
            <img src={featured.image} alt="" className="feature__img" />
            <span className="feature__body">
              <span className="micro feature__meta">
                {featured.readMinutes} min read · Nutrition basics
              </span>
              <span className="feature__title">{featured.title}</span>
              <span className="small feature__excerpt">{featured.excerpt}</span>
              <span className="link">
                Read the piece <Icon name="arrow-right" size={13} />
              </span>
            </span>
          </button>
        </div>

        <div className="pad section">
          {rest.map((article) => (
            <button type="button" key={article.id} className="article-row" onClick={() => openArticle(article.id)}>
              <img src={article.image} alt="" className="article-row__img" />
              <span className="article-row__copy">
                <span className="article-row__title">{article.title}</span>
                <span className="micro">{article.readMinutes} min read</span>
              </span>
              <Icon name="chevron-right" size={15} />
            </button>
          ))}
        </div>

        <div className="pad section">
          <div className="learn-cta">
            <p className="h3">Reading is good. Cooking is better.</p>
            <p className="small">Every article ends with something you can actually make tonight.</p>
          </div>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
