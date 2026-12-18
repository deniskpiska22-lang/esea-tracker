import { currentLanguage } from '../i18n/languages.js';
import { aboutCopy } from '../i18n/about.js';
import Link from '../components/SiteLink.jsx';
import './About.css';

function AboutIcon({ kind, ...props }) {
  const paths = {
    ranking: <><path d="M4 20V12h4v8m4 0V4h4v16m4 0V8" /><path d="M2 20h20" /></>,
    matches: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18m-14 4h3m4 0h3" /></>,
    players: <><circle cx="9" cy="8" r="3" /><path d="M3 21v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2" /></>,
    maps: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15" /></>,
    telegram: <path d="m21 3-4 18-6-5-4 3 1-7L21 3 3 10l5 2m3 4 5-7" />,
    email: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m3 7 9 6 9-6" /></>,
    x: <path d="m4 3 16 18h-5L4 3h5l11 18M20 3 4 21" />,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[kind]}</svg>;
}

const divisions = ['Advanced', 'Main', 'Intermediate', 'Entry', 'Open10'];
const featureIcons = ['ranking', 'matches', 'players', 'maps'];

export default function About() {
  const copy = aboutCopy[currentLanguage()] || aboutCopy.en;
  const contacts = [
    { kind: 'telegram', name: 'Telegram', detail: '@LisssTzz1', href: 'https://t.me/LisssTzz1', caption: copy.telegram },
    { kind: 'x', name: 'X / Twitter', detail: '@Esea_Tracker', href: 'https://x.com/Esea_Tracker', caption: copy.x },
    { kind: 'email', name: 'Email', detail: 'deadinsidick11@mail.ru', href: 'mailto:deadinsidick11@mail.ru', caption: copy.email },
  ];
  return <div className="about-page">
    <div className="about-wrap">
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-hero-copy">
          <p className="about-eyebrow"><span />ESEA TRACKER<span className="about-eyebrow-separator">/</span>CS2</p>
          <p className="about-kicker">{copy.eyebrow}</p>
          <h1 id="about-title">{copy.title}<br /><span>{copy.accent}</span></h1>
          <p className="about-intro">{copy.intro}</p>
          <div className="about-actions">
            <Link to="/rankings" className="about-button about-button-primary">{copy.rankings}</Link>
            <Link to="/matches" className="about-button about-button-secondary">{copy.matches}</Link>
          </div>
        </div>
        <div className="about-scene">
          <div className="about-scene-top"><span>{copy.sceneEyebrow}</span><span className="about-scene-symbol" aria-hidden="true">＋</span></div>
          <h2>{copy.scene}</h2>
          <div className="about-divisions">
            {divisions.map((division, index) => <div key={division} className="about-division" style={{ '--tier': index }}>
              <span className="about-division-mark" aria-hidden="true" /><span>{division}</span><span className="about-division-line" aria-hidden="true" />
            </div>)}
          </div>
          <p className="about-scene-note">{copy.sceneNote}</p>
          <div className="about-regions"><span>EU</span><span>NA</span><span>SA</span><span>AS</span><span>OCE</span></div>
        </div>
      </section>

      <section className="about-story" aria-labelledby="about-story-title">
        <div><p className="about-label">{copy.storyLabel}</p><h2 id="about-story-title">{copy.storyTitle}</h2></div>
        <div className="about-story-copy"><p>{copy.story}</p><p>{copy.storyNote}</p></div>
      </section>

      <section className="about-features" aria-labelledby="about-features-title">
        <div className="about-section-heading"><p className="about-label">{copy.featuresLabel}</p><h2 id="about-features-title">{copy.featuresTitle}</h2></div>
        <div className="about-feature-grid">{copy.features.map(([title, description], index) => <article className="about-feature" key={featureIcons[index]}>
          <div className="about-feature-icon"><AboutIcon kind={featureIcons[index]} /></div>
          <h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>

      <section className="about-creator" aria-labelledby="about-creator-title">
        <div className="about-creator-identity"><div className="about-monogram" aria-hidden="true">LS<span /></div>
          <div><p className="about-label">{copy.creatorLabel}</p><h2 id="about-creator-title">{copy.creatorName}</h2><p className="about-creator-role">{copy.creatorRole}</p></div>
        </div><p className="about-creator-copy">{copy.creator}</p>
      </section>

      <section className="about-contact" aria-labelledby="about-contact-title">
        <div className="about-contact-heading"><div><p className="about-label">{copy.contactLabel}</p><h2 id="about-contact-title">{copy.contactTitle}</h2></div><p>{copy.contactIntro}</p></div>
        <div className="about-contact-grid">{contacts.map(contact => <a key={contact.kind} className={`about-contact-link about-contact-${contact.kind}`} href={contact.href}
          {...(contact.kind !== 'email' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          <div className="about-contact-icon"><AboutIcon kind={contact.kind} /></div>
          <span className="about-contact-caption">{contact.caption}</span><strong>{contact.name}</strong><span className="about-contact-detail">{contact.detail}</span>
        </a>)}</div>
      </section>
      <footer className="about-footer"><span>ESEA<span className="about-footer-accent">TRACKER</span></span><p>{copy.footer}</p></footer>
    </div>
  </div>;
}
