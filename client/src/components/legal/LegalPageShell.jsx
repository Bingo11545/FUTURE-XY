/** Shared chrome for the legal pages so they stay consistent with the site. */
export function LegalPageShell({ eyebrow = 'Privacy & Legal', title, lead, updatedAt, children }) {
  return (
    <>
      <header className="page-head">
        <div className="container">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="page-head__title">{title}</h1>
          {lead ? <p className="page-head__lead">{lead}</p> : null}
          {updatedAt ? <p className="legal__updated">Last updated {updatedAt}</p> : null}
        </div>
      </header>

      <section className="section">
        <div className="container">
          <article className="legal">{children}</article>
        </div>
      </section>
    </>
  );
}
