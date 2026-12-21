import { useLanguage } from '../context/LanguageContext.jsx';
import './LisSkinsPartner.css';

// Temporarily disabled at the site owner's request. Re-enable here to restore all placements.
const LIS_SKINS_ENABLED = false;
const referralUrl = 'https://lis-skins.com/?rf=5646085';
const copy = {
  "ru": [
    "Реклама",
    "Покупка и продажа скинов CS2",
    "Открой маркет игровых предметов.",
    "Перейти на LIS-SKINS"
  ],
  "en": [
    "Advertisement",
    "Buy and sell CS2 skins",
    "Discover the in-game item marketplace.",
    "Explore LIS-SKINS"
  ],
  "de": [
    "Werbung",
    "CS2-Skins kaufen und verkaufen",
    "Entdecke den Marktplatz für In-Game-Items.",
    "Zu LIS-SKINS"
  ],
  "pt": [
    "Publicidade",
    "Compra e venda de skins CS2",
    "Descobre o mercado de itens de jogo.",
    "Ir para LIS-SKINS"
  ],
  "es": [
    "Publicidad",
    "Compra y venta de skins de CS2",
    "Descubre el mercado de objetos del juego.",
    "Ir a LIS-SKINS"
  ],
  "fr": [
    "Publicité",
    "Achat et vente de skins CS2",
    "Découvre le marché des objets du jeu.",
    "Voir LIS-SKINS"
  ],
  "it": [
    "Pubblicità",
    "Acquisto e vendita di skin CS2",
    "Scopri il mercato degli oggetti di gioco.",
    "Vai su LIS-SKINS"
  ]
};

export default function LisSkinsPartner({ className = '' }) {
  const { language } = useLanguage();
  if (!LIS_SKINS_ENABLED) return null;
  const [ad, title, description, action] = copy[language] || copy.en;
  return (
    <aside className={`lis-partner ${className}`.trim()} aria-label={`${ad} · LIS-SKINS`} data-partner="lis-skins">
      <div className="lis-partner__surface">
        <div className="lis-partner__identity">
          <span className="lis-partner__brand">LIS-SKINS</span>
          <span className="lis-partner__disclosure">{ad} <span>18+</span></span>
        </div>
        <div className="lis-partner__copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="lis-partner__visual" aria-hidden="true">
          <i /><i /><i />
        </div>
        <a className="lis-partner__cta" href={referralUrl} target="_blank"
          rel="sponsored nofollow noopener noreferrer" aria-label={`${action} · LIS-SKINS`}>
          <span>{action}</span><span aria-hidden="true">↗</span>
        </a>
      </div>
    </aside>
  );
}
