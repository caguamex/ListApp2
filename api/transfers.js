import clientPromise from '../lib/mongodb';

export default async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db('lista_db');
  const col = db.collection('transfers');

  if (req.method === 'POST') {
    const body = req.body || {};
    await col.insertOne({ ...body, createdAt: new Date() });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'GET') {
    const list = await col.find().sort({ createdAt: -1 }).toArray();
    return res.status(200).json(list);
  }

  res.setHeader('Allow', 'GET,POST');
  return res.status(405).end('Method Not Allowed');
}