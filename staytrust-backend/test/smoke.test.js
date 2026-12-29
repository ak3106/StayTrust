// End-to-end checks of the security rules. WIPES the database in TEST_MONGODB_URI.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';

const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}/api`;
const env = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: String(PORT),
  MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/staytrust_test?replicaSet=rs0',
  JWT_SECRET: 'test-secret-test-secret-test-secret-123',
};
let server;
const t = {};

async function call(method, path, who, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(who && { Authorization: `Bearer ${t[who]}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
const stays = async (who, status) => (await call('GET', `/stays/my?status=${status}`, who)).data.stays;
const tenantRatings = { depositFairness: 5, maintenance: 4, behavior: 5, valueForMoney: 5 };
const landlordRatings = { rentTimeliness: 4, cleanliness: 4, ruleCompliance: 4, communication: 4 };

before(async () => {
  execFileSync(process.execPath, ['src/seed/seed.js'], { env });
  server = spawn(process.execPath, ['src/server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => String(d).includes('listening') && resolve());
    server.on('exit', () => reject(new Error('server exited')));
  });
  for (const user of ['ramesh', 'kavita', 'aarav', 'neha']) {
    t[user] = (await call('POST', '/auth/demo-switch', null, { user })).data.token;
  }
});
after(() => server?.kill());

test('public endpoints never leak contact details', async () => {
  const list = await call('GET', '/properties');
  const one = await call('GET', `/properties/${list.data.properties[0]._id}`);
  const profile = await call('GET', `/users/${list.data.properties[0].landlordId._id}/profile`);
  for (const r of [list, one, profile]) {
    assert.equal(r.status, 200);
    assert.doesNotMatch(JSON.stringify(r), /phone|email|passwordHash|whatsapp|900000000/);
  }
});

test('auth, validation and duplicate errors', async () => {
  assert.equal((await call('GET', '/stays/my')).status, 401);
  assert.equal((await call('GET', '/properties/nope')).status, 400);
  assert.equal((await call('POST', '/properties', 'neha', {})).status, 403);
  const [s] = await stays('neha', 'requested');
  assert.ok(s.contactInfo.phone);
  const dup = { propertyId: s.property._id, moveInDate: '2027-01-10' };
  assert.equal((await call('POST', '/stays', 'neha', dup)).status, 409);
});

test('lifecycle: accept, mutual move-out, contact lock', async () => {
  const [s] = await stays('neha', 'requested');
  assert.equal((await call('PATCH', `/stays/${s._id}/accept`, 'kavita')).status, 403);
  assert.equal((await call('PATCH', `/stays/${s._id}/accept`, 'ramesh')).data.stay.status, 'active');
  assert.equal((await call('PATCH', `/stays/${s._id}/cancel`, 'neha')).status, 400);
  const relist = await call('PATCH', `/properties/${s.property._id}`, 'ramesh', { isAvailable: true });
  assert.equal(relist.status, 400);
  assert.equal((await call('PATCH', `/stays/${s._id}/move-out`, 'neha')).data.stay.status, 'completion_pending');
  assert.equal((await call('PATCH', `/stays/${s._id}/move-out`, 'neha')).status, 400);
  const done = (await call('PATCH', `/stays/${s._id}/move-out`, 'ramesh')).data.stay;
  assert.equal(done.status, 'completed');
  assert.equal(done.contactInfo, undefined);
  assert.equal((await call('GET', `/properties/${s.property._id}`)).data.property.isAvailable, true);
});

test('double-blind: hidden until both submit', async () => {
  const s = (await stays('neha', 'completed')).find((x) => x.property.area === 'Sapna Sangeeta');
  const blind = await call('GET', `/reviews/stay/${s._id}`, 'neha');
  assert.deepEqual(blind.data.reviews, []);
  assert.equal(blind.data.waitingForCounterparty, false);
  assert.equal((await call('GET', `/reviews/stay/${s._id}`, 'aarav')).status, 403);
  const wrongRole = { stayId: s._id, ratings: landlordRatings };
  assert.equal((await call('POST', '/reviews', 'neha', wrongRole)).status, 400);

  const res = await call('POST', '/reviews', 'neha', { stayId: s._id, ratings: tenantRatings });
  assert.equal(res.data.waitingForCounterparty, false);
  assert.equal((await call('GET', `/reviews/stay/${s._id}`, 'kavita')).data.reviews.length, 2);
  const again = await call('POST', '/reviews', 'neha', { stayId: s._id, ratings: tenantRatings });
  assert.equal(again.status, 409);
  const profile = (await call('GET', `/users/${s.landlord._id}/profile`)).data.profile;
  assert.equal(profile.trustScore, 4.8);
  assert.equal(profile.badge, 'Deposit-Safe Host');
});

test('simultaneous submissions still publish', async () => {
  const s = (await stays('neha', 'completed')).find((x) => x.property.area === 'Vijay Nagar');
  const results = await Promise.all([
    call('POST', '/reviews', 'neha', { stayId: s._id, ratings: tenantRatings }),
    call('POST', '/reviews', 'neha', { stayId: s._id, ratings: tenantRatings }),
    call('POST', '/reviews', 'ramesh', { stayId: s._id, ratings: landlordRatings }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 409]);
  const { reviews } = (await call('GET', `/reviews/stay/${s._id}`, 'neha')).data;
  assert.equal(reviews.filter((r) => r.isPublished).length, 2);
});

test('one property can never have two accepted stays', async () => {
  const property = (await call('GET', '/properties?area=LIG')).data.properties[0];
  const ids = [];
  for (const who of ['aarav', 'neha']) {
    const body = { propertyId: property._id, moveInDate: '2027-01-10' };
    ids.push((await call('POST', '/stays', who, body)).data.stay._id);
  }
  const results = await Promise.all(ids.map((id) => call('PATCH', `/stays/${id}/accept`, 'kavita')));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
});

test('bed booking and rental operations stay connected', async () => {
  const created = await call('POST', '/properties', 'ramesh', {
    title: 'Integration Test Residence', area: 'Palasia', city: 'Indore', locality: 'Palasia',
    rent: 9000, deposit: 9000, facilities: ['WiFi'], amenities: ['Desk'], rules: [], propertyType: 'pg',
  });
  assert.equal(created.status, 201);
  const propertyId = created.data.property._id;
  const floor = (await call('POST', `/inventory/properties/${propertyId}/floors`, 'ramesh', { name: 'Ground floor', floorNumber: 0 })).data.floor;
  const room = (await call('POST', `/inventory/properties/${propertyId}/rooms`, 'ramesh', { floorId: floor._id, roomNumber: '101', sharingType: 'double', maxCapacity: 2, amenities: [] })).data.room;
  const bed = (await call('POST', `/inventory/properties/${propertyId}/beds`, 'ramesh', { roomId: room._id, bedNumber: 'A' })).data.bed;
  const body = { propertyId, floorId: floor._id, roomId: room._id, bedId: bed._id, startDate: '2027-02-01', endDate: '2027-08-01' };
  const first = await call('POST', '/bookings', 'aarav', body);
  const second = await call('POST', '/bookings', 'neha', body);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const [approveOne, approveTwo] = await Promise.all([
    call('PATCH', `/bookings/${first.data.booking._id}/approve`, 'ramesh'),
    call('PATCH', `/bookings/${second.data.booking._id}/approve`, 'ramesh'),
  ]);
  assert.deepEqual([approveOne.status, approveTwo.status].sort(), [200, 409]);
  const approved = approveOne.status === 200 ? approveOne.data.booking : approveTwo.data.booking;
  const tenant = approved.tenant._id === (await call('GET', '/auth/me', 'aarav')).data.user._id ? 'aarav' : 'neha';
  const confirmed = await call('PATCH', `/bookings/${approved._id}/confirm`, tenant);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.data.booking.status, 'confirmed');
  assert.equal((await call('GET', '/rentals/deposits', tenant)).data.deposits.length, 1);
  const complaint = await call('POST', '/rentals/complaints', tenant, { bookingId: approved._id, propertyId, category: 'internet', description: 'Wi-Fi needs attention', priority: 'medium' });
  assert.equal(complaint.status, 201);
  assert.equal((await call('PATCH', `/rentals/complaints/${complaint.data.complaint._id}`, 'ramesh', { status: 'resolved', resolutionNotes: 'Router restarted' })).status, 200);
  const inspection = await call('POST', '/rentals/inspections', tenant, { bookingId: approved._id, type: 'move_in', conditionSummary: 'Walls and desk checked', images: [], items: [], damages: [], missingItems: [] });
  assert.equal(inspection.status, 201);
  assert.equal((await call('GET', '/rentals/notifications', tenant)).status, 200);
  assert.equal((await call('PATCH', `/rentals/favourites/${propertyId}`, tenant)).status, 201);
});
