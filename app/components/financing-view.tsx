import info from "../../data/financing.json";
import homepage from "../../data/homepage.json";
import type { PageRecord } from "../content";
import PhotoFrame from "./photo-frame";
import styles from "./financing-view.module.css";

const sections = [
  ["methods", "Payment methods"],
  ["insurance", "Insurance"],
  ["financing", "Financing plans"],
  ["questions", "FAQs"],
];

const icons: Record<string, string> = {
  card: "M6 8h28a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4ZM2 15h36M8 25h7m12-2h5",
  cash: "M3 8h31v20H3zM8 33h31V13M3 14a6 6 0 0 0 6-6m19 0a6 6 0 0 0 6 6M3 22a6 6 0 0 1 6 6m19 0a6 6 0 0 1 6-6M23 18a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0Z",
  benefits: "M20 35 5 20a9.5 9.5 0 0 1 13-14l2 2 2-2a9.5 9.5 0 0 1 13 14L20 35Zm0-21v11m-5.5-5.5h11",
  bank: "M2 14 20 4l18 10H2Zm4 18h28M2 37h36M8 18v10m8-10v10m8-10v10m8-10v10",
  shield: "M20 2c5 4 10 5 15 6v10c0 9-7 16-15 20C12 34 5 27 5 18V8c5-1 10-2 15-6ZM13 19l5 5 9-10",
  bulb: "M14 28c0-5-6-7-6-14a12 12 0 0 1 24 0c0 7-6 9-6 14Zm1 5h10m-7 5h4m-2-10V18m-4-3 4 3 4-3",
  calendar: "M6 7h28a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3ZM3 15h34M12 3v8m16-8v8M13 25l5 5 9-10",
  wallet: "M32 12V4L7 9a5 5 0 0 0-4 5v17a4 4 0 0 0 4 4h26a3 3 0 0 0 3-3v-5m0-8v-4a3 3 0 0 0-3-3H4m34 7H27a4 4 0 0 0 0 8h11zm-10 4h1",
  phone: "M7 4h7l4 10-5 4a30 30 0 0 0 10 10l4-5 10 4v6a4 4 0 0 1-4 4C17 36 4 23 3 8a4 4 0 0 1 4-4Z",
  mail: "M6 7h28a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3ZM4 9l16 13L36 9",
  globe: "M37 20a17 17 0 1 1-34 0 17 17 0 1 1 34 0ZM3 20h34M20 3c-10 10-10 24 0 34 10-10 10-24 0-34Z",
  down: "M20 5v29M8 22l12 12 12-12",
  external: "M7 33 33 7M10 7h23v23",
  check: "m6 21 9 9L34 10",
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 40 40" width="24" height="24" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function PaymentMethods() {
  return (
    <section className={`shell ${styles.methods}`} id="methods" aria-labelledby="methods-title">
      <h2 id="methods-title">{info.methodsHeading}</h2>
      <div className={styles.methodGrid}>
        {info.methods.map(({ icon, title, description }) => (
          <article className={styles.method} key={icon}>
            <span className={`icon-wash ${styles.art}`}><Icon name={icon} /></span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
      <aside className={styles.tip}>
        <Icon name="bulb" />
        <p><strong>HSA / FSA tip</strong> {info.tip}</p>
      </aside>
    </section>
  );
}

function FinancingPlans() {
  const { careCredit, cherry } = info;
  return (
    <section className={`shell ${styles.plans}`} id="financing" aria-labelledby="financing-title">
      <h2 id="financing-title">Financing options</h2>
      <div className={styles.planGrid}>
        <article>
          <Icon name="wallet" />
          <h3>{careCredit.title}</h3>
          <p>{careCredit.description}</p>
          <a href={careCredit.url} target="_blank" rel="noopener noreferrer">
            How CareCredit works <Icon name="external" />
          </a>
        </article>
        <article>
          <Icon name="calendar" />
          <h3>{cherry.title}</h3>
          <p>{cherry.description}</p>
          <p className={styles.terms}>{cherry.terms}</p>
          <details>
            <summary>Cherry plan details</summary>
            <ul>
              {cherry.features.map((item) => (
                <li key={item}><Icon name="check" />{item}</li>
              ))}
            </ul>
          </details>
          <a href={cherry.url} target="_blank" rel="noopener noreferrer">
            Learn more about Cherry <Icon name="external" />
          </a>
        </article>
      </div>
    </section>
  );
}

function PaymentQuestions() {
  const phone = homepage.footer.location.contacts.find((item) => item.href?.startsWith("tel:"));
  return (
    <section className={styles.questions} id="questions" aria-labelledby="questions-title">
      <div className={`shell ${styles.split}`}>
        <div>
          <h2 id="questions-title">{info.faqHeading}</h2>
          <div className={styles.contacts}>
            {phone?.href && <a href={phone.href}><Icon name="phone" />{phone.value}</a>}
            <a href={`mailto:${info.email}`}><Icon name="mail" />{info.email}</a>
            <a href="/"><Icon name="globe" />youreyesinfocus.com</a>
          </div>
        </div>
        <div className={styles.answers}>
          {info.faqs.map(({ question, answer, cherryTerms }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}{cherryTerms && ` ${info.cherry.terms}`}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function FinancingView({ page }: { page: PageRecord }) {
  const { image } = page;

  return (
    <article className={styles.page}>
      <header className={styles.hero}>
        <div className={`shell ${styles.heroInner}`}>
          <div>
            <p className="eyebrow">{page.eyebrow}</p>
            <h1>{page.title}</h1>
            <p className={styles.intro}>{info.intro}</p>
          </div>
          {image && (
            <PhotoFrame path={page.path} className={styles.photo}>
              <img src={image.src} alt={image.alt} width={image.width} height={image.height} fetchPriority="high" />
            </PhotoFrame>
          )}
        </div>
      </header>
      <div id="page-content">
        <nav className={styles.shortcuts} aria-label="Financing and payment sections">
          <div className="shell">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`}>{label}<Icon name="down" /></a>
            ))}
          </div>
        </nav>
        <PaymentMethods />
        <section className={styles.insurance} id="insurance" aria-labelledby="insurance-title">
          <div className={`shell ${styles.split}`}>
            <div>
              <Icon name="shield" />
              <h2 id="insurance-title">Insurance &amp; reimbursement</h2>
            </div>
            <div>
              <p><strong>{info.insurance}</strong> {info.insuranceDetails}</p>
              <p>{info.benefits}</p>
            </div>
          </div>
        </section>
        <FinancingPlans />
        <PaymentQuestions />
        <section className={`shell ${styles.closing}`}>
          <h2>{info.contactHeading}</h2>
          <p>{info.goal} {info.help}</p>
        </section>
      </div>
    </article>
  );
}
