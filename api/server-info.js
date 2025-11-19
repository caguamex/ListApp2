export default function handler(req, res) {
  const host = process.env.VERCEL_URL || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;
  res.status(200).json({ publicUrl: origin, guestUrl: `${origin}/?mode=guest` });
}