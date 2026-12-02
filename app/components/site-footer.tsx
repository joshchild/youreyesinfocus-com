import homepage from "../../data/homepage.json";
import { localHref } from "../routing";

export default function SiteFooter() {
  const { footer } = homepage;

  return (
    <footer className="site-footer" aria-label="Footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="/" aria-label="In Focus home">
              <img
                src="/images/logo-white.webp"
                alt="In Focus"
                width={640}
                height={120}
                loading="lazy"
              />
            </a>
            <ul className="footer-social">
              {footer.social.map((link) => (
                <li key={link.href}>
                  <a href={localHref(link.href)}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer-location">
            <h2>{footer.location.title}</h2>
            <address>
              <a href={footer.location.address.href}>
                {footer.location.address.lines[0]}
                <br />
                {footer.location.address.lines[1]}
              </a>
              <ul>
                {footer.location.contacts.map((link) => (
                  <li key={link.label}>
                    {link.label}{" "}
                    {link.href ? (
                      <a href={localHref(link.href)}>{link.value}</a>
                    ) : (
                      link.value
                    )}
                  </li>
                ))}
              </ul>
            </address>
          </div>
          {footer.groups.map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={localHref(link.href)}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <small>{footer.copyright}</small>
          <ul className="footer-secondary-social">
            {footer.copyrightSocial.map((link) => (
              <li key={link.href}>
                <a href={localHref(link.href)}>{link.label}</a>
              </li>
            ))}
          </ul>
          <a href="#top">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
