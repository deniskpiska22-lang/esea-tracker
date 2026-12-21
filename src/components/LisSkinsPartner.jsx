import { useLanguage } from '../context/LanguageContext.jsx';
import './LisSkinsPartner.css';

const referralUrl = 'https://lis-skins.com/?rf=5646085';
const copy = {
  "ru": [
    "Реклама",
    "Твой инвентарь. Твой стиль.",
    "Покупай и продавай скины CS2 на LIS-SKINS.",
    "Открыть маркет"
  ],
  "en": [
    "Advertisement",
    "Your inventory. Your style.",
    "Buy and sell CS2 skins on LIS-SKINS.",
    "Explore marketplace"
  ],
  "de": [
    "Werbung",
    "Dein Inventar. Dein Stil.",
    "Kaufe und verkaufe CS2-Skins auf LIS-SKINS.",
    "Marktplatz öffnen"
  ],
  "pt": [
    "Publicidade",
    "O teu inventário. O teu estilo.",
    "Compra e vende skins de CS2 na LIS-SKINS.",
    "Abrir mercado"
  ],
  "es": [
    "Publicidad",
    "Tu inventario. Tu estilo.",
    "Compra y vende skins de CS2 en LIS-SKINS.",
    "Abrir mercado"
  ],
  "fr": [
    "Publicité",
    "Ton inventaire. Ton style.",
    "Achète et vends des skins CS2 sur LIS-SKINS.",
    "Ouvrir le marché"
  ],
  "it": [
    "Pubblicità",
    "Il tuo inventario. Il tuo stile.",
    "Compra e vendi skin di CS2 su LIS-SKINS.",
    "Apri il mercato"
  ]
};

export default function LisSkinsPartner() {
  const { language } = useLanguage();
  const [ad, title, description, action] = copy[language] || copy.en;
  return (
    <aside className="lis-partner" aria-label={`${ad} · LIS-SKINS`} data-partner="lis-skins">
      <div className="lis-partner__surface">
        <div className="lis-partner__identity">
          <div className="lis-partner__mark" aria-hidden="true">
            <i /><i /><i />
          </div>
          <span className="lis-partner__brand">LIS<span>·</span>SKINS</span>
          <span className="lis-partner__disclosure">{ad}</span>
        </div>
        <div className="lis-partner__copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <a className="lis-partner__cta" href={referralUrl} target="_blank"
          rel="sponsored nofollow noopener noreferrer" aria-label={`${action} · LIS-SKINS`}>
          <span>{action}</span><span aria-hidden="true">↗</span>
        </a>
      </div>
    </aside>
  );
}
