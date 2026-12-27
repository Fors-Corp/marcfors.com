import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { NameWordmark } from "@/components/NameWordmark";
import { ForsLockup } from "@/components/ForsLockup";
import { ForsMonogram } from "@/components/ForsMonogram";
import { Emphasize } from "@/components/Emphasize";
import { RoleLine } from "@/components/RoleLine";
import { RoleParagraph } from "@/components/RoleParagraph";
import { careerBreak, contact, copy, education, experience, languages, skills } from "@/data/copy";
import type { Locale } from "@/lib/locale";
import { withLocale } from "@/lib/locale";
import { featured, type Project } from "@/data/projects";
import type { AuditSnapshot } from "@/lib/audit";
import { RECRUITER_SKILLS, RECRUITER_TOKENS } from "@/lib/emphasize";
import { mailTo } from "@/lib/mail";
import { ButtonArrow } from "@/components/ButtonArrow";
import { AtlasSnapshot } from "@/components/AtlasSnapshot";
import { DeskBootstrap } from "@/components/DeskBootstrap";
import { settledAtlasLayout } from "@/lib/atlasLayout";
import { DESK_DEFER } from "@/components/deskDefer";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcherFallback } from "@/components/ThemeSwitcherFallback";
import { TechnologyChips } from "@/components/TechnologyChips";
import { linkLabel } from "@/lib/labels";
import { leadSentences } from "@/lib/leadSentences";
import { githubStats } from "@/lib/githubStats";
import { CV_FILENAME, CV_PATH, FORS_CORP_URL, SITE_HOST, SITE_REPO } from "@/lib/site";
import { SUPPORT_PATH } from "@/lib/support";
import { DeskShell } from "@/components/DeskShell";
import type { SignalStrings } from "@/components/SignalBoard";


function projectLinks(project: Project, locale: Locale) {
  const t = copy[locale];
  return (
    <div className="links">
      {project.live ? (
        <a
          className="primary"
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel(t.liveFor, project.name)}
        >
          {t.viewLive}
          <ButtonArrow out />
        </a>
      ) : null}
      {project.href ? (
        <Link
          className="primary"
          href={withLocale(locale, project.href)}
          aria-label={linkLabel(t.liveFor, project.name)}
        >
          {t.viewLive}
          <ButtonArrow />
        </Link>
      ) : null}
      {project.caseStudy ? (
        <Link
          href={withLocale(locale, `/work/${project.caseStudy}`)}
          aria-label={linkLabel(t.caseStudyFor, project.name)}
        >
          {t.caseStudy}
          <ButtonArrow />
        </Link>
      ) : null}
      {project.repo && !project.private ? (
        <a
          href={project.repo}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel(t.sourceFor, project.name)}
        >
          {t.source}
          <ButtonArrow out />
        </a>
      ) : null}
    </div>
  );
}

function HeartIcon() {
  return (
    <svg className="heart" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.2 4.5 6 4.5c2.2 0 3.6 1.2 4.5 2.6.3.5.7.5 1 0 .9-1.4 2.3-2.6 4.5-2.6 3.8 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21Z"
      />
    </svg>
  );
}

function ProofLine({ text }: { text: string }) {
  // Every token in the proof line is a curated recruiter keyword, so all of them
  // are emphasised. (The old English-only `token === "Barcelona"` check left the
  // Italian "Barcellona" unbolded.)
  return (
    <p className="proof-line">
      {text.split(" · ").map((token, index) => (
        <span key={token}>
          {index > 0 ? " · " : null}
          <strong className="hit">{token}</strong>
        </span>
      ))}
    </p>
  );
}

/** What a recruiter checks first, in one block. Values follow the CV. */
function HeroFacts({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const rows: [string, ReactNode][] = [
    [t.facts.experience, t.facts.experienceValue],
    [t.facts.focus, t.now],
    [t.facts.location, t.place],
    [t.facts.openTo, t.facts.openToValue],
    [t.langsTitle, t.facts.languagesValue],
    [
      t.facts.contact,
      <a className="hero-email" key="email" href={`mailto:${contact.email}`}>
        {contact.email}
      </a>,
    ],
  ];
  return (
    <div className="hero-facts">
      <h2>{t.facts.title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Full-size cards at the top of Selected work; later ones render compact. */
const LEAD_PROJECTS = 6;

function ProjectCard({ project, locale, compact = false }: { project: Project; locale: Locale; compact?: boolean }) {
  const t = copy[locale];
  return (
    <article className={compact ? "card project-card project-card--compact" : "card project-card"}>
      <div className="card-status">
        <span className={project.live ? "badge live" : project.private ? "badge private" : "badge"}>
          {project.live ? t.live : project.private ? t.private : t.public}
        </span>
        {project.live && project.private ? <span className="badge private">{t.private}</span> : null}
      </div>
      <h3>
        {project.mark === "fors" ? <ForsMonogram /> : null}
        {project.name}
      </h3>
      {/* The case study holds the whole story; the card only has to earn the click. */}
      <p>{project.caseStudy ? leadSentences(project.blurb[locale]) : project.blurb[locale]}</p>
      <TechnologyChips items={project.stack} />
      {projectLinks(project, locale)}
    </article>
  );
}

export function Desk({
  audit,
  initialLocale,
}: {
  audit: AuditSnapshot;
  initialLocale: Locale;
}) {
  const locale = initialLocale;
  const t = copy[locale];
  const hits = t.hits;
  const tokens = [...hits, ...RECRUITER_TOKENS];
  const spotlight = featured.filter((item) => item.spotlight);
  const restWork = featured.filter((item) => !item.spotlight);
  // Settled at build time: the hero snapshot draws it, the canvas reuses it.
  const atlasLayout = settledAtlasLayout();

  const signalStrings: SignalStrings = {
    signalTitle: t.signalTitle,
    signalLede: t.signalLede,
    auditTitle: t.auditTitle,
    auditBody: t.auditBody,
    auditClean: t.auditClean,
    auditHot: t.auditHot,
    obsTitle: t.obsTitle,
    vitalsTitle: t.vitalsTitle,
    vitalGood: t.vitalGood,
    vitalDefs: t.vitalDefs,
    healthLine: t.healthLine,
    healthWaiting: t.healthWaiting,
    controls: t.controls,
  };

  return (
    <DeskShell>
      <DeskBootstrap
        locale={locale}
        themeLabel={t.theme}
        themeNames={t.themeNames}
        activity={t.activity}
        signal={signalStrings}
        audit={audit}
        contributionsFallback={githubStats.contributions}
        atlasLayout={atlasLayout}
      />
      <a className="skip" href="#main">
        {t.skipToContent}
      </a>
      <div className="wrap">
        <header className="top">
          <a className="brand" href="#intro">
            <BrandMark />
            <NameWordmark />
          </a>
          <nav className="nav" aria-label={t.navLabel}>
            <a href="#projects">{t.projectsTitle}</a>
            <a href="#work">{t.workTitle}</a>
            <a href="#contact">{t.contactTitle}</a>
            {/* prefetch={false}: Link would otherwise pull /ask RSC during the
                homepage load and add main-thread work inside the TBT window. */}
            <Link href={withLocale(locale, "/ask")} prefetch={false}>
              {t.askNav}
            </Link>
            {/* Plain <a>, like the footer link: <Link> would prefetch /donate and fire the redirect on every view. */}
            <a className="nav-support" href={SUPPORT_PATH}>
              <HeartIcon />
              {t.supportLink}
            </a>
            <a className="nav-hire" href={mailTo(t.hireSubject)}>
              {t.hireCta}
            </a>
            <LanguageSwitcher locale={locale} langLabel={t.lang} />
            <div id={DESK_DEFER.theme}>
              <ThemeSwitcherFallback label={t.theme} name={t.themeNames.system} />
            </div>
          </nav>
        </header>

        <main id="main" className="sheet" tabIndex={-1}>
          <section id="intro" className="hero atlas-hero">
            <div className="atlas-hero-intro">
              <div className="atlas-hero-title">
                <h1 className="hero-name">
                  <NameWordmark className="name-wordmark name-wordmark-hero" />
                </h1>
                <RoleLine roles={t.roles} />
                <p className="seeking">{t.seeking}</p>
                <p className="tagline">{t.tagline}</p>
              </div>
              <div className="cta-row">
                <a className="cta" href={mailTo(t.hireSubject)}>
                  {t.hireCta}
                </a>
                {/* The real CV file, straight to disk. Not the /print route, which builds a PDF from page markup. */}
                <a className="cta ghost" href={CV_PATH} download={CV_FILENAME}>
                  {t.cvCta}
                </a>
                <a className="cta ghost" href={contact.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </div>
            </div>
            <HeroFacts locale={locale} />
            <div className="atlas-hero-stage">
              {/* The graph is on screen from the first paint as a static
                  snapshot (with its legend, so nothing shifts later);
                  DeskBootstrap swaps in the canvas after the shared defer gate. */}
              <div id={DESK_DEFER.atlas}>
                <AtlasSnapshot locale={locale} variant="hero" layout={atlasLayout} />
              </div>
              <p className="atlas-pending">{t.pendingRibbon}</p>
            </div>
            <div className="atlas-hero-proof">
              <p className="lede">
                <Emphasize text={t.lede} phrases={hits} />
              </p>
              <p className="proof-metric">{t.proofMetric}</p>
              <ProofLine text={t.proofLine} />
              <div className="cta-row">
                <a className="cta ghost" href={mailTo(t.buildSubject)}>
                  {t.buildCta}
                </a>
              </div>
            </div>
          </section>

          <section id="projects" className="section reveal">
            <h2>{t.projectsTitle}</h2>
            <div className="grid-cards">
              {spotlight.slice(0, LEAD_PROJECTS).map((project) => (
                <ProjectCard key={project.name} project={project} locale={locale} />
              ))}
            </div>
            <div className="grid-cards grid-cards--compact">
              {spotlight.slice(LEAD_PROJECTS).map((project) => (
                <ProjectCard key={project.name} project={project} locale={locale} compact />
              ))}
            </div>
            {restWork.length > 0 ? (
              <div className="rest-work">
                {restWork.map((project) => (
                  <div className="repo-row" key={project.name}>
                    <div>
                      <strong>{project.name}</strong>
                      {project.private ? <span className="badge private repo-badge">{t.private}</span> : null}
                      <div className="muted">{project.blurb[locale]}</div>
                    </div>
                    {projectLinks(project, locale)}
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section id="work" className="section reveal">
            <h2>{t.workTitle}</h2>
            <div className="trace">
              {careerBreak[locale].map((role) => (
                <article className="job job-now" key={role.title}>
                  <div>
                    <div className="org">{t.breakTitle}</div>
                    <div className="title">{role.title}</div>
                    <div className="when">{role.when}</div>
                  </div>
                  <RoleParagraph body={role.body} locale={locale} phrases={tokens} />
                </article>
              ))}
              {experience[locale].map((job) => (
                <article className="job" key={job.org + job.when}>
                  <div>
                    <div className="org">{job.org}</div>
                    <div className="title">{job.title}</div>
                    <div className="when">{job.when}</div>
                  </div>
                  <div>
                    <p>
                      <Emphasize text={job.body} phrases={tokens} />
                    </p>
                    <ul className="job-points">
                      {job.points.map((point) => (
                        <li key={point}>
                          <Emphasize text={point} phrases={tokens} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section id="skills" className="section reveal">
            <h2>{t.skillsTitle}</h2>
            <div className="skill-groups">
              {(Object.keys(skills) as Array<keyof typeof skills>).map((group) => (
                <div key={group}>
                  <h3 className="skill-label">{t.skillGroups[group]}</h3>
                  <TechnologyChips items={skills[group]} highlighted={RECRUITER_SKILLS} />
                </div>
              ))}
            </div>
          </section>

          <section id="contact" className="section reveal">
            <h2>{t.contactTitle}</h2>
            <p className="lede">
              <Emphasize text={t.contactLede} phrases={hits} />
            </p>
            <div className="path-grid">
              <article className="card path-card">
                <div className="path-label">{t.hirePath}</div>
                <h3>{t.hireCta}</h3>
                <p>
                  <Emphasize text={t.hirePathLede} phrases={hits} />
                </p>
                <a className="cta" href={mailTo(t.hireSubject)}>
                  {t.hireCta}
                </a>
              </article>
              <article className="card path-card">
                <div className="path-label">{t.buildPath}</div>
                <h3>{t.buildCta}</h3>
                <p>{t.buildPathLede}</p>
                <a className="cta ghost" href={mailTo(t.buildSubject)}>
                  {t.buildCta}
                </a>
              </article>
              <article className="card path-card">
                <div className="path-label">{t.supportPath}</div>
                <h3>{t.supportNav}</h3>
                <p>{t.supportPathLede}</p>
                <a className="cta ghost" href={SUPPORT_PATH}>
                  {t.supportLink}
                </a>
              </article>
            </div>
            <div className="contact-panel">
              <div className="path-label">{t.writeCta}</div>
              <a className="contact-email" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
              <div className="contact">
                <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                  <ButtonArrow out />
                </a>
                <a href={contact.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                  <ButtonArrow out />
                </a>
              </div>
            </div>
          </section>

          {/* DeskBootstrap fills these after the shared defer gate. */}
          <div id={DESK_DEFER.github}>
            <section id="github" className="section activity-skeleton" aria-busy="true">
              <div className="skeleton-block" />
            </section>
          </div>

          <section id="signal" className="section reveal">
            <h2>{t.signalTitle}</h2>
            <div id={DESK_DEFER.signal} className="signal-board" aria-busy="true" />
          </section>

          <section id="edu" className="section reveal">
            <h2>{t.eduTitle}</h2>
            {education[locale].map((item) => (
              <p className="edu-line" key={item}>
                {item}
              </p>
            ))}
            <h3 className="subhead">{t.langsTitle}</h3>
            <p>{languages[locale]}</p>
          </section>
        </main>

        <footer>
          <a
            className="footer-fors"
            href={FORS_CORP_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fors Corp"
          >
            <ForsLockup />
          </a>
          <span>{t.footer}</span>
          {" · "}
          <Link href={withLocale(locale, "/cv")}>{t.cvTitle}</Link>
          {" · "}
          <Link href={withLocale(locale, "/privacy")}>{t.privacyLink}</Link>
          {" · "}
          {/* A plain <a>: <Link> would prefetch /donate, i.e. fire the redirect on every view. */}
          <a href={SUPPORT_PATH}>{t.supportLink}</a>
          {" · "}
          <a
            href={SITE_REPO}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={linkLabel(t.sourceFor, SITE_HOST)}
          >
            {t.source}
          </a>
        </footer>
      </div>
    </DeskShell>
  );
}
