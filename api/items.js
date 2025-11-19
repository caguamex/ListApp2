import clientPromise from '../lib/mongodb';

export default async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db('lista_db');
  const col = db.collection('app_items');

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: 'itemsDoc' });
    return res.status(200).json(doc?.items || []);
  }

  if (req.method === 'POST') {
    const items = req.body;
    await col.updateOne({ _id: 'itemsDoc' }, { $set: { items } }, { upsert: true });
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET,POST');
  return res.status(405).end('Method Not Allowed');
}