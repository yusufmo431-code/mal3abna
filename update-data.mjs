// السكريبت ده بيتشغّل مرة كل يوم أوتوماتيك عن طريق GitHub Actions
// وبيحدث ملفين: data/matches.json و data/news.json
// الموقع نفسه بيقرا الملفين دول بس - مفيش أي طلب مباشر من متصفح الزوار للـ APIs

import fs from 'fs';

const API_KEY = process.env.API_FOOTBALL_KEY; // مفتاح مجاني من api-football.com
const today = new Date().toISOString().slice(0, 10);

async function fetchMatches() {
  if (!API_KEY) {
    console.error('API_FOOTBALL_KEY مش موجود - حط المفتاح كـ secret في الريبو.');
    return;
  }
  const res = await fetch(`https://v3.football.api-sports.io/fixtures?date=${today}`, {
    headers: { 'x-apisports-key': API_KEY }
  });
  const data = await res.json();
  const matches = (data.response || []).map(f => ({
    strLeague: f.league?.name || '',
    strLeagueCountry: f.league?.country || '',
    strHomeTeam: f.teams?.home?.name || '',
    strAwayTeam: f.teams?.away?.name || '',
    strHomeTeamBadge: f.teams?.home?.logo || '',
    strAwayTeamBadge: f.teams?.away?.logo || '',
    dateEvent: (f.fixture?.date || '').slice(0, 10),
    strTime: (f.fixture?.date || '').slice(11, 19),
    intHomeScore: f.goals?.home,
    intAwayScore: f.goals?.away,
    strStatus: f.fixture?.status?.short || 'NS'
  }));

  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync(
    'data/matches.json',
    JSON.stringify({ updatedAt: new Date().toISOString(), date: today, matches }, null, 2)
  );
  console.log(`تم حفظ ${matches.length} مباراة`);
}

async function fetchNews() {
  const feeds = [
    { url: 'https://www.yallakora.com/rss/allnews.xml', tag: 'محلي', src: 'يلا كورة' },
    { url: 'https://feeds.bbci.co.uk/arabic/sport/rss.xml', tag: 'محلي', src: 'BBC عربي رياضة' },
    { url: 'https://www.espn.com/espn/rss/soccer/news', tag: 'عالمي', src: 'ESPN Soccer' },
    { url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', tag: 'عالمي', src: 'BBC Sport' }
  ];

  let items = [];
  for (const f of feeds) {
    try {
      const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(f.url)}`);
      const data = await res.json();
      (data.items || []).slice(0, 10).forEach(it => {
        items.push({ title: it.title, link: it.link, src: f.src, tag: f.tag, date: it.pubDate });
      });
    } catch (e) {
      console.error('feed فشل:', f.url, e.message);
    }
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));

  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync(
    'data/news.json',
    JSON.stringify({ updatedAt: new Date().toISOString(), items: items.slice(0, 30) }, null, 2)
  );
  console.log(`تم حفظ ${items.length} خبر`);
}

await fetchMatches();
await fetchNews();
console.log('تحديث البيانات خلص ✅');
