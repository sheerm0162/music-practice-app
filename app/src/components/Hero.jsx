// The colorful card on top of a page (#84) – the same look as the streak card.
// inside = more content under the text, next to the drawing · children = full width below
// tone = colors · kicker = small text · title = big text · percent = bar (0–100) · art = drawing on the right
export default function Hero({ tone, kicker, title, sub, percent, art, dir, inside, children }) {
  return (
    <header className={'hero hero-' + tone}>
      <div className="hero-top">
        <div className="streak-text">
          {kicker && <span className="card-kicker">{kicker}</span>}
          <h2 dir={dir}>{title}</h2>
          {percent !== undefined && <span className="streak-bar"><span style={{ width: Math.min(100, percent) + '%' }} /></span>}
          {sub && <span className="streak-sub">{sub}</span>}
          {inside}
        </div>
        {art}
      </div>
      {children}
    </header>
  )
}
