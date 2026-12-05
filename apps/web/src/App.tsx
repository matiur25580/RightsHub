const pillars=[
 {number:"01",title:"Rights ownership",detail:"Connect content assets to rights holders, ownership shares and supporting evidence."},
 {number:"02",title:"License governance",detail:"Understand permitted uses, territories, channels, restrictions and renewal windows."},
 {number:"03",title:"Royalty transparency",detail:"Create a clearer foundation for usage reporting, royalty rules and reconciliation."}
];
export function App(){
 return <main className="shell">
  <nav><div className="brand"><span className="brand-mark">R</span><span>RightsHub</span></div><span className="nav-label">ENTERPRISE FOUNDATION</span></nav>
  <section className="hero"><p className="eyebrow">DIGITAL RIGHTS & LICENSING INTELLIGENCE</p><h1>Know what you own.<br/><em>Control how it travels.</em></h1><p className="intro">A rights and licensing workspace for content owners, publishers and media operations teams to connect ownership, permissions and commercial terms across every channel.</p><div className="hero-foot"><span className="status-dot"/> Platform foundation initialized <span className="separator">·</span> Rights workflows are planned, not yet enabled</div></section>
  <section className="capability-panel"><div className="panel-heading"><div><p className="eyebrow">PLATFORM DIRECTION</p><h2>Commercial clarity across the content lifecycle</h2></div><span className="panel-count">03 PILLARS</span></div>
   <div className="capabilities">{pillars.map(item=><article className="capability" key={item.number}><span className="number">{item.number}</span><div><h3>{item.title}</h3><p>{item.detail}</p><small>PLANNED</small></div><span className="arrow">↗</span></article>)}</div>
  </section>
  <footer><span>RIGHTSHUB / ENTERPRISE FOUNDATION</span><span>Protect rights. Enable responsible distribution.</span></footer>
 </main>;
}
