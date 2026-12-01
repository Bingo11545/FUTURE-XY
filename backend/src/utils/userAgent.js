/**
 * Minimal user-agent classification. Only coarse device/browser/OS categories
 * are stored — never the raw user agent, which can be close to a fingerprint.
 */
const BOT_PATTERN =
  /(bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|embedly|quora link preview|headlesschrome|phantomjs|lighthouse|pingdom|uptime|site24x7|monitor|curl\/|wget\/|python-requests|axios\/|node-fetch|go-http-client|java\/|okhttp)/i;

export function parseUserAgent(input = '') {
  const value = String(input).slice(0, 400);

  const isBot = value === '' || BOT_PATTERN.test(value);

  let device = 'desktop';
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(value)) device = 'tablet';
  else if (/Mobi|Android|iPhone|iPod|Windows Phone|BlackBerry|Opera Mini/i.test(value)) device = 'mobile';

  let browser = 'Other';
  if (/Edg\/|EdgA\/|EdgiOS\//i.test(value)) browser = 'Edge';
  else if (/OPR\/|Opera Mini|Opera Mobi/i.test(value)) browser = 'Opera';
  else if (/SamsungBrowser/i.test(value)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS/i.test(value)) browser = 'Firefox';
  else if (/Chrome\/|CriOS/i.test(value)) browser = 'Chrome';
  else if (/Safari\//i.test(value)) browser = 'Safari';
  else if (/MSIE|Trident/i.test(value)) browser = 'Internet Explorer';

  let os = 'Other';
  if (/Windows NT/i.test(value)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(value)) os = 'iOS';
  else if (/Android/i.test(value)) os = 'Android';
  else if (/CrOS/i.test(value)) os = 'ChromeOS';
  else if (/Mac OS X|Macintosh/i.test(value)) os = 'macOS';
  else if (/Linux/i.test(value)) os = 'Linux';

  return { isBot, device, browser, os };
}
