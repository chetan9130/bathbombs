// Read the shared public gallery without forwarding storefront credentials.
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const { video } = req.query;
  const feed = new URL('https://ilovesurprises.com/api/videos');
  if (video !== undefined) {
    if (typeof video !== 'string' || !/^[\w-]+$/.test(video)) {
      return res.status(400).json({ success: false, message: 'Invalid video ID' });
    }
    feed.pathname += '/' + video;
  } else {
    for (const key of ['page', 'limit', 'type', 'search', 'sort']) {
      if (typeof req.query[key] === 'string') feed.searchParams.set(key, req.query[key]);
    }
  }
  try {
    const response = await fetch(feed, { signal: AbortSignal.timeout(12000) });
    const data = await response.json();
    if (response.ok) res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    return res.status(response.status).json(data);
  } catch {
    return res.status(502).json({ success: false, message: 'The video feed is temporarily unavailable.' });
  }
}
