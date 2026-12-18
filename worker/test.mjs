// node worker/test.mjs : checks the Worker logic with Google's siteverify mocked.
import worker from './src/index.js';
const env = { RECAPTCHA_SECRET: 's', FORM_URL: 'https://forms.example/x' };
const call = (init) => worker.fetch(new Request('https://w.example/', init), env);
const post = (origin, body) => call({ method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body });
let good = true; globalThis.fetch = async () => new Response(JSON.stringify({ success: good }));
const eq = (name, a, b) => { console.log(a === b ? 'ok  ' : 'FAIL', name, a === b ? '' : `(${a} != ${b})`); if (a !== b) process.exitCode = 1; };
const O = 'https://humantouch.media.mit.edu';
let r = await post(O, JSON.stringify({ token: 't' })); eq('valid token returns the form', (await r.json()).url, env.FORM_URL);
good = false; r = await post(O, JSON.stringify({ token: 't' })); eq('rejected token: 400', r.status, 400); eq('rejected token: no url', (await r.json()).url, undefined);
r = await post('https://evil.example', JSON.stringify({ token: 't' })); eq('unknown origin: 403', r.status, 403);
r = await post(O, '{}'); eq('missing token: 400', r.status, 400);
r = await call({ method: 'GET', headers: { Origin: O } }); eq('GET: 403', r.status, 403);
r = await call({ method: 'OPTIONS', headers: { Origin: O } }); eq('preflight: 204', r.status, 204);
