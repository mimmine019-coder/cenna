import { useState } from "react";
import { BarChart3, Eye, Heart, MousePointerClick, Music, LayoutGrid, Users, Globe2, Link2 } from "lucide-react";
import { LineChart } from "../components/Chart";
import { useApi } from "../lib/useApi";
import { nf, fullNumber } from "../lib/format";

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

export default function Analytics() {
  const [range, setRange] = useState(30);
  const data = useApi<any>(`/analytics?range=${range}`, [range]);

  const totals = data.data?.totals || {};
  const devices = data.data?.devices || [];
  const countries = data.data?.countries || [];
  const links = data.data?.topLinks || [];
  const widgets = data.data?.topWidgets || [];

  const deviceMax = Math.max(1, ...devices.map((d: any) => d.n));
  const countryMax = Math.max(1, ...countries.map((c: any) => c.n));

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <div className="sub">Every number below comes from real visitor events.</div>
        </div>
        <div className="row">
          {RANGES.map((r) => (
            <button key={r.value} className={`chip ${range === r.value ? "active" : ""}`} onClick={() => setRange(r.value)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <section className="stat-grid">
        <div className="stat">
          <div className="stat-label">Profile Views</div>
          <div className="stat-value">{nf(totals.views)}</div>
          <div className="stat-sub">Page loads</div>
          <div className="stat-icon"><Eye /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Unique Visitors</div>
          <div className="stat-value">{nf(totals.visitors)}</div>
          <div className="stat-sub">Distinct per day</div>
          <div className="stat-icon"><Users /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Likes</div>
          <div className="stat-value">{nf(totals.likes)}</div>
          <div className="stat-sub">Visitor likes</div>
          <div className="stat-icon"><Heart /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Link Clicks</div>
          <div className="stat-value">{nf(totals.linkClicks)}</div>
          <div className="stat-sub">Social links</div>
          <div className="stat-icon"><MousePointerClick /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Widget Clicks</div>
          <div className="stat-value">{nf(totals.widgetClicks)}</div>
          <div className="stat-sub">Widget interactions</div>
          <div className="stat-icon"><LayoutGrid /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Music Plays</div>
          <div className="stat-value">{nf(totals.musicPlays)}</div>
          <div className="stat-sub">Track starts</div>
          <div className="stat-icon"><Music /></div>
        </div>
      </section>

      <div className="card">
        <div className="card-head">
          <div className="card-title"><BarChart3 size={16} /> Profile views · last {range} days</div>
          <span className="tiny muted">{fullNumber(totals.views)} total</span>
        </div>
        <div className="card-body">
          {data.loading ? <div className="skeleton" style={{ height: 220 }} /> : <LineChart data={data.data?.series || []} />}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(2, minmax(0,1fr))" }}>
        <div className="card">
          <div className="card-head"><div className="card-title"><LayoutGrid size={16} /> Devices</div></div>
          <div className="card-body">
            {devices.length ? (
              <div className="bar-list">
                {devices.map((d: any) => (
                  <div className="bar-row" key={d.device}>
                    <span style={{ textTransform: "capitalize" }}>{d.device}</span>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.n / deviceMax) * 100}%` }} /></div>
                    <span className="bv">{d.n}</span>
                  </div>
                ))}
              </div>
            ) : <p className="small muted">No device data yet.</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title"><Globe2 size={16} /> Countries</div>
            <span className="tiny muted">from edge headers when available</span>
          </div>
          <div className="card-body">
            {countries.length ? (
              <div className="bar-list">
                {countries.map((c: any) => (
                  <div className="bar-row" key={c.country}>
                    <span>{c.country}</span>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${(c.n / countryMax) * 100}%` }} /></div>
                    <span className="bv">{c.n}</span>
                  </div>
                ))}
              </div>
            ) : <p className="small muted">No country data in this environment yet.</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title"><Link2 size={16} /> Top links</div></div>
          <div className="card-body">
            {links.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Link</th><th style={{ textAlign: "right" }}>Clicks</th></tr></thead>
                  <tbody>
                    {links.map((l: any) => (
                      <tr key={l.ref}><td className="ellipsis" style={{ maxWidth: 260 }}>{l.ref}</td><td style={{ textAlign: "right" }}>{l.n}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="small muted">No link clicks recorded yet.</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title"><LayoutGrid size={16} /> Top widgets</div></div>
          <div className="card-body">
            {widgets.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Widget</th><th style={{ textAlign: "right" }}>Clicks</th></tr></thead>
                  <tbody>
                    {widgets.map((w: any) => (
                      <tr key={w.ref}><td className="ellipsis" style={{ maxWidth: 260 }}>{w.ref}</td><td style={{ textAlign: "right" }}>{w.n}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="small muted">No widget clicks recorded yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
