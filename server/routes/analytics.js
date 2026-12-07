import express from "express";
import { q } from "../db.js";
import { requireAuth } from "../auth.js";
import { wrap } from "../util.js";

const router = express.Router();

const RANGES = { "7": 7, "30": 30, "90": 90 };

router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const days = RANGES[String(req.query.range || "30")] || 30;
    const uid = req.user.id;

    const [totals, series, devices, countries, links, widgets, visitors] = await Promise.all([
      q(
        `select type, count(*)::int as n from events
         where user_id = $1 and created_at > now() - make_interval(days => $2) group by type`,
        [uid, days]
      ),
      q(
        `select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as date, count(*)::int as n
         from events where user_id = $1 and type = 'view' and created_at > now() - make_interval(days => $2)
         group by 1 order by 1`,
        [uid, days]
      ),
      q(
        `select coalesce(device,'unknown') as device, count(*)::int as n from events
         where user_id = $1 and created_at > now() - make_interval(days => $2) group by 1 order by 2 desc`,
        [uid, days]
      ),
      q(
        `select country, count(*)::int as n from events
         where user_id = $1 and country is not null and created_at > now() - make_interval(days => $2)
         group by 1 order by 2 desc limit 10`,
        [uid, days]
      ),
      q(
        `select coalesce(ref,'unknown') as ref, count(*)::int as n from events
         where user_id = $1 and type = 'link_click' and created_at > now() - make_interval(days => $2)
         group by 1 order by 2 desc limit 8`,
        [uid, days]
      ),
      q(
        `select coalesce(ref,'unknown') as ref, count(*)::int as n from events
         where user_id = $1 and type = 'widget_click' and created_at > now() - make_interval(days => $2)
         group by 1 order by 2 desc limit 8`,
        [uid, days]
      ),
      q(
        `select count(distinct visitor)::int as n from events
         where user_id = $1 and type = 'view' and created_at > now() - make_interval(days => $2)`,
        [uid, days]
      ),
    ]);

    const byType = Object.fromEntries(totals.rows.map((r) => [r.type, r.n]));
    const likes = await q(
      "select count(*)::int as n from likes where user_id = $1 and created_at > now() - make_interval(days => $2)",
      [uid, days]
    );

    // Fill missing days so the chart has a continuous axis.
    const filled = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const found = series.rows.find((r) => r.date === key);
      filled.push({ date: key, views: found ? found.n : 0 });
    }

    res.json({
      range: days,
      totals: {
        views: byType.view || 0,
        visitors: visitors.rows[0].n,
        likes: likes.rows[0].n,
        linkClicks: byType.link_click || 0,
        widgetClicks: byType.widget_click || 0,
        musicPlays: byType.music_play || 0,
      },
      series: filled,
      devices: devices.rows,
      countries: countries.rows,
      topLinks: links.rows,
      topWidgets: widgets.rows,
    });
  })
);

export default router;
